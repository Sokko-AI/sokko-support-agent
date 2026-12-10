# syntax=docker/dockerfile:1

FROM node:24.14.1-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run typecheck && npm run build

FROM node:24.14.1-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY --from=build --chown=node:node /app /app

RUN mkdir -p /app/.eve/.workflow-data \
    && chown -R node:node /app/.eve

USER node

EXPOSE 3000

CMD ["./node_modules/.bin/eve", "start", "--host", "0.0.0.0"]
