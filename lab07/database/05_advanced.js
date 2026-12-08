db = db.getSiblingDB("blog_system");

// Пошук за кількома тегами
print("ПОШУК ЗА ТЕГАМИ");

printjson(db.posts.find(
    { tags: { $all: ["цікаве", "огляд"] } },
    { title: 1, tags: 1 }
).limit(5).toArray());

// Повнотекстовий пошук
print("ТЕКСТОВИЙ ПОШУК");

printjson(db.posts.find(
    { $text: { $search: "програмування" } },
    { title: 1, score: { $meta: "textScore" } }
).sort({
    score: { $meta: "textScore" }
}).toArray());

// Пагінація
print("ПАГІНАЦІЯ");

printjson(db.posts.aggregate([
    { $sort: { created_at: -1, _id: 1 } },
    { $skip: 5 },
    { $limit: 5 },
    { $project: { title: 1, created_at: 1 } }
]).toArray());

// Геопросторовий пошук
print("ГЕОПОШУК");

printjson(db.posts.find(
    {
        location: {
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: [25.3254, 50.7472]
                },
                $maxDistance: 50000
            }
        }
    },
    { title: 1, location: 1 }
).limit(5).toArray());