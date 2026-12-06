EXPLAIN (ANALYZE, BUFFERS)
SELECT
    author_id,
    first_name,
    last_name,
    country
FROM authors
WHERE last_name = 'Surname_50000'
ORDER BY first_name;