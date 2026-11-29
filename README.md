# Сервіс скорочення посилань

Лабораторна робота № 6 з курсу «Веб-програмування на стороні сервера».
Express.js 5 + PostgreSQL (pg-promise) + Docker. Специфікація API — [openapi.yaml](openapi.yaml),
вона ж джерело для Swagger UI.

## Запуск з нуля

Потрібні лише Docker і Docker Compose.

```bash
git clone <адреса репозиторію> lab6
cd lab6
cp .env.sample .env      # відкрийте .env і задайте власний POSTGRES_PASSWORD
docker compose up --build
```

Після запуску:

| Адреса | Призначення |
|---|---|
| http://localhost:3000/docs | Swagger UI (побудований з openapi.yaml) |
| http://localhost:3000/health | стан сервісу й бази даних |
| http://localhost:3000/links | список посилань |

Зупинка: `Ctrl+C`, повний прибір контейнерів: `docker compose down`.
Дані зберігаються в томі `pgdata` і переживають `docker compose down` та `docker compose up`.
**Не** використовуйте `docker compose down -v` — прапорець `-v` видаляє том разом з даними.

## Приклад

```bash
# створити
curl -X POST http://localhost:3000/links -H 'Content-Type: application/json' \
     -d '{"url":"https://example.com/docs","alias":"my-docs"}'
# перейти (лічильник кліків збільшиться)
curl -i http://localhost:3000/my-docs
# переглянути
curl http://localhost:3000/links/my-docs
```

## Запуск без Docker (для розробки)

Потрібні Node.js 20+ і PostgreSQL з виконаним `db/init.sql`.

```bash
cp .env.sample .env      # вкажіть POSTGRES_HOST/PORT свого сервера БД
npm install
npm start
```

## Перевірка специфікації

```bash
npm run lint:api         # npx @redocly/cli lint openapi.yaml
```

## Структура

```
openapi.yaml        специфікація API (єдине джерело істини)
redocly.yaml        налаштування лінтера специфікації
compose.yaml        сервіси app і db, том pgdata
Dockerfile          образ застосунку
db/init.sql         створення таблиці links (виконується при першому старті БД)
src/server.js       запуск і коректне завершення
src/app.js          складання Express-застосунку й порядок маршрутів
src/config.js       читання змінних середовища
src/db.js           підключення pg-promise
src/docs.js         Swagger UI з openapi.yaml
src/routes/         links.js (CRUD), redirect.js (перехід за кодом)
src/validation.js   перевірка url і alias
src/codes.js        генерація коротких кодів
src/errors.js       ApiError, 404, єдиний обробник помилок
test.txt            curl-команди, згенеровані Swagger UI
```
