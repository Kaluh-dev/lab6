import fs from 'node:fs';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';

// Swagger UI будується з того самого openapi.yaml, що лежить у корені репозиторію:
// окремої копії специфікації в коді немає.
const specPath = new URL('../openapi.yaml', import.meta.url);

export function mountDocs(app) {
  const spec = parse(fs.readFileSync(specPath, 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
}
