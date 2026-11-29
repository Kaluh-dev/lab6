import { Router } from 'express';
import { db } from '../db.js';
import { config } from '../config.js';
import { ApiError } from '../errors.js';
import { generateCode } from '../codes.js';
import { validateAlias, validateUrl, requireObjectBody } from '../validation.js';

const router = Router();

const UNIQUE_VIOLATION = '23505'; // код помилки PostgreSQL: порушено унікальність
const MAX_CODE_ATTEMPTS = 5;

// Рядок таблиці → обʼєкт відповіді API (shortUrl обчислюється, у БД його немає)
function toLink(row) {
  return {
    code: row.code,
    shortUrl: `${config.baseUrl}/${row.code}`,
    url: row.url,
    clicks: row.clicks,
    createdAt: row.createdAt,
  };
}

const COLUMNS = 'code, url, clicks, created_at AS "createdAt"';

// POST /links — створення
router.post('/', async (req, res) => {
  const body = requireObjectBody(req.body);
  const url = validateUrl(body.url);
  const alias = validateAlias(body.alias);

  let row;
  if (alias !== undefined) {
    // власний alias: колізія — помилка клієнта, а не привід підбирати інший
    try {
      row = await db.one(`INSERT INTO links (code, url) VALUES ($1, $2) RETURNING ${COLUMNS}`, [alias, url]);
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        throw new ApiError(409, 'ALIAS_TAKEN', `Alias "${alias}" уже зайнятий`);
      }
      throw err;
    }
  } else {
    // згенерований код: унікальність гарантує PRIMARY KEY, при колізії пробуємо новий код
    for (let attempt = 1; ; attempt++) {
      try {
        row = await db.one(`INSERT INTO links (code, url) VALUES ($1, $2) RETURNING ${COLUMNS}`, [generateCode(), url]);
        break;
      } catch (err) {
        if (err.code !== UNIQUE_VIOLATION || attempt >= MAX_CODE_ATTEMPTS) throw err;
      }
    }
  }

  res.status(201).location(`/links/${row.code}`).json(toLink(row));
});

export default router;
