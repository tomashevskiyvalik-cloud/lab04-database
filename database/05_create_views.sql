-- Представлення 1. Детальна інформація про книги
CREATE OR REPLACE VIEW view_books_info AS
SELECT
    books.book_id,
    books.title,
    authors.first_name || ' ' || authors.last_name AS author,
    publishers.publisher_name,
    genres.genre_name,
    books.publication_year,
    books.price,
    books.stock_quantity
FROM books
JOIN authors
    ON books.author_id = authors.author_id
JOIN publishers
    ON books.publisher_id = publishers.publisher_id
JOIN genres
    ON books.genre_id = genres.genre_id;


-- Представлення 2. Інформація про замовлення
CREATE OR REPLACE VIEW view_orders_info AS
SELECT
    orders.order_id,
    customers.first_name || ' ' || customers.last_name AS customer,
    orders.order_date,
    orders.status,
    COALESCE(SUM(order_items.quantity), 0) AS total_quantity,
    COALESCE(SUM(order_items.quantity * order_items.unit_price), 0) AS total_price
FROM orders
JOIN customers
    ON orders.customer_id = customers.customer_id
LEFT JOIN order_items
    ON orders.order_id = order_items.order_id
GROUP BY
    orders.order_id,
    customers.first_name,
    customers.last_name,
    orders.order_date,
    orders.status;
