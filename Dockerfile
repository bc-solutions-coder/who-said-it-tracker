# syntax=docker/dockerfile:1

# ---- build: install, test-free production build of web + server ----
FROM node:24-bookworm-slim AS build
# Toolchain in case better-sqlite3 has no prebuilt binary for this platform.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /repo

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .node-version ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
  HUSKY=0 pnpm install --frozen-lockfile

COPY . .
RUN pnpm build
# A self-contained copy of the server with only its production dependencies.
RUN pnpm --filter @quotable/server deploy --prod /out

# ---- runtime ----
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3001 \
    DATABASE_PATH=/data/quotable.db \
    WEB_DIST_PATH=/app/web \
    MIGRATIONS_PATH=/app/drizzle
WORKDIR /app

COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
COPY --from=build /out/drizzle ./drizzle
COPY --from=build /repo/apps/web/dist ./web

RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

# Migrations run on start (see openDb); SIGTERM closes the database cleanly.
CMD ["node", "dist/index.js"]
