import { createApp } from './app.js';
import { config } from './config.js';
import { pgp } from './db.js';

const app = createApp();

// Підключення до БД ліниве: сервер стартує й без бази, а /health чесно повідомляє 503.
const server = app.listen(config.port, () => {
  console.log(`Сервіс запущено: ${config.baseUrl} (порт ${config.port})`);
});

server.on('error', (err) => {
  console.error(`Не вдалося запустити сервер: ${err.message}`);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`${signal}: завершення роботи`);
  server.close(() => {
    pgp.end();
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
