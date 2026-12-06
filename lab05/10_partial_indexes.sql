CREATE INDEX idx_ukrainian_authors
ON authors(last_name)
WHERE country = 'Ukraine';

CREATE INDEX idx_german_authors
ON authors(first_name)
WHERE country = 'Germany';

ANALYZE authors;

SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'authors';