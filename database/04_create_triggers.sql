-- Функція першого тригера
CREATE OR REPLACE FUNCTION decrease_book_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Зменшуємо кількість книг, якщо їх достатньо
    UPDATE books
    SET stock_quantity = stock_quantity - NEW.quantity
    WHERE book_id = NEW.book_id
      AND stock_quantity >= NEW.quantity;

    -- Перевіряємо наявність необхідної кількості
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Недостатньо книг на складі';
    END IF;

    -- Повертаємо новий запис
    RETURN NEW;
END;
$$;

-- Створення першого тригера
CREATE TRIGGER trg_decrease_stock
AFTER INSERT ON order_items
FOR EACH ROW
EXECUTE FUNCTION decrease_book_stock();


-- Функція другого тригера
CREATE OR REPLACE FUNCTION increase_book_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Повертаємо видалені книги на склад
    UPDATE books
    SET stock_quantity = stock_quantity + OLD.quantity
    WHERE book_id = OLD.book_id;

    -- Повертаємо старий запис
    RETURN OLD;
END;
$$;

-- Створення другого тригера
CREATE TRIGGER trg_increase_stock
AFTER DELETE ON order_items
FOR EACH ROW
EXECUTE FUNCTION increase_book_stock();
