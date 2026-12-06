# Звіт з лабораторної роботи №5

## Загальна інформація
- ПІБ студента: Томашевський Валентин Дмитрович
- Група: ІПЗ-32
- Варіант (предметна область): книжковий магазин
- Рівень виконання: 1 та 2
- Тема: Керування БД, оптимізація продуктивності та автоматизація
- СУБД: PostgreSQL

## Мета роботи
Опанувати аналіз продуктивності SQL-запитів, створення індексів, представлень і тригерів, керування правами доступу, резервне копіювання та відновлення бази даних.

## Опис бази даних та підготовка тестових даних
Використовується база даних книжкового магазину з попередньої лабораторної роботи. Основні експерименти проводяться над таблицями `authors` та `books`.

### Структура бази даних

Використовується база даних попередньої лабораторної роботи. Для SQL-скриптів створено папку `lab05`.

```sql
SELECT current_database();
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;
```

*Скріншот №1 — структура таблиць у Query Tool.*

### Наповнення тестовими даними

Файл: [01_test_data.sql](01_test_data.sql).

```sql
INSERT INTO authors (first_name, last_name, country)
SELECT 'TestAuthor_' || g, 'Surname_' || g,
       CASE WHEN g % 100 = 0 THEN 'Ukraine' ELSE 'Poland' END
FROM generate_series(1, 100000) AS g;
ANALYZE authors;
SELECT COUNT(*) AS total_authors FROM authors;
```


*Скріншот №2 — результат COUNT(*) після наповнення таблиці.*

## Аналіз продуктивності до та після оптимізації

### Аналіз до оптимізації

Файл: [02_explain.sql](02_explain.sql).

#### Запит №1. Пошук за прізвищем

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT author_id, first_name, last_name, country
FROM authors WHERE last_name = 'Surname_50000'
ORDER BY first_name;
```

*Скріншот №3 — план виконання та Execution Time першого запиту.*

#### Запит №2. Підрахунок авторів за країною

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT country, COUNT(*) AS author_count
FROM authors WHERE country = 'Ukraine' GROUP BY country;
```

*Скріншот №4 — план виконання та Execution Time другого запиту.*

#### Запит №3. Підрахунок книг автора

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT a.author_id, a.first_name, a.last_name,
       COUNT(b.book_id) AS book_count
FROM authors a LEFT JOIN books b ON a.author_id = b.author_id
WHERE a.first_name = 'TestAuthor_75000'
GROUP BY a.author_id, a.first_name, a.last_name;
```

*Скріншот №5 — план виконання та Execution Time третього запиту.*

## Опис та обґрунтування створених індексів

### Створення індексів

Файл: [03_indexes.sql](03_indexes.sql).

```sql
CREATE INDEX IF NOT EXISTS idx_authors_last_name ON authors(last_name);
CREATE INDEX IF NOT EXISTS idx_authors_country ON authors(country);
CREATE INDEX IF NOT EXISTS idx_authors_first_name ON authors(first_name);
ANALYZE authors;
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'authors';
```

*Скріншот №6 — список створених індексів.*

## Результати оптимізації

### Порівняння часу виконання

Повторно виконуються три запити з розділу аналізу до оптимізації без зміни їхнього тексту.

*Скріншот №7 — перший запит після оптимізації.*

*Скріншот №8 — другий запит після оптимізації.*

*Скріншот №9 — третій запит після оптимізації.*


## SQL-код представлень та тригерів

### Представлення VIEW

Файл: [04_views.sql](04_views.sql).

```sql
CREATE OR REPLACE VIEW book_catalog AS
SELECT b.book_id, b.title, a.first_name, a.last_name
FROM books b JOIN authors a ON b.author_id = a.author_id;
SELECT * FROM book_catalog LIMIT 10;
```

Представлення об'єднує інформацію про книги та авторів.

*Скріншот №10 — результат SELECT з book_catalog.*

```sql
CREATE OR REPLACE VIEW author_statistics AS
SELECT a.author_id, a.first_name, a.last_name, COUNT(b.book_id) AS total_books
FROM authors a LEFT JOIN books b ON a.author_id = b.author_id
GROUP BY a.author_id, a.first_name, a.last_name;
SELECT * FROM author_statistics ORDER BY total_books DESC LIMIT 10;
```

*Скріншот №11 — статистика кількості книг авторів.*

### Тригер логування та перевірка його роботи

Файл: [05_triggers.sql](05_triggers.sql).

```sql
CREATE TABLE IF NOT EXISTS audit_log (
    log_id SERIAL PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    operation VARCHAR(10) NOT NULL,
    record_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    changed_by VARCHAR(100),
    changed_at TIMESTAMP DEFAULT NOW()
);
CREATE OR REPLACE FUNCTION log_author_changes()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO audit_log (table_name, operation, record_id, new_values, changed_by)
    VALUES (TG_TABLE_NAME, TG_OP, NEW.author_id, to_jsonb(NEW), current_user);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_author_changes AFTER INSERT ON authors
FOR EACH ROW EXECUTE FUNCTION log_author_changes();

INSERT INTO authors (first_name, last_name, country)
VALUES ('AuditTest', 'Author', 'Ukraine');
SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 5;
```

Очікується запис INSERT у журналі.

*Скріншот №12 — запис автоматичного логування.*

## Документація системи прав доступу

### Обмежений користувач

Файл: [06_permissions.sql](06_permissions.sql).

```sql
CREATE USER report_viewer WITH LOGIN;
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO report_viewer', current_database());
END;
$$;
GRANT USAGE ON SCHEMA public TO report_viewer;
GRANT SELECT ON authors, books TO report_viewer;
GRANT SELECT ON book_catalog, author_statistics TO report_viewer;
REVOKE INSERT, UPDATE, DELETE ON authors, books FROM report_viewer;
```

```sql
SET ROLE report_viewer;
SELECT * FROM authors LIMIT 5;
```

*Скріншот №13 — успішне читання даних.*

```sql
INSERT INTO authors (first_name, last_name, country)
VALUES ('PermissionTest', 'Author', 'Ukraine');
```

Очікується помилка `permission denied for table authors`.

*Скріншот №14 — відмова у вставці.*

```sql
RESET ROLE;
```

## Додаткова функціональність (рівень 2)

### Представлення з RULES

Файл: [07_rules.sql](07_rules.sql).

```sql
CREATE OR REPLACE VIEW author_details AS
SELECT a.author_id, a.first_name, a.last_name, a.country,
       COALESCE(s.total_books, 0) AS total_books
FROM authors a LEFT JOIN (
    SELECT author_id, COUNT(*) AS total_books FROM books GROUP BY author_id
) s ON a.author_id = s.author_id;
CREATE RULE author_details_update AS ON UPDATE TO author_details
DO INSTEAD UPDATE authors
SET first_name = NEW.first_name, last_name = NEW.last_name, country = NEW.country
WHERE author_id = OLD.author_id;
SELECT * FROM author_details LIMIT 10;
```

*Скріншот №15 — складне представлення author_details.*

```sql
UPDATE author_details SET country = 'Germany'
WHERE first_name = 'TestAuthor_50000';
SELECT * FROM authors WHERE first_name = 'TestAuthor_50000';
```

*Скріншот №16 — зміна країни автора на Germany через представлення.*

### Тригер валідації

Файл: [08_validation.sql](08_validation.sql).

```sql
CREATE OR REPLACE FUNCTION validate_author()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.first_name IS NULL OR TRIM(NEW.first_name) = '' THEN
        RAISE EXCEPTION 'Author first name cannot be empty';
    END IF;
    IF NEW.last_name IS NULL OR TRIM(NEW.last_name) = '' THEN
        RAISE EXCEPTION 'Author last name cannot be empty';
    END IF;
    IF NEW.country IS NULL OR TRIM(NEW.country) = '' THEN
        RAISE EXCEPTION 'Author country cannot be empty';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_validate_author BEFORE INSERT OR UPDATE ON authors
FOR EACH ROW EXECUTE FUNCTION validate_author();

INSERT INTO authors (first_name, last_name, country)
VALUES ('ValidationTest', 'Valid', 'Ukraine');
SELECT * FROM authors WHERE first_name = 'ValidationTest';
```

*Скріншот №17 — успішна вставка коректних даних.*

```sql
INSERT INTO authors (first_name, last_name, country)
VALUES ('', 'Invalid', 'Ukraine');
```

*Скріншот №18 — помилка Author first name cannot be empty.*

### Розширена система аудиту

Файл: [09_audit.sql](09_audit.sql).

```sql
DROP TRIGGER IF EXISTS trg_author_changes ON authors;
CREATE OR REPLACE FUNCTION comprehensive_audit()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (table_name, operation, record_id, new_values, changed_by)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.author_id, to_jsonb(NEW), current_user);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_log (table_name, operation, record_id, old_values, new_values, changed_by)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.author_id, to_jsonb(OLD), to_jsonb(NEW), current_user);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (table_name, operation, record_id, old_values, changed_by)
        VALUES (TG_TABLE_NAME, TG_OP, OLD.author_id, to_jsonb(OLD), current_user);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_comprehensive_audit AFTER INSERT OR UPDATE OR DELETE ON authors
FOR EACH ROW EXECUTE FUNCTION comprehensive_audit();

INSERT INTO authors (first_name, last_name, country)
VALUES ('FullAuditTest', 'Author', 'Ukraine');
UPDATE authors SET country = 'Germany' WHERE first_name = 'FullAuditTest';
DELETE FROM authors WHERE first_name = 'FullAuditTest';
SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 3;
```

Журнал зберігає назву таблиці, операцію, користувача, час та старі й нові значення у JSONB.

*Скріншот №19 — три записи журналу INSERT, UPDATE, DELETE.*

### Часткові індекси

Файл: [10_partial_indexes.sql](10_partial_indexes.sql).

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM authors WHERE country = 'Ukraine' ORDER BY last_name LIMIT 10;
```

*Скріншот №20 — перший план до створення часткового індексу.*

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM authors WHERE country = 'Germany' ORDER BY first_name LIMIT 10;
```

*Скріншот №21 — другий план до створення часткового індексу.*

```sql
CREATE INDEX idx_ukrainian_authors ON authors(last_name) WHERE country = 'Ukraine';
CREATE INDEX idx_german_authors ON authors(first_name) WHERE country = 'Germany';
ANALYZE authors;
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'authors';
```

Індекси охоплюють лише авторів відповідної країни, що зменшує розмір індексованої множини.

*Скріншот №22 — список часткових індексів.*

Повторно виконуються обидва запити EXPLAIN ANALYZE.

*Скріншот №23 — перший план після створення часткового індексу.*

*Скріншот №24 — другий план після створення часткового індексу.*

## Резервне копіювання та відновлення бази даних

### Резервне копіювання

Команди резервного копіювання PowerShell (назва бази уточнюється за фактичним результатом `current_database()`):

```powershell
$pg = Get-ChildItem "C:\Program Files\PostgreSQL" -Directory | Where-Object { Test-Path "$($_.FullName)\bin\pg_dump.exe" } | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$bin = Join-Path $pg.FullName "bin"
& "$bin\pg_dump.exe" -h localhost -U postgres -d bookstore -F c -v -f backup.dump
Get-Item backup.dump
```

*Скріншот №25 — успішне завершення pg_dump у терміналі.*

*Скріншот №26 — файл backup.dump у папці lab05.*

### Відновлення бази даних

```powershell
& "$bin\createdb.exe" -h localhost -U postgres bookstore_restore
& "$bin\pg_restore.exe" -h localhost -U postgres -d bookstore_restore --exit-on-error -v backup.dump
```

*Скріншот №27 — завершення pg_restore.*

У Query Tool відновленої бази:

```sql
SELECT current_database() AS database_name, COUNT(*) AS total_authors FROM authors;
```

*Скріншот №28 — назва відновленої бази та кількість авторів.*

```sql
SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 5;
```

*Скріншот №29 — відновлений журнал аудиту.*

Кількість авторів у початковій базі: ___; у відновленій: ___. Результат перевірки: __________.

## Контрольні запитання

1. **EXPLAIN та EXPLAIN ANALYZE.** EXPLAIN показує оцінений план, а EXPLAIN ANALYZE виконує запит і показує фактичну статистику. Для запитів зміни даних потрібно враховувати побічні ефекти виконання.
2. **Типи індексів.** B-tree — рівність, діапазони, сортування; Hash — рівність; GIN — масиви, JSONB, повнотекстовий пошук; GiST та SP-GiST — спеціалізований пошук; BRIN — великі фізично впорядковані таблиці.
3. **Часткові індекси.** Індексують підмножину рядків за умовою WHERE. Особливо корисні для невеликих підмножин, до яких часто звертаються.
4. **VIEW та MATERIALIZED VIEW.** Звичайне представлення зберігає запит, матеріалізоване — його результат, який потрібно оновлювати. Приклади: каталог книг та збережена агрегована статистика.
5. **Тригери.** BEFORE виконується перед операцією, AFTER — після неї, INSTEAD OF — замість операції над представленням. Тригер може виконуватися для рядка або оператора залежно від визначення.
6. **Права доступу.** Принцип мінімальних привілеїв зменшує ризик несанкціонованих змін. PostgreSQL підтримує права на бази, схеми, таблиці, стовпці та інші об'єкти.
7. **Резервне копіювання.** Логічне копіювання зручне для перенесення окремих об'єктів; фізичне копіювання зберігає файли кластера та потребує сумісного середовища.
8. **Каскадні тригери.** Операція одного тригера може активувати інший, наприклад оновлення підсумкової таблиці після зміни замовлення.
9. **Вплив індексів на запис.** INSERT, UPDATE та DELETE можуть потребувати підтримки індексів, що збільшує витрати часу та дискового простору.
10. **PITR.** Відновлення до певного моменту потребує фізичної базової копії, архівованих WAL та налаштувань цільового часу відновлення.

## Висновки

У роботі досліджуються методи оптимізації запитів, представлення, тригери, аудит, обмеження прав та резервне копіювання PostgreSQL. Індекси доцільно створювати відповідно до реальних умов пошуку та перевіряти їх ефективність через EXPLAIN ANALYZE. Надмірна індексація може збільшити витрати на запис.