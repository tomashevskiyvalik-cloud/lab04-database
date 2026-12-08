db = db.getSiblingDB("blog_system");

const schemas = {
    users: {
        bsonType: "object",
        required: ["username", "email", "password_hash", "role"],
        properties: {
            username: { bsonType: "string" },
            email: { bsonType: "string" },
            password_hash: { bsonType: "string" },
            role: { enum: ["author", "reader", "admin"] },
            created_at: { bsonType: "date" }
        }
    },

    categories: {
        bsonType: "object",
        required: ["name", "tags"],
        properties: {
            name: { bsonType: "string" },
            description: { bsonType: "string" },
            tags: {
                bsonType: "array",
                items: { bsonType: "string" }
            }
        }
    },

    posts: {
        bsonType: "object",
        required: [
            "title", "content", "author_id",
            "category_id", "tags", "comments"
        ],
        properties: {
            title: {
                bsonType: "string",
                minLength: 3,
                maxLength: 200
            },
            content: {
                bsonType: "string",
                minLength: 10
            },
            author_id: { bsonType: "objectId" },
            category_id: { bsonType: "objectId" },
            tags: {
                bsonType: "array",
                items: { bsonType: "string" }
            },
            comments: { bsonType: "array" },
            history: { bsonType: "array" },
            views: { bsonType: ["int", "long", "double"], minimum: 0 },
            likes: { bsonType: ["int", "long", "double"], minimum: 0 },
            dislikes: { bsonType: ["int", "long", "double"], minimum: 0 },
            created_at: { bsonType: "date" },
            updated_at: { bsonType: "date" },
            location: {
                bsonType: "object",
                required: ["type", "coordinates"],
                properties: {
                    type: { enum: ["Point"] },
                    coordinates: {
                        bsonType: "array",
                        minItems: 2,
                        maxItems: 2,
                        items: {
                            bsonType: ["double", "int", "long"]
                        }
                    }
                }
            }
        }
    },

    notifications: {
        bsonType: "object",
        required: ["user_id", "post_id", "message", "read"],
        properties: {
            user_id: { bsonType: "objectId" },
            post_id: { bsonType: "objectId" },
            message: { bsonType: "string" },
            read: { bsonType: "bool" },
            created_at: { bsonType: "date" }
        }
    }
};

for (const [name, schema] of Object.entries(schemas)) {
    if (!db.getCollectionNames().includes(name)) {
        db.createCollection(name, {
            validator: { $jsonSchema: schema },
            validationLevel: "strict",
            validationAction: "error"
        });
    }
}

printjson(db.getCollectionNames());