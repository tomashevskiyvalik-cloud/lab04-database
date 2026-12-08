const { MongoClient } = require("mongodb");
const { Client } = require("pg");
const { performance } = require("perf_hooks");

const mongo = new MongoClient("mongodb://localhost:27017");

const pg = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: process.env.PGPASSWORD,
    database: "blog_relational"
});

async function measure(fn, count = 30) {
    for (let i = 0; i < 5; i++) await fn();

    const times = [];

    for (let i = 0; i < count; i++) {
        const start = performance.now();
        await fn();
        times.push(performance.now() - start);
    }

    return (times.reduce((a, b) => a + b, 0) / count).toFixed(3);
}

async function main() {
    await mongo.connect();
    await pg.connect();

    const db = mongo.db("blog_system");

    const users = await db.collection("users").find().toArray();
    const categories = await db.collection("categories").find().toArray();
    const posts = await db.collection("posts").find().toArray();

    const userMap = new Map();
    const categoryMap = new Map();
    const postMap = new Map();

    await pg.query("BEGIN");

    try {
        // Очищення лише окремої тестової бази
        await pg.query(`
            TRUNCATE post_tags, comments, tags, posts, users, categories
            RESTART IDENTITY CASCADE
        `);

        for (const u of users) {
            const result = await pg.query(
                `INSERT INTO users(username,email,role)
                 VALUES($1,$2,$3) RETURNING user_id`,
                [u.username, u.email, u.role]
            );

            userMap.set(String(u._id), result.rows[0].user_id);
        }

        for (const c of categories) {
            const result = await pg.query(
                `INSERT INTO categories(name)
                 VALUES($1) RETURNING category_id`,
                [c.name]
            );

            categoryMap.set(String(c._id), result.rows[0].category_id);
        }

        async function insertComments(items, postId, parentId = null) {
            for (const c of items) {
                const result = await pg.query(
                    `INSERT INTO comments(post_id,user_id,parent_id,text,status)
                     VALUES($1,$2,$3,$4,$5) RETURNING comment_id`,
                    [postId, userMap.get(String(c.user_id)),
                     parentId, c.text, c.status]
                );

                await insertComments(
                    c.replies || [],
                    postId,
                    result.rows[0].comment_id
                );
            }
        }

        for (const p of posts) {
            const result = await pg.query(
                `INSERT INTO posts(
                    title,content,user_id,category_id,
                    views,likes,dislikes,created_at
                 ) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
                 RETURNING post_id`,
                [
                    p.title, p.content,
                    userMap.get(String(p.author_id)),
                    categoryMap.get(String(p.category_id)),
                    p.views, p.likes, p.dislikes, p.created_at
                ]
            );

            const postId = result.rows[0].post_id;
            postMap.set(String(p._id), postId);

            for (const tag of new Set(p.tags)) {
                const tagResult = await pg.query(
                    `INSERT INTO tags(name) VALUES($1)
                     ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name
                     RETURNING tag_id`,
                    [tag]
                );

                await pg.query(
                    "INSERT INTO post_tags VALUES($1,$2)",
                    [postId, tagResult.rows[0].tag_id]
                );
            }

            await insertComments(p.comments, postId);
        }

        await pg.query("COMMIT");
    } catch (error) {
        await pg.query("ROLLBACK");
        throw error;
    }

    await pg.query("ANALYZE");

    const sample = posts[0];
    const author = sample.author_id;
    const sqlAuthor = userMap.get(String(author));
    const sqlPost = postMap.get(String(sample._id));

    const tests = [
        {
            name: "Пошук за автором",
            mongo: () => db.collection("posts").find(
                { author_id: author },
                { projection: { _id: 0, title: 1, content: 1 } }
            ).toArray(),
            pg: () => pg.query(
                "SELECT title,content FROM posts WHERE user_id=$1",
                [sqlAuthor]
            )
        },
        {
            name: "Останні 10 постів",
            mongo: () => db.collection("posts").find(
                {},
                { projection: { _id: 0, title: 1, created_at: 1 } }
            ).sort({ created_at: -1 }).limit(10).toArray(),
            pg: () => pg.query(
                "SELECT title,created_at FROM posts ORDER BY created_at DESC LIMIT 10"
            )
        },
        {
            name: "Пост із коментарями",
            mongo: () => db.collection("posts").aggregate([
                { $match: { _id: sample._id } },
                {
                    $project: {
                        _id: 0,
                        title: 1,
                        content: 1,
                        comments: {
                            $map: {
                                input: "$comments",
                                as: "c",
                                in: {
                                    text: "$$c.text",
                                    status: "$$c.status"
                                }
                            }
                        }
                    }
                }
            ]).toArray(),
            pg: () => pg.query(
                `SELECT p.title,p.content,
                    COALESCE(
                        json_agg(json_build_object(
                            'text',c.text,'status',c.status
                        )) FILTER (WHERE c.comment_id IS NOT NULL),
                        '[]'::json
                    ) AS comments
                 FROM posts p
                 LEFT JOIN comments c
                    ON p.post_id=c.post_id AND c.parent_id IS NULL
                 WHERE p.post_id=$1
                 GROUP BY p.post_id`,
                [sqlPost]
            )
        }
    ];

    const results = [];

    for (const test of tests) {
        results.push({
            "Запит": test.name,
            "MongoDB, мс": await measure(test.mongo),
            "PostgreSQL, мс": await measure(test.pg)
        });
    }

    console.log("Кількість постів:", posts.length);
    console.log("Середній час за 30 виконань:");
    console.table(results);
}

main()
    .catch(console.error)
    .finally(async () => {
        await mongo.close();
        await pg.end();
    });
