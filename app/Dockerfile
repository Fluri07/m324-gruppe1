FROM node:lts-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:lts-slim

LABEL service="myapp"

WORKDIR /app

COPY --from=builder /app/package.json /app/vite.config.ts ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/validation.ts ./src/validation.ts
COPY --from=builder /app/dist ./dist

EXPOSE 80/tcp

CMD [ "./node_modules/.bin/vite", "preview", "--host", "0.0.0.0", "--port", "80", "--strictPort" ]
