import { Hono } from 'hono'
import { asc } from 'drizzle-orm'
import type { Me, UserRef } from '@quotable/shared'
import type { Config } from './config'
import type { Db } from './db/client'
import { users } from './db/schema'
import { errorBody, handleError } from './http'
import { identity, requireAdmin, type AppEnv } from './identity'
import { labelRoutes } from './labels'
import { jsonLogger, requestLog, type LogEnv, type Logger } from './log'
import { peopleRoutes } from './people'
import { quoteRoutes } from './quotes'
import { reactionRoutes } from './reactions'
import { tagRoutes } from './tags'

export interface AppDeps {
  db: Db
  config: Config
  log?: Logger
}

export function createApp({ db, config, log = jsonLogger }: AppDeps) {
  const api = new Hono<AppEnv>()
  api.use('*', identity(db, config))

  api.get('/me', (c) => {
    const { user, isAdmin } = c.get('viewer')
    return c.json<Me>({
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      isAdmin,
    })
  })

  api.get('/users', (c) => {
    requireAdmin(c.get('viewer'))
    return c.json<UserRef[]>(
      db
        .select({ id: users.id, displayName: users.displayName })
        .from(users)
        .orderBy(asc(users.displayName))
        .all(),
    )
  })

  api.route('/people', peopleRoutes(db))
  api.route('/quotes', quoteRoutes(db))
  api.route('/quotes', reactionRoutes(db))
  api.route('/tags', tagRoutes(db))
  api.route('/labels', labelRoutes(db))

  const app = new Hono<LogEnv>()
  app.use('*', requestLog(log))
  app.onError((err, c) => handleError(err, c, log))
  app.get('/health', (c) => c.json({ ok: true }))
  // The installed app's "sign in again" target. Pangolin handles the actual
  // sign-in before the request reaches us; we just bounce back. The service
  // worker never serves this path, so the request always hits the network.
  app.get('/signin', (c) => {
    c.header('Cache-Control', 'no-store')
    return c.redirect(safeLocalPath(c.req.query('next')), 302)
  })
  app.route('/api', api)
  app.all('/api/*', (c) => c.json(errorBody('not_found'), 404))
  return app
}

/** `next` if it is a same-origin path, otherwise the home page. */
function safeLocalPath(next: string | undefined) {
  if (!next || !next.startsWith('/') || /^\/[/\\]/.test(next)) return '/'
  return next
}

export type App = ReturnType<typeof createApp>
