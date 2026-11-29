import { config } from './config.js';
import { ApiError } from './errors.js';

const ALIAS_RE = /^[A-Za-z0-9_-]{3,32}$/;
// Ці слова — шляхи самого сервісу; як alias вони перекрили б відповідні маршрути
const RESERVED_ALIASES = new Set(['links', 'health', 'docs']);
const MAX_URL_LENGTH = 2048;

const ownOrigin = new URL(config.baseUrl).origin;

// Повертає нормалізоване посилання (URL.href) або кидає ApiError 400.
export function validateUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, 'INVALID_URL', 'Поле url обовʼязкове й має бути непорожнім рядком');
  }
  const raw = value.trim();
  if (raw.length > MAX_URL_LENGTH) {
    throw new ApiError(400, 'INVALID_URL', `Посилання задовге (максимум ${MAX_URL_LENGTH} символів)`);
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ApiError(400, 'INVALID_URL', 'Посилання має бути абсолютним, наприклад https://example.com/page');
  }
  // білий список схем: javascript:, data:, file: тощо відсікаються
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError(400, 'INVALID_URL', 'Дозволені лише схеми http і https');
  }
  if (parsed.username || parsed.password) {
    throw new ApiError(400, 'INVALID_URL', 'Посилання з логіном і паролем не приймаються');
  }
  // посилання на сам сервіс дало б нескінченне перенаправлення
  if (parsed.origin === ownOrigin) {
    throw new ApiError(400, 'INVALID_URL', 'Не можна скорочувати посилання на сам сервіс');
  }
  return parsed.href;
}

// Повертає alias або undefined, якщо його не передано.
export function validateAlias(value) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !ALIAS_RE.test(value)) {
    throw new ApiError(400, 'INVALID_ALIAS', 'Alias — від 3 до 32 символів: латинські літери, цифри, "-" і "_"');
  }
  if (RESERVED_ALIASES.has(value.toLowerCase())) {
    throw new ApiError(400, 'INVALID_ALIAS', `Alias "${value}" зарезервований сервісом`);
  }
  return value;
}

// Тіло запиту має бути JSON-обʼєктом (req.body буде undefined, якщо Content-Type не JSON)
export function requireObjectBody(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'INVALID_BODY', 'Очікується JSON-обʼєкт із Content-Type: application/json');
  }
  return body;
}
