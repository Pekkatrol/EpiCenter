# Contexte de build : la racine du dépôt (workspaces Bun).
FROM oven/bun:1.3-alpine AS base
WORKDIR /app
COPY package.json bun.lock ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM base AS dev
RUN bun install --frozen-lockfile --filter @epicenter/backend
COPY backend backend
WORKDIR /app/backend
RUN bun run db:generate
CMD ["bun", "--hot", "src/server.ts"]

FROM base AS prod
ENV NODE_ENV=production
RUN bun install --frozen-lockfile --production --filter @epicenter/backend
COPY backend backend
WORKDIR /app/backend
RUN bun run db:generate && mkdir -p /data/uploads && chown -R bun:bun /data
USER bun
EXPOSE 3000
CMD ["sh", "-c", "bun run db:deploy && exec bun src/server.ts"]
