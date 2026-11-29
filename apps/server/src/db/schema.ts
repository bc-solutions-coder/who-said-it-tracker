import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  remoteUser: text('remote_user').notNull().unique(),
  email: text('email'),
  displayName: text('display_name').notNull(),
  createdAt: text('created_at').notNull(),
  lastSeenAt: text('last_seen_at').notNull(),
})

export type User = typeof users.$inferSelect
