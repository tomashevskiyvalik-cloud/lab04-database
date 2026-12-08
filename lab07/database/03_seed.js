const { MongoClient, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");

const client = new MongoClient("mongodb://localhost:27017");

async function main() {
    await client.connect();

    const db = client.db("blog_system");

    if (await db.collection("users").countDocuments() > 0) {
        console.log("База вже містить дані. Повторне наповнення скасовано.");
        return;
    }

    const names = [
        "Олександр", "Максим", "Іван", "Андрій",
        "Дмитро", "Владислав", "Артем", "Богдан",
        "Михайло", "Роман", "Анна", "Марія",
        "Олена", "Ірина", "Софія", "Катерина",
        "Юлія", "Оксана", "Наталія", "Вікторія"
    ];

    const passwordHash = await bcrypt.hash("DemoPassword123", 10);

    const users = names.map((name, i) => ({
        _id: new ObjectId(),
        username: `user${i + 1}`,
        name,
        email: `user${i + 1}@example.com`,
        password_hash: passwordHash,
        role: i === 19 ? "admin" : i < 10 ? "author" : "reader",
        created_at: new Date()
    }));

    const categoryNames = [
        "Технології", "Програмування", "Ігри",
        "Наука", "Освіта", "Подорожі",
        "Спорт", "Музика", "Кіно", "Культура"
    ];

    const categories = categoryNames.map((name, i) => ({
        _id: new ObjectId(),
        name,
        description: `Статті на тему ${name}`,
        tags: [name.toLowerCase(), "цікаве", "новини"]
    }));

    const topics = [
        "Сучасні комп'ютерні технології",
        "Розробка вебзастосунків",
        "Огляд комп'ютерних ігор",
        "Нові наукові відкриття",
        "Ефективне навчання",
        "Подорожі Україною",
        "Активний спосіб життя",
        "Сучасна українська музика",
        "Огляд кінематографу",
        "Українські культурні традиції"
    ];

    const cities = [
        [25.3254, 50.7472],
        [30.5234, 50.4501],
        [24.0316, 49.8429],
        [30.7233, 46.4825],
        [36.2304, 49.9935]
    ];

    const commentsText = [
        "Дуже цікава стаття!",
        "Дякую за корисну інформацію.",
        "Хотілося б більше прикладів.",
        "Чудове пояснення теми.",
        "З нетерпінням чекаю продовження."
    ];

    const posts = [];

    for (let i = 0; i < 50; i++) {
        const category = categories[i % 10];
        const author = users[i % 10];

        const comments = Array.from({ length: 5 }, (_, j) => ({
            _id: new ObjectId(),
            user_id: users[(i + j + 10) % 20]._id,
            username: users[(i + j + 10) % 20].username,
            text: commentsText[j],
            status: j === 4 ? "pending" : "approved",
            created_at: new Date(),
            replies: []
        }));

        posts.push({
            _id: new ObjectId(),
            title: `${topics[i % 10]} — частина ${Math.floor(i / 10) + 1}`,
            content: `У цій статті розглядається тема «${topics[i % 10]}». Матеріал містить корисні рекомендації, практичні приклади та цікаві факти.`,
            author_id: author._id,
            category_id: category._id,
            tags: [category.name.toLowerCase(), "цікаве", "огляд"],
            comments,
            views: 20 + i * 17,
            likes: i % 25,
            dislikes: i % 4,
            history: [],
            version: 1,
            location: {
                type: "Point",
                coordinates: cities[i % cities.length]
            },
            created_at: new Date(Date.now() - i * 86400000),
            updated_at: new Date()
        });
    }

    await db.collection("users").insertMany(users);
    await db.collection("categories").insertMany(categories);
    await db.collection("posts").insertMany(posts);

    console.log("Користувачів:", users.length);
    console.log("Категорій:", categories.length);
    console.log("Постів:", posts.length);
    console.log("Коментарів:", posts.reduce(
        (sum, post) => sum + post.comments.length, 0
    ));
}

main()
    .catch(console.error)
    .finally(() => client.close());