db.books.insertMany(
    Array.from({ length: 20000 }, (_, i) => ({
        title: "BenchmarkBook_" + i,
        author: "BenchmarkAuthor_" + (i % 100),
        publication_year: 1900 + (i % 125),
        pages: 100 + (i % 400),
        isbn: "BENCH-" + i,
        genres: ["тест"],
        available: true,
        benchmark: true
    }))
);

db.books.countDocuments();