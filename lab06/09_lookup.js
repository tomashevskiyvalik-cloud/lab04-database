db.authors.find().forEach(function(author) {
    db.books.updateMany(
        {
            author: author.name
        },
        {
            $set: {
                author_id: author._id
            }
        }
    );
});

db.books.findOne({
    title: "Кобзар"
});