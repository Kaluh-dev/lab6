import { db } from '../db.js';
import { ApiError } from '../errors.js';

// GET /:code — перехід за коротким посиланням.
// Лічильник збільшується тим самим SQL-запитом, що й читає url: UPDATE ... RETURNING
// атомарний, тому паралельні кліки не губляться (на відміну від "SELECT, потім UPDATE").
export async function followLink(req, res) {
  const row = await db.oneOrNone('UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url', [req.params.code]);
  if (!row) throw new ApiError(404, 'NOT_FOUND', `Посилання "${req.params.code}" не існує`);

  // 302, а не 301: 301 браузер кешує назавжди й наступні кліки не дійшли б до сервера
  // (лічильник зупинився б, а зміна url через PATCH не діяла б)
  res.set('Cache-Control', 'no-store');
  res.redirect(302, row.url);
}
