// Помилка, яку можна одразу показати клієнтові у форматі { code, message }
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN']);

function isDbUnavailable(err) {
  return (
    DB_UNAVAILABLE_CODES.has(err.code) ||
    /timeout exceeded when trying to connect|Connection terminated|the database system is (starting up|shutting down)/i.test(err.message ?? '') ||
    err.code === '57P03' // cannot_connect_now
  );
}

// Запит на шлях, якого немає (раніше за нього спрацювали б усі відомі маршрути)
export function notFound(req, res) {
  res.status(404).json({ code: 'NOT_FOUND', message: `Шляху ${req.method} ${req.path} не існує` });
}

// Єдине місце, де помилки перетворюються на відповіді. У Express 5 помилки
// async-обробників потрапляють сюди автоматично, без try/catch і next(err).
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.status).json({ code: err.code, message: err.message });
  }
  // помилки express.json(): невалідний JSON та завелике тіло
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'INVALID_JSON', message: 'Тіло запиту не є коректним JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ code: 'PAYLOAD_TOO_LARGE', message: 'Тіло запиту перевищує 10 КБ' });
  }
  if (isDbUnavailable(err)) {
    console.error(`База даних недоступна: ${err.message}`);
    return res.status(503).json({ code: 'DB_UNAVAILABLE', message: 'База даних тимчасово недоступна' });
  }

  console.error(err); // деталі — лише в лог
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Внутрішня помилка сервера' });
}
