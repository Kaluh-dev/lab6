import express from 'express';
import { db } from './db.js';
import { mountDocs } from './docs.js';
import linksRouter from './routes/links.js';
import { errorHandler } from './errors.js';
import { followLink } from './routes/redirect.js';
import { notFound } from './errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Розбір JSON-тіла: ліміт 10 КБ, бо потрібні лише url і alias
  app.use(express.json({ limit: '10kb' }));

  // Порядок маршрутів важливий: конкретні шляхи мають іти ПЕРЕД /:code,
  // інакше "health", "links" і "docs" були б сприйняті як короткі коди.
  app.get('/health', async (req, res) => {
    try {
      await db.one('SELECT 1 AS ok');
      res.json({ status: 'ok', database: 'up' });
    } catch (err) {
      console.error(`Health: база недоступна: ${err.message}`);
      res.status(503).json({ status: 'error', database: 'down' });
    }
  });

  mountDocs(app); // Swagger UI на /docs

  app.use('/links', linksRouter);

  app.get('/:code', followLink);

  app.use(notFound); // усе інше — JSON 404
  app.use(errorHandler); // останнім: ловить помилки всіх маршрутів

  return app;
}
