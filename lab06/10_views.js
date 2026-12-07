db.createView(
    "available_books",
    "books",
    [
        {
            $match: {
                available: true
            }
        },
        {
            $project: {
                title: 1,
                author: 1,
                publication_year: 1,
                pages: 1,
                _id: 0
            }
        }
    ]
);