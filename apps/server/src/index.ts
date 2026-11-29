import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createApp } from './app'
import { loadConfig } from './config'
import { openDb } from './db/client'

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
  app.use('/*', serveStatic({ root }))
  // SPA fallback: client-side routes get the app shell.
  app.get('*', (c) => c.html(indexHtml))
}

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(
    JSON.stringify({ level: 'info', msg: 'listening', port: info.port }),
  )
})
