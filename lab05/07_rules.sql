CREATE OR REPLACE VIEW author_details AS
SELECT
    a.author_id,
    a.first_name,
    a.last_name,
    a.country,
    COALESCE(s.total_books, 0) AS total_books
FROM authors a
LEFT JOIN (
    SELECT
        author_id,
        COUNT(*) AS total_books
    FROM books
    GROUP BY author_id
) s ON a.author_id = s.author_id;

CREATE RULE author_details_update AS
ON UPDATE TO author_details
DO INSTEAD
UPDATE authors
SET
    first_name = NEW.first_name,
    last_name = NEW.last_name,
    country = NEW.country
WHERE author_id = OLD.author_id;

SELECT *
FROM author_details
LIMIT 10;