import express from 'express';
import { db } from './db.js';
import { mountDocs } from './docs.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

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

  return app;
}
