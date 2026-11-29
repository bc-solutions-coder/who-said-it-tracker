import { createMiddleware } from 'hono/factory'
import type { Config } from './config'
import type { Db } from './db/client'
import { users, type User } from './db/schema'
import { forbidden, unauthenticated } from './http'
import { newId, now } from './ids'

export interface Viewer {
  user: User
  isAdmin: boolean
}

export type AppEnv = { Variables: { viewer: Viewer } }

/**
 * Reads the identity Pangolin forwards after SSO and upserts the user.
 * Trust comes from network isolation: the app is only reachable via Pangolin.
 */
export function identity(db: Db, config: Config) {
  return createMiddleware<AppEnv>(async (c, next) => {
    let remoteUser = c.req.header('Remote-User')?.trim()
    let email = c.req.header('Remote-Email')?.trim() || undefined
    let name = c.req.header('Remote-Name')?.trim() || undefined

    if (!remoteUser && config.devFakeUser) {
      remoteUser = config.devFakeUser.user
      email = config.devFakeUser.email
      name = config.devFakeUser.name
    }
    if (!remoteUser) throw unauthenticated()

    const timestamp = now()
    const user = db
      .insert(users)
      .values({
        id: newId(),
        remoteUser,
        email: email ?? null,
        displayName: name ?? remoteUser,
        createdAt: timestamp,
        lastSeenAt: timestamp,
      })
      .onConflictDoUpdate({
        target: users.remoteUser,
        set: {
          email: email ?? null,
          displayName: name ?? remoteUser,
          lastSeenAt: timestamp,
        },
      })
      .returning()
      .get()

    c.set('viewer', {
      user,
      // Case-insensitive: Remote-User is usually an email address.
      isAdmin: config.adminRemoteUsers.some(
        (admin) => admin.toLowerCase() === remoteUser.toLowerCase(),
      ),
    })
    await next()
  })
}

/** 403 unless the viewer is an admin (listed in ADMIN_REMOTE_USERS). */
export function requireAdmin(viewer: Viewer) {
  if (!viewer.isAdmin) throw forbidden()
}
