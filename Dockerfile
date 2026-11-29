FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Спочатку лише маніфести: шар із залежностями кешується, поки вони не змінились
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY openapi.yaml ./openapi.yaml

# Не запускаємо процес від root
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
