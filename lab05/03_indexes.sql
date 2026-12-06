CREATE INDEX IF NOT EXISTS idx_authors_last_name
ON authors(last_name);

CREATE INDEX IF NOT EXISTS idx_authors_country
ON authors(country);

CREATE INDEX IF NOT EXISTS idx_authors_first_name
ON authors(first_name);

ANALYZE authors;

SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'authors';