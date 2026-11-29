
import psycopg  # Бібліотека для роботи з PostgreSQL
import os  # Бібліотека для роботи зі змінними середовища
from psycopg.rows import dict_row  # Отримання записів у вигляді словників


# Функція підключення до бази даних
def get_connection():
    return psycopg.connect(
        host="localhost",
        port=5432,
        dbname="bookstore",
        user="postgres",
        password=os.environ["DB_PASSWORD"],
        row_factory=dict_row
    )
