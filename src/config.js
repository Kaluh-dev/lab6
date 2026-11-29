import 'dotenv/config'; // підхоплює .env при локальному запуску; у Docker змінні вже задані compose-ом

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Не задано змінну середовища ${name} (див. .env.sample)`);
    process.exit(1);
  }
  return value;
}

const port = Number(process.env.PORT ?? 3000);

export const config = {
  port,
  // без кінцевого слеша, щоб `${baseUrl}/${code}` завжди було коректним
  baseUrl: (process.env.BASE_URL ?? `http://localhost:${port}`).replace(/\/+$/, ''),
  db: {
    host: process.env.POSTGRES_HOST ?? 'localhost',
    port: Number(process.env.POSTGRES_PORT ?? 5432),
    user: required('POSTGRES_USER'),
    password: required('POSTGRES_PASSWORD'),
    database: required('POSTGRES_DB'),
  },
};
