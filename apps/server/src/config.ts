export interface FakeUser {
  user: string
  email?: string | undefined
  name?: string | undefined
}

export interface Config {
  adminRemoteUsers: string[]
  devFakeUser?: FakeUser | undefined
}

export interface ServerConfig extends Config {
  port: number
  databasePath: string
  webDistPath: string
  production: boolean
}

type Env = Record<string, string | undefined>

export function loadConfig(env: Env): ServerConfig {
  const production = env.NODE_ENV === 'production'
  const devFakeUser = env.DEV_FAKE_USER
    ? {
        user: env.DEV_FAKE_USER,
        email: env.DEV_FAKE_EMAIL,
        name: env.DEV_FAKE_NAME,
      }
    : undefined

  if (production && devFakeUser) {
    throw new Error(
      'DEV_FAKE_USER must not be set when NODE_ENV=production: it would let anyone in as that user.',
    )
  }

  return {
    production,
    devFakeUser,
    adminRemoteUsers: (env.ADMIN_REMOTE_USERS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    port: Number(env.PORT ?? 3001),
    databasePath: env.DATABASE_PATH ?? './data/who-said-it.db',
    webDistPath: env.WEB_DIST_PATH ?? '../web/dist',
  }
}
