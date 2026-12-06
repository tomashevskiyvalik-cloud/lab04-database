INSERT INTO authors (first_name, last_name, country)
SELECT
    'TestAuthor_' || g,
    'Surname_' || g,
    CASE
        WHEN g % 100 = 0 THEN 'Ukraine'
        ELSE 'Poland'
    END
FROM generate_series(1, 100000) AS g;

ANALYZE authors;

SELECT COUNT(*) AS total_authors
FROM authors;