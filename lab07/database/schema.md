# Документна схема блог-системи

## База даних: blog_system

### users
- _id — ObjectId
- username — ім'я користувача
- email — електронна пошта
- password_hash — хеш пароля
- role — author, reader або admin
- created_at — дата реєстрації

### categories
- _id — ObjectId
- name — назва категорії
- description — опис
- tags — масив тегів

### posts
- _id — ObjectId
- title — заголовок
- content — текст статті
- author_id — посилання на користувача
- category_id — посилання на категорію
- tags — масив тегів
- comments — вкладені коментарі
- views — кількість переглядів
- likes — кількість лайків
- dislikes — кількість дизлайків
- history — історія редагувань
- location — координати GeoJSON
- created_at — дата створення
- updated_at — дата оновлення

### notifications
- _id — ObjectId
- user_id — отримувач сповіщення
- post_id — посилання на пост
- message — повідомлення
- read — статус прочитання
- created_at — дата створення
