import pgPromise from 'pg-promise';
import { config } from './config.js';

export const pgp = pgPromise();

// BIGINT (OID 20) pg повертає рядком; лічильник кліків потрібен числом
pgp.pg.types.setTypeParser(20, (value) => Number(value));

export const db = pgp({
  ...config.db,
  max: 10,
  connectionTimeoutMillis: 3000, // якщо бази немає — швидка помилка, а не зависання запиту
});
