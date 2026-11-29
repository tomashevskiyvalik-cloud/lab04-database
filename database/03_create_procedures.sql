
-- Процедура 1. Зміна ціни книги
CREATE OR REPLACE PROCEDURE update_book_price(
    p_book_id INTEGER,
    p_price NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- Перевіряємо правильність ціни
    IF p_price IS NULL OR p_price <= 0 THEN
        RAISE EXCEPTION 'Ціна повинна бути більшою за 0';
    END IF;

    -- Оновлюємо ціну книги
    UPDATE books
    SET price = p_price
    WHERE book_id = p_book_id;

    -- Перевіряємо наявність книги
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Книгу не знайдено';
    END IF;
END;
$$;


-- Процедура 2. Поповнення запасів книг
CREATE OR REPLACE PROCEDURE add_book_stock(
    p_book_id INTEGER,
    p_quantity INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- Перевіряємо введену кількість
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'Кількість повинна бути більшою за 0';
    END IF;

    -- Збільшуємо кількість книг на складі
    UPDATE books
    SET stock_quantity = stock_quantity + p_quantity
    WHERE book_id = p_book_id;

    -- Перевіряємо наявність книги
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Книгу не знайдено';
    END IF;
END;
$$;


-- Процедура 3. Зміна статусу замовлення
CREATE OR REPLACE PROCEDURE update_order_status(
    p_order_id INTEGER,
    p_status VARCHAR
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- Перевіряємо допустимі статуси
    IF p_status IS NULL OR p_status NOT IN
        ('new', 'processing', 'completed', 'cancelled') THEN
        RAISE EXCEPTION 'Невірний статус замовлення';
    END IF;

    -- Оновлюємо статус замовлення
    UPDATE orders
    SET status = p_status
    WHERE order_id = p_order_id;

    -- Перевіряємо наявність замовлення
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Замовлення не знайдено';
    END IF;
END;
$$;
