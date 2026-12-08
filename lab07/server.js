const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const NodeCache = require("node-cache");
const path = require("path");

const app = express();
const client = new MongoClient("mongodb://localhost:27017");
const cache = new NodeCache({ stdTTL: 60 });

let db;

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const route = fn => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const posts = () => db.collection("posts");
const users = () => db.collection("users");

function oid(value) {
    if (!/^[a-f0-9]{24}$/i.test(String(value))) {
        throw Object.assign(new Error("Некоректний ID"), { status: 400 });
    }
    return new ObjectId(value);
}

function fail(message, status = 400) {
    throw Object.assign(new Error(message), { status });
}

function changed() {
    cache.flushAll();
}

async function getPost(id) {
    const post = await posts().findOne({ _id: oid(id) });
    if (!post) fail("Пост не знайдено", 404);
    return post;
}

function findComment(comments, id) {
    for (const comment of comments) {
        if (String(comment._id) === String(id)) return comment;
        const found = findComment(comment.replies || [], id);
        if (found) return found;
    }
    return null;
}

function validText(value, min, max) {
    return typeof value === "string" &&
        value.trim().length >= min &&
        value.trim().length <= max;
}

// Список користувачів без паролів
app.get("/api/users", route(async (req, res) => {
    res.json(await users().find(
        {},
        { projection: { password_hash: 0, email: 0 } }
    ).toArray());
}));

// Категорії
app.get("/api/categories", route(async (req, res) => {
    res.json(await db.collection("categories").find().toArray());
}));

// Пошук, пагінація та кешування
app.get("/api/posts", route(async (req, res) => {
    const key = req.originalUrl;
    const saved = cache.get(key);

    if (saved) {
        res.set("X-Cache", "HIT");
        return res.json(saved);
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = 6;
    const match = {};

    if (req.query.search) {
        match.$text = { $search: String(req.query.search) };
    }

    if (req.query.tags) {
        match.tags = {
            $all: String(req.query.tags)
                .split(",").map(t => t.trim()).filter(Boolean)
        };
    }

    if (req.query.category) {
        match.category_id = oid(req.query.category);
    }

    const data = await posts().aggregate([
        { $match: match },
        { $sort: { created_at: -1, _id: 1 } },
        {
            $facet: {
                items: [
                    { $skip: (page - 1) * limit },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: "users",
                            localField: "author_id",
                            foreignField: "_id",
                            as: "author"
                        }
                    },
                    { $unwind: "$author" },
                    {
                        $lookup: {
                            from: "categories",
                            localField: "category_id",
                            foreignField: "_id",
                            as: "category"
                        }
                    },
                    { $unwind: "$category" },
                    {
                        $project: {
                            title: 1,
                            content: 1,
                            tags: 1,
                            views: 1,
                            likes: 1,
                            dislikes: 1,
                            created_at: 1,
                            author: "$author.username",
                            category: "$category.name"
                        }
                    }
                ],
                total: [{ $count: "count" }]
            }
        }
    ]).toArray();

    const total = data[0].total[0]?.count || 0;

    const result = {
        items: data[0].items,
        page,
        total,
        pages: Math.ceil(total / limit)
    };

    cache.set(key, result);
    res.set("X-Cache", "MISS");
    res.json(result);
}));

// Геолокація
app.get("/api/posts/nearby", route(async (req, res) => {
    const lon = Number(req.query.lon);
    const lat = Number(req.query.lat);
    const distance = Number(req.query.distance || 50000);

    if (!Number.isFinite(lon) || !Number.isFinite(lat) ||
        Math.abs(lon) > 180 || Math.abs(lat) > 90 ||
        !Number.isFinite(distance) || distance <= 0) {
        fail("Некоректні координати");
    }

    res.json(await posts().find({
        location: {
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: [lon, lat]
                },
                $maxDistance: distance
            }
        }
    }).limit(50).toArray());
}));

// Детальний перегляд та лічильник
app.get("/api/posts/:id", route(async (req, res) => {
    const id = oid(req.params.id);

    const post = await posts().findOneAndUpdate(
        { _id: id },
        { $inc: { views: 1 } },
        { returnDocument: "after" }
    );

    if (!post) fail("Пост не знайдено", 404);

    changed();
    res.json(post);
}));

// Додавання поста
app.post("/api/posts", route(async (req, res) => {
    const b = req.body;

    if (!validText(b.title, 3, 200) ||
        !validText(b.content, 10, 20000)) {
        fail("Перевірте заголовок та зміст");
    }

    const author = await users().findOne({
        _id: oid(b.author_id),
        role: { $in: ["author", "admin"] }
    });

    const category = await db.collection("categories")
        .findOne({ _id: oid(b.category_id) });

    if (!author || !category) fail("Некоректний автор або категорія");

    const lon = Number(b.lon ?? 25.3254);
    const lat = Number(b.lat ?? 50.7472);

    if (!Number.isFinite(lon) || !Number.isFinite(lat) ||
        Math.abs(lon) > 180 || Math.abs(lat) > 90) {
        fail("Некоректні координати");
    }

    const post = {
        title: b.title.trim(),
        content: b.content.trim(),
        author_id: author._id,
        category_id: category._id,
        tags: String(b.tags || "").split(",")
            .map(t => t.trim()).filter(Boolean),
        comments: [],
        history: [],
        views: 0,
        likes: 0,
        dislikes: 0,
        version: 1,
        location: {
            type: "Point",
            coordinates: [lon, lat]
        },
        created_at: new Date(),
        updated_at: new Date()
    };

    const result = await posts().insertOne(post);

    changed();
    res.status(201).json({ id: result.insertedId });
}));

// Редагування та історія версій
app.put("/api/posts/:id", route(async (req, res) => {
    const post = await getPost(req.params.id);
    const { title, content } = req.body;

    if (!validText(title, 3, 200) ||
        !validText(content, 10, 20000)) {
        fail("Некоректний заголовок або зміст");
    }

    const result = await posts().updateOne(
        { _id: post._id, version: post.version },
        {
            $push: {
                history: {
                    version: post.version,
                    title: post.title,
                    content: post.content,
                    edited_at: new Date()
                }
            },
            $set: {
                title: title.trim(),
                content: content.trim(),
                updated_at: new Date()
            },
            $inc: { version: 1 }
        }
    );

    if (!result.modifiedCount) fail("Конфлікт версій", 409);

    changed();
    res.json({ success: true });
}));

// Видалення поста
app.delete("/api/posts/:id", route(async (req, res) => {
    const id = oid(req.params.id);
    const result = await posts().deleteOne({ _id: id });

    if (!result.deletedCount) fail("Пост не знайдено", 404);

    await db.collection("notifications").deleteMany({ post_id: id });

    changed();
    res.json({ success: true });
}));

// Лайки та дизлайки
app.post("/api/posts/:id/vote", route(async (req, res) => {
    const type = req.body.type;

    if (!["likes", "dislikes"].includes(type)) {
        fail("Некоректний тип голосу");
    }

    const result = await posts().updateOne(
        { _id: oid(req.params.id) },
        { $inc: { [type]: 1 } }
    );

    if (!result.matchedCount) fail("Пост не знайдено", 404);

    changed();
    res.json({ success: true });
}));

// Коментарі та вкладені відповіді
app.post("/api/posts/:id/comments", route(async (req, res) => {
    const post = await getPost(req.params.id);
    const { text, user_id, parent_id } = req.body;

    if (!validText(text, 1, 2000)) fail("Введіть коментар");

    const user = await users().findOne({ _id: oid(user_id) });
    if (!user) fail("Користувача не знайдено", 404);

    const comment = {
        _id: new ObjectId(),
        user_id: user._id,
        username: user.username,
        text: text.trim(),
        status: "pending",
        created_at: new Date(),
        replies: []
    };

    if (parent_id) {
        const parent = findComment(post.comments, parent_id);
        if (!parent) fail("Батьківський коментар не знайдено", 404);
        parent.replies = parent.replies || [];
        parent.replies.push(comment);
    } else {
        post.comments.push(comment);
    }

    const result = await posts().updateOne(
        { _id: post._id, updated_at: post.updated_at },
        {
            $set: {
                comments: post.comments,
                updated_at: new Date()
            }
        }
    );

    if (!result.modifiedCount) fail("Повторіть операцію", 409);

    await db.collection("notifications").insertOne({
        user_id: post.author_id,
        post_id: post._id,
        message: `Новий коментар від ${user.username}`,
        read: false,
        created_at: new Date()
    });

    changed();
    res.status(201).json(comment);
}));

// Модерація коментарів
app.patch("/api/posts/:id/comments/:cid", route(async (req, res) => {
    const post = await getPost(req.params.id);
    const status = req.body.status;

    if (!["pending", "approved", "rejected"].includes(status)) {
        fail("Некоректний статус");
    }

    const comment = findComment(post.comments, req.params.cid);

    if (!comment) fail("Коментар не знайдено", 404);

    comment.status = status;

    const result = await posts().updateOne(
        { _id: post._id, updated_at: post.updated_at },
        {
            $set: {
                comments: post.comments,
                updated_at: new Date()
            }
        }
    );

    if (!result.modifiedCount) fail("Повторіть операцію", 409);

    changed();
    res.json({ success: true });
}));

// Сповіщення автора
app.get("/api/notifications/:uid", route(async (req, res) => {
    res.json(await db.collection("notifications").find({
        user_id: oid(req.params.uid)
    }).sort({ created_at: -1 }).toArray());
}));

app.patch("/api/notifications/:id", route(async (req, res) => {
    await db.collection("notifications").updateOne(
        { _id: oid(req.params.id) },
        { $set: { read: true } }
    );

    res.json({ success: true });
}));

// Аналітика
app.get("/api/stats", route(async (req, res) => {
    const categories = await posts().aggregate([
        { $group: { _id: "$category_id", count: { $sum: 1 } } },
        {
            $lookup: {
                from: "categories",
                localField: "_id",
                foreignField: "_id",
                as: "category"
            }
        },
        { $unwind: "$category" },
        {
            $project: {
                _id: 0,
                name: "$category.name",
                count: 1
            }
        }
    ]).toArray();

    const authors = await posts().aggregate([
        { $group: { _id: "$author_id", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        {
            $lookup: {
                from: "users",
                localField: "_id",
                foreignField: "_id",
                as: "author"
            }
        },
        { $unwind: "$author" },
        {
            $project: {
                _id: 0,
                name: "$author.username",
                count: 1
            }
        }
    ]).toArray();

    function countComments(items) {
        return items.reduce(
            (sum, c) => sum + 1 + countComments(c.replies || []), 0
        );
    }

    const all = await posts().find().toArray();

    res.json({
        posts: all.length,
        users: await users().countDocuments(),
        comments: all.reduce((s, p) => s + countComments(p.comments), 0),
        views: all.reduce((s, p) => s + p.views, 0),
        categories,
        authors
    });
}));

// Статистика кешування
app.get("/api/cache", (req, res) => {
    res.json(cache.getStats());
});

// Обробка помилок
app.use((err, req, res, next) => {
    console.error(err.message);
    res.status(err.status || 500).json({
        error: err.status ? err.message : "Помилка сервера"
    });
});

async function start() {
    await client.connect();
    db = client.db("blog_system");

    app.listen(3000, "127.0.0.1", () => {
        console.log("MongoDB підключено");
        console.log("Сервер: http://localhost:3000");
    });
}

start().catch(console.error);
