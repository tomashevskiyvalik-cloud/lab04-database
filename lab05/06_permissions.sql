CREATE USER report_viewer
WITH PASSWORD 'Lab05_Viewer_2026!';

DO $$
BEGIN
    EXECUTE format(
        'GRANT CONNECT ON DATABASE %I TO report_viewer',
        current_database()
    );
END;
$$;

GRANT USAGE ON SCHEMA public
TO report_viewer;

GRANT SELECT ON authors, books
TO report_viewer;

GRANT SELECT ON book_catalog, author_statistics
TO report_viewer;

REVOKE INSERT, UPDATE, DELETE
ON authors, books
FROM report_viewer;