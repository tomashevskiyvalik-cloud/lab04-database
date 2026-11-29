-- Запит 1. Виведення всіх книг та їхніх авторів
SELECT
    books.title,
    authors.first_name,
    authors.last_name,
    books.price
FROM books
JOIN authors ON books.author_id = authors.author_id;

-- Запит 2. Пошук книг за жанром Fantasy
SELECT
    books.title,
    genres.genre_name,
    books.price
FROM books
JOIN genres ON books.genre_id = genres.genre_id
WHERE genres.genre_name = 'Fantasy';

-- Запит 3. Перегляд замовлень покупців
SELECT
    orders.order_id,
    customers.first_name,
    customers.last_name,
    orders.order_date,
    orders.status
FROM orders
JOIN customers ON orders.customer_id = customers.customer_id
ORDER BY orders.order_id;

-- Запит 4. Виведення трьох найдорожчих книг
SELECT
    title,
    price
FROM books
ORDER BY price DESC
LIMIT 3;

-- Запит 5. Підрахунок загальної вартості замовлень
SELECT
    orders.order_id,
    customers.first_name,
    customers.last_name,
    SUM(order_items.quantity * order_items.unit_price) AS total_price
FROM orders
JOIN customers ON orders.customer_id = customers.customer_id
JOIN order_items ON orders.order_id = order_items.order_id
GROUP BY
    orders.order_id,
    customers.first_name,
    customers.last_name
ORDER BY orders.order_id;



-- =========================================
-- Аналітичні SQL-запити другого рівня
-- =========================================

-- Запит 6. Статистика продажів за жанрами
SELECT
    genres.genre_name,
    SUM(order_items.quantity) AS sold_books,
    SUM(order_items.quantity * order_items.unit_price) AS revenue
FROM genres
JOIN books ON genres.genre_id = books.genre_id
JOIN order_items ON books.book_id = order_items.book_id
JOIN orders ON order_items.order_id = orders.order_id
WHERE orders.status = 'completed'
GROUP BY genres.genre_name
ORDER BY revenue DESC;


-- Запит 7. Рейтинг покупців за сумою покупок
SELECT
    customers.first_name,
    customers.last_name,
    COUNT(DISTINCT orders.order_id) AS total_orders,
    SUM(order_items.quantity * order_items.unit_price) AS total_spent
FROM customers
JOIN orders ON customers.customer_id = orders.customer_id
JOIN order_items ON orders.order_id = order_items.order_id
WHERE orders.status = 'completed'
GROUP BY
    customers.customer_id,
    customers.first_name,
    customers.last_name
ORDER BY total_spent DESC;


-- Запит 8. Рейтинг популярності книг
WITH book_sales AS (
    SELECT
        books.book_id,
        books.title,
        COALESCE(SUM(order_items.quantity), 0) AS total_sold
    FROM books
    LEFT JOIN order_items
        ON books.book_id = order_items.book_id
    LEFT JOIN orders
        ON order_items.order_id = orders.order_id
    WHERE orders.status = 'completed'
       OR orders.order_id IS NULL
    GROUP BY books.book_id, books.title
)
SELECT
    title,
    total_sold,
    RANK() OVER (ORDER BY total_sold DESC) AS sales_rank
FROM book_sales
ORDER BY sales_rank, title;
