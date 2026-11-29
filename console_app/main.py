
import psycopg  # Бібліотека для роботи з PostgreSQL
from database import get_connection  # Функція підключення


# Перегляд усіх книг
def show_books(conn):
    with conn.cursor() as cursor:

        # Отримуємо інформацію про книги
        cursor.execute("""
            SELECT book_id, title, price, stock_quantity
            FROM books
            ORDER BY book_id
        """)

        # Зберігаємо результати запиту
        books = cursor.fetchall()

        print("\n--- Список книг ---")

        # Виводимо кожну книгу
        for book in books:
            print(
                f"ID: {book[0]} | "
                f"Назва: {book[1]} | "
                f"Ціна: {book[2]} грн | "
                f"Кількість: {book[3]}"
            )


# Додавання нової книги
def add_book(conn):

    # Введення інформації користувачем
    title = input("Назва книги: ")
    isbn = input("ISBN: ")
    year = int(input("Рік видання: "))
    price = float(input("Ціна: "))
    quantity = int(input("Кількість: "))
    author_id = int(input("ID автора: "))
    publisher_id = int(input("ID видавництва: "))
    genre_id = int(input("ID жанру: "))

    with conn.cursor() as cursor:

        # Додаємо новий запис у таблицю books
        cursor.execute("""
            INSERT INTO books
            (title, isbn, publication_year, price,
             stock_quantity, author_id, publisher_id, genre_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            title, isbn, year, price, quantity,
            author_id, publisher_id, genre_id
        ))

    print("Книгу успішно додано!")


# Редагування інформації про книгу
def update_book(conn):

    # Отримуємо ID книги та нові значення
    book_id = int(input("ID книги: "))
    price = float(input("Нова ціна: "))
    quantity = int(input("Нова кількість: "))

    with conn.cursor() as cursor:

        # Оновлюємо ціну та кількість книги
        cursor.execute("""
            UPDATE books
            SET price = %s, stock_quantity = %s
            WHERE book_id = %s
        """, (price, quantity, book_id))

        # Перевіряємо, чи знайдено книгу
        if cursor.rowcount > 0:
            print("Книгу успішно оновлено!")
        else:
            print("Книгу не знайдено!")


# Видалення книги
def delete_book(conn):

    # Введення ID книги
    book_id = int(input("ID книги для видалення: "))

    with conn.cursor() as cursor:

        # Видаляємо запис за його ID
        cursor.execute("""
            DELETE FROM books
            WHERE book_id = %s
        """, (book_id,))

        # Перевіряємо результат видалення
        if cursor.rowcount > 0:
            print("Книгу успішно видалено!")
        else:
            print("Книгу не знайдено!")


# Головна функція програми
def main():

    # Підключення до бази даних
    try:
        conn = get_connection()
        conn.autocommit = True
        print("Підключення до PostgreSQL успішне!")

    except psycopg.Error as error:
        print("Помилка підключення:", error)
        return

    # Головний цикл програми
    try:
        while True:

            # Виведення меню
            print("\n===== КНИЖКОВИЙ МАГАЗИН =====")
            print("1. Переглянути книги")
            print("2. Додати книгу")
            print("3. Редагувати книгу")
            print("4. Видалити книгу")
            print("0. Вихід")

            # Отримуємо вибір користувача
            choice = input("Оберіть дію: ")

            try:
                if choice == "1":
                    show_books(conn)

                elif choice == "2":
                    add_book(conn)

                elif choice == "3":
                    update_book(conn)

                elif choice == "4":
                    delete_book(conn)

                elif choice == "0":
                    print("Програму завершено!")
                    break

                else:
                    print("Невірний вибір!")

            except ValueError:
                print("Помилка: введіть правильне число!")

            except psycopg.Error as error:
                print("Помилка бази даних:", error)

    finally:
        # Закриваємо підключення до бази
        conn.close()


# Запуск головної функції
if __name__ == "__main__":
    main()
