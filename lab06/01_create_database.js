db = db.getSiblingDB("library");
db.createCollection("books");
db.createCollection("authors");
db.createCollection("users");
printjson(db.getCollectionNames());