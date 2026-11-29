import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { join } from 'node:path'
import * as schema from './schema'

export type Db = ReturnType<typeof openDb>

const defaultMigrationsFolder = join(import.meta.dirname, '../../drizzle')

export function openDb(
  path: string,
  migrationsFolder: string = defaultMigrationsFolder,
) {
  const sqlite = new Database(path)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')
  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder })
  return db
}
