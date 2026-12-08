db = db.getSiblingDB("blog_system");

// Унікальні користувачі
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });

// Унікальні категорії
db.categories.createIndex({ name: 1 }, { unique: true });

// Пошук за автором
db.posts.createIndex(
    { author_id: 1 },
    { name: "idx_author" }
);

// Пошук за категорією
db.posts.createIndex(
    { category_id: 1 },
    { name: "idx_category" }
);

// Сортування за датою
db.posts.createIndex(
    { created_at: -1 },
    { name: "idx_date" }
);

// Пошук за тегами
db.posts.createIndex(
    { tags: 1 },
    { name: "idx_tags" }
);

// Повнотекстовий пошук
db.posts.createIndex(
    { title: "text", content: "text" },
    {
        name: "idx_text",
        default_language: "none"
    }
);

// Геопросторовий індекс
db.posts.createIndex(
    { location: "2dsphere" },
    { name: "idx_location" }
);

// Індекс сповіщень
db.notifications.createIndex(
    { user_id: 1, read: 1 }
);

printjson(db.posts.getIndexes());