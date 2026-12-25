# Contexte de build : la racine du dépôt (workspaces Bun).
FROM oven/bun:1.3-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN bun install --frozen-lockfile
COPY backend/src backend/src
COPY frontend frontend
WORKDIR /app/frontend

FROM deps AS dev
EXPOSE 5173
CMD ["bun", "run", "dev"]

FROM deps AS build
RUN bun run build

# Caddy sert le site, relaie /api et gère le HTTPS.
FROM caddy:2-alpine AS prod
COPY frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/frontend/dist /srv
