
import psycopg  # Бібліотека для роботи з PostgreSQL
from getpass import getpass  # Приховане введення пароля

# Функція підключення до бази даних
def get_connection():
    return psycopg.connect(
        host="localhost",       # Адреса сервера
        port=5432,              # Порт PostgreSQL
        dbname="bookstore",     # Назва бази даних
        user="postgres",        # Ім'я користувача
        password=getpass("Пароль PostgreSQL: ")
    )
