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

// GET /links — список
router.get('/', async (req, res) => {
  const rows = await db.any(`SELECT ${COLUMNS} FROM links ORDER BY created_at DESC, code`);
  res.json(rows.map(toLink));
});

// GET /links/:code — одне посилання (лічильник кліків не чіпає)
router.get('/:code', async (req, res) => {
  const row = await db.oneOrNone(`SELECT ${COLUMNS} FROM links WHERE code = $1`, [req.params.code]);
  if (!row) throw new ApiError(404, 'NOT_FOUND', `Посилання "${req.params.code}" не існує`);
  res.json(toLink(row));
});

// PATCH /links/:code — зміна оригінального посилання
router.patch('/:code', async (req, res) => {
  const body = requireObjectBody(req.body);
  const url = validateUrl(body.url);
  const row = await db.oneOrNone(`UPDATE links SET url = $2 WHERE code = $1 RETURNING ${COLUMNS}`, [req.params.code, url]);
  if (!row) throw new ApiError(404, 'NOT_FOUND', `Посилання "${req.params.code}" не існує`);
  res.json(toLink(row));
});

// DELETE /links/:code — видалення
router.delete('/:code', async (req, res) => {
  const deleted = await db.result('DELETE FROM links WHERE code = $1', [req.params.code], (r) => r.rowCount);
  if (deleted === 0) throw new ApiError(404, 'NOT_FOUND', `Посилання "${req.params.code}" не існує`);
  res.status(204).end();
});

export default router;
