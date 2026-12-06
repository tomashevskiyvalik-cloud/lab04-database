CREATE OR REPLACE VIEW book_catalog AS
SELECT
    b.book_id,
    b.title,
    a.first_name,
    a.last_name
FROM books b
JOIN authors a
    ON b.author_id = a.author_id;

SELECT *
FROM book_catalog
LIMIT 10;