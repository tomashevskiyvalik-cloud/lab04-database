
from flask import Flask, render_template, request, redirect, url_for
from database import get_connection
from getpass import getpass
from decimal import Decimal, InvalidOperation
import psycopg
import os

# Створення Flask-застосунку
app = Flask(__name__)


# Головна сторінка з каталогом книг
@app.route("/")
def index():
    with get_connection() as conn:
        with conn.cursor() as cursor:

            # Використовуємо створене раніше представлення
            cursor.execute("""
                SELECT * FROM view_books_info
                ORDER BY book_id
            """)

            books = cursor.fetchall()

    return render_template("index.html", books=books)


# Перевірка введених числових значень
def validate_numbers():
    price = Decimal(request.form["price"])
    quantity = int(request.form["stock_quantity"])

    if not price.is_finite() or price <= 0:
        raise ValueError("Ціна повинна бути більшою за 0")

    if quantity < 0:
        raise ValueError("Кількість не може бути від'ємною")

    return price, quantity


# Додавання нової книги
@app.route("/add", methods=["GET", "POST"])
def add_book():

    error = None

    if request.method == "POST":
        try:
            # Отримуємо введені дані
            title = request.form["title"].strip()
            isbn = request.form["isbn"].strip()
            year = int(request.form["publication_year"])
            price, quantity = validate_numbers()

            # Перевіряємо правильність даних
            if not title:
                raise ValueError("Введіть назву книги")

            if len(isbn) != 13 or not isbn.isascii() or not isbn.isdigit():
                raise ValueError("ISBN повинен містити 13 цифр")

            if year < 1 or year > 2026:
                raise ValueError("Невірний рік видання")

            # Додаємо книгу до бази даних
            with get_connection() as conn:
                with conn.cursor() as cursor:
                    cursor.execute("""
                        INSERT INTO books
                        (title, isbn, publication_year,
                         price, stock_quantity, author_id,
                         publisher_id, genre_id)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        title, isbn, year, price, quantity,
                        request.form["author_id"],
                        request.form["publisher_id"],
                        request.form["genre_id"]
                    ))

            return redirect(url_for("index"))

        except (ValueError, InvalidOperation) as e:
            error = str(e)

        except psycopg.Error:
            error = "Не вдалося додати книгу. Перевірте дані та ISBN."

    # Отримуємо авторів, видавництва та жанри
    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("SELECT * FROM authors ORDER BY author_id")
            authors = cursor.fetchall()

            cursor.execute("SELECT * FROM publishers ORDER BY publisher_id")
            publishers = cursor.fetchall()

            cursor.execute("SELECT * FROM genres ORDER BY genre_id")
            genres = cursor.fetchall()

    return render_template(
        "add.html",
        authors=authors,
        publishers=publishers,
        genres=genres,
        error=error
    )


# Редагування книги
@app.route("/edit/<int:book_id>", methods=["GET", "POST"])
def edit_book(book_id):

    error = None

    if request.method == "POST":
        try:
            price, quantity = validate_numbers()

            with get_connection() as conn:
                with conn.cursor() as cursor:

                    # Використовуємо збережену процедуру
                    cursor.execute(
                        "CALL update_book_price(%s, %s)",
                        (book_id, price)
                    )

                    # Оновлюємо кількість книг
                    cursor.execute("""
                        UPDATE books
                        SET stock_quantity = %s
                        WHERE book_id = %s
                    """, (quantity, book_id))

            return redirect(url_for("index"))

        except (ValueError, InvalidOperation) as e:
            error = str(e)

        except psycopg.Error:
            error = "Не вдалося оновити книгу"

    # Отримуємо інформацію про вибрану книгу
    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT * FROM books WHERE book_id = %s",
                (book_id,)
            )

            book = cursor.fetchone()

    if book is None:
        return "Книгу не знайдено", 404

    return render_template("edit.html", book=book, error=error)


# Видалення книги
@app.route("/delete/<int:book_id>", methods=["POST"])
def delete_book(book_id):

    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:

                # Перевіряємо наявність книги в замовленнях
                cursor.execute("""
                    SELECT 1 FROM order_items
                    WHERE book_id = %s
                """, (book_id,))

                if cursor.fetchone():
                    return "Книга пов'язана із замовленням. Видалення неможливе.", 400

                # Видаляємо книгу
                cursor.execute(
                    "DELETE FROM books WHERE book_id = %s",
                    (book_id,)
                )

    except psycopg.Error:
        return "Помилка видалення книги", 400

    return redirect(url_for("index"))


# Сторінка замовлень
@app.route("/orders")
def orders():
    with get_connection() as conn:
        with conn.cursor() as cursor:

            # Використовуємо представлення замовлень
            cursor.execute("""
                SELECT * FROM view_orders_info
                ORDER BY order_id
            """)

            orders = cursor.fetchall()

    return render_template("orders.html", orders=orders)


# Запуск вебзастосунку
if __name__ == "__main__":
    os.environ["DB_PASSWORD"] = getpass("Пароль PostgreSQL: ")
    app.run(host="127.0.0.1", port=5000, debug=False)
