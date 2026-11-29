import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createApp } from './app'
import { loadConfig } from './config'
import { openDb } from './db/client'
import { jsonLogger } from './log'

const config = loadConfig(process.env)

if (config.databasePath !== ':memory:') {
  mkdirSync(dirname(resolve(config.databasePath)), { recursive: true })
}
const db = openDb(
  config.databasePath,
  resolve(process.env.MIGRATIONS_PATH ?? 'drizzle'),
)

const app = createApp({ db, config })

if (config.production) {
  const root = resolve(config.webDistPath)
  const indexHtml = readFileSync(join(root, 'index.html'), 'utf8')
  app.use(
    '/*',
    serveStatic({
      root,
      onFound(path, c) {
        // Hashed build assets never change; everything else (index.html,
        // sw.js, manifest) must revalidate so updates reach installed apps.
        c.header(
          'Cache-Control',
          path.includes('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'no-cache',
        )
      },
    }),
  )
  // SPA fallback: client-side routes get the app shell.
  app.get('*', (c) => {
    c.header('Cache-Control', 'no-cache')
    return c.html(indexHtml)
  })
}

const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  jsonLogger({ level: 'info', msg: 'listening', port: info.port })
})

function shutdown(signal: string) {
  jsonLogger({ level: 'info', msg: 'shutting_down', signal })
  server.close(() => {
    db.$client.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
