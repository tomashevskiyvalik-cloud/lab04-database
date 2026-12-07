db.books.createIndex(
    {
        title: "text",
        description: "text"
    },
    {
        name: "idx_text_search",
        default_language: "none"
    }
);