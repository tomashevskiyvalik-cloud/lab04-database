db.books.find({
    available: true,
    publication_year: { $gte: 1900 }
}).sort({
    publication_year: -1
}).explain("executionStats");