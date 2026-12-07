db.books.find({
    $and: [
        { publication_year: { $gte: 1900 } },
        { available: true }
    ]
}).toArray();