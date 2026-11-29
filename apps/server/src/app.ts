import { Hono } from 'hono'
import type { Me } from '@wsi/shared'
import type { Config } from './config'
import type { Db } from './db/client'
import { errorBody, handleError } from './http'
import { identity, type AppEnv } from './identity'
import { peopleRoutes } from './people'
import { quoteRoutes } from './quotes'
import { reactionRoutes } from './reactions'
import { tagRoutes } from './tags'

export interface AppDeps {
  db: Db
  config: Config
}

export function createApp({ db, config }: AppDeps) {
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

  api.route('/people', peopleRoutes(db))
  api.route('/quotes', quoteRoutes(db))
  api.route('/quotes', reactionRoutes(db))
  api.route('/tags', tagRoutes(db))

  const app = new Hono()
  app.onError(handleError)
  app.get('/health', (c) => c.json({ ok: true }))
  app.route('/api', api)
  app.all('/api/*', (c) => c.json(errorBody('not_found'), 404))
  return app
}

export type App = ReturnType<typeof createApp>
