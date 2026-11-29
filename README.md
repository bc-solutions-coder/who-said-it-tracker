# Who Said It

A private PWA for our friend group to capture memorable quotes: who said it, what they said, and the context.

Spec: [docs/spec.md](docs/spec.md). Deployment: [docs/deployment.md](docs/deployment.md).

## Stack

pnpm monorepo:

- `apps/web`: Vite + React 19, TanStack Router and Query, Tailwind, vite-plugin-pwa
- `apps/server`: Hono on Node, SQLite (better-sqlite3 + Drizzle), FTS5 search
- `packages/shared`: Zod contract shared by both

Identity comes from Pangolin SSO's forwarded headers. There is no in-app login.

## Develop

```sh
pnpm install
cp .env.example .env      # DEV_FAKE_USER stands in for Pangolin locally
pnpm dev                  # web on :3000, API on :3001
```

| Command                                        | What it does                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| `pnpm test`                                    | Unit and integration tests (server in-process, web through the real server) |
| `pnpm build && pnpm test:e2e`                  | Playwright smoke tests against the production build (PWA, offline)          |
| `pnpm typecheck` / `pnpm lint` / `pnpm format` | Checks                                                                      |
| `pnpm db:generate`                             | Generate a Drizzle migration after changing the schema                      |

Never commit real quotes or database files.
