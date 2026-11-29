-- 1. Автори
INSERT INTO authors (first_name, last_name, country) VALUES
('George', 'Orwell', 'United Kingdom'),
('J.K.', 'Rowling', 'United Kingdom'),
('Stephen', 'King', 'USA'),
('J.R.R.', 'Tolkien', 'United Kingdom'),
('Dan', 'Brown', 'USA'),
('Agatha', 'Christie', 'United Kingdom'),
('Paulo', 'Coelho', 'Brazil'),
('Joanne', 'Harris', 'United Kingdom'),
('Ernest', 'Hemingway', 'USA'),
('Victor', 'Hugo', 'France');

-- 2. Видавництва
INSERT INTO publishers (publisher_name, city, country) VALUES
('Penguin Books', 'London', 'United Kingdom'),
('Bloomsbury', 'London', 'United Kingdom'),
('Scribner', 'New York', 'USA'),
('HarperCollins', 'New York', 'USA'),
('Macmillan', 'London', 'United Kingdom'),
('Oxford University Press', 'Oxford', 'United Kingdom'),
('Simon & Schuster', 'New York', 'USA'),
('Vintage Books', 'New York', 'USA'),
('Hachette', 'Paris', 'France'),
('Alpina Publisher', 'Moscow', 'Russia');

-- 3. Жанри
INSERT INTO genres (genre_name, description) VALUES
('Fantasy', 'Фантастичні світи та пригоди'),
('Science Fiction', 'Наукова фантастика'),
('Detective', 'Детективні історії'),
('Horror', 'Жахи та містика'),
('Romance', 'Романтична література'),
('Adventure', 'Пригодницька література'),
('Drama', 'Драматичні твори'),
('History', 'Історична література'),
('Thriller', 'Напружені та захопливі історії'),
('Classic', 'Класична література');

-- 4. Книги
INSERT INTO books
(title, isbn, publication_year, price, stock_quantity,
 author_id, publisher_id, genre_id)
VALUES
('1984', '9780451524935', 1949, 350.00, 20, 1, 1, 10),
('Harry Potter', '9780747532699', 1997, 420.00, 15, 2, 2, 1),
('The Shining', '9780307743657', 1977, 390.00, 12, 3, 3, 4),
('The Hobbit', '9780547928227', 1937, 450.00, 18, 4, 4, 1),
('The Da Vinci Code', '9780307474278', 2003, 380.00, 14, 5, 5, 9),
('Murder on the Orient Express', '9780062693662', 1934, 320.00, 10, 6, 6, 3),
('The Alchemist', '9780061122415', 1988, 290.00, 25, 7, 7, 6),
('Chocolat', '9780060959470', 1999, 310.00, 11, 8, 8, 5),
('The Old Man and the Sea', '9780684801223', 1952, 270.00, 16, 9, 9, 7),
('Les Miserables', '9780451419439', 1862, 490.00, 8, 10, 10, 10);

-- 5. Покупці
INSERT INTO customers (first_name, last_name, email, phone) VALUES
('Ivan', 'Petrenko', 'ivan@gmail.com', '+380501111111'),
('Olena', 'Shevchenko', 'olena@gmail.com', '+380502222222'),
('Andriy', 'Kovalenko', 'andriy@gmail.com', '+380503333333'),
('Maria', 'Bondarenko', 'maria@gmail.com', '+380504444444'),
('Dmytro', 'Tkachenko', 'dmytro@gmail.com', '+380505555555'),
('Sofia', 'Melnyk', 'sofia@gmail.com', '+380506666666'),
('Maksym', 'Boyko', 'maksym@gmail.com', '+380507777777'),
('Anna', 'Kravchenko', 'anna@gmail.com', '+380508888888'),
('Artem', 'Lysenko', 'artem@gmail.com', '+380509999999'),
('Kateryna', 'Moroz', 'kateryna@gmail.com', '+380501010101');

-- 6. Замовлення
INSERT INTO orders (customer_id, status) VALUES
(1, 'new'),
(2, 'completed'),
(3, 'processing'),
(4, 'new'),
(5, 'completed'),
(6, 'processing'),
(7, 'new'),
(8, 'completed'),
(9, 'new'),
(10, 'processing');

-- 7. Позиції замовлень
INSERT INTO order_items (order_id, book_id, quantity, unit_price) VALUES
(1, 1, 1, 350.00),
(2, 2, 2, 420.00),
(3, 3, 1, 390.00),
(4, 4, 1, 450.00),
(5, 5, 2, 380.00),
(6, 6, 1, 320.00),
(7, 7, 3, 290.00),
(8, 8, 1, 310.00),
(9, 9, 2, 270.00),
(10, 10, 1, 490.00);

-- Перевірка кількості записів
SELECT 'authors' AS table_name, COUNT(*) AS total FROM authors
UNION ALL
SELECT 'publishers', COUNT(*) FROM publishers
UNION ALL
SELECT 'genres', COUNT(*) FROM genres
UNION ALL
SELECT 'books', COUNT(*) FROM books
UNION ALL
SELECT 'customers', COUNT(*) FROM customers
UNION ALL
SELECT 'orders', COUNT(*) FROM orders
UNION ALL
SELECT 'order_items', COUNT(*) FROM order_items;
