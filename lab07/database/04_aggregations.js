db = db.getSiblingDB("blog_system");

// Топ 10 авторів
print("ТОП 10 АВТОРІВ");

printjson(db.posts.aggregate([
    {
        $group: {
            _id: "$author_id",
            count: { $sum: 1 }
        }
    },
    {
        $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "author"
        }
    },
    { $unwind: "$author" },
    { $sort: { count: -1 } },
    { $limit: 10 },
    {
        $project: {
            _id: 0,
            author: "$author.username",
            count: 1
        }
    }
]).toArray());

// Популярні категорії
print("ПОПУЛЯРНІ КАТЕГОРІЇ");

printjson(db.posts.aggregate([
    {
        $group: {
            _id: "$category_id",
            count: { $sum: 1 }
        }
    },
    {
        $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category"
        }
    },
    { $unwind: "$category" },
    { $sort: { count: -1 } },
    {
        $project: {
            _id: 0,
            category: "$category.name",
            count: 1
        }
    }
]).toArray());

// Статистика коментарів
print("СТАТИСТИКА КОМЕНТАРІВ");

printjson(db.posts.aggregate([
    {
        $project: {
            comments_count: { $size: "$comments" }
        }
    },
    {
        $group: {
            _id: null,
            total: { $sum: "$comments_count" },
            average: { $avg: "$comments_count" }
        }
    }
]).toArray());