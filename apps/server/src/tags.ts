import { and, asc, count, eq, inArray, isNull, like } from 'drizzle-orm'
import { Hono } from 'hono'
import { normalizeTag, tagListQuery, type Tag } from '@quotable/shared'
import type { Db } from './db/client'
import { quoteTags, quotes, tags } from './db/schema'
import { newId } from './ids'
import type { AppEnv } from './identity'
import { parseQuery } from './validate'

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/** Replace a quote's tags with `names` (already normalised), creating tags on demand. */
export function setQuoteTags(tx: Db | Tx, quoteId: string, names: string[]) {
  tx.delete(quoteTags).where(eq(quoteTags.quoteId, quoteId)).run()
  if (names.length === 0) return
  tx.insert(tags)
    .values(names.map((name) => ({ id: newId(), name })))
    .onConflictDoNothing({ target: tags.name })
    .run()
  const rows = tx
    .select({ id: tags.id })
    .from(tags)
    .where(inArray(tags.name, names))
    .all()
  tx.insert(quoteTags)
    .values(rows.map((t) => ({ quoteId, tagId: t.id })))
    .run()
}

/** Tag names for each quote id, sorted alphabetically. */
export function tagsForQuotes(db: Db, quoteIds: string[]) {
  const out = new Map<string, string[]>()
  if (quoteIds.length === 0) return out
  const rows = db
    .select({ quoteId: quoteTags.quoteId, name: tags.name })
    .from(quoteTags)
    .innerJoin(tags, eq(tags.id, quoteTags.tagId))
    .where(inArray(quoteTags.quoteId, quoteIds))
    .orderBy(asc(tags.name))
    .all()
  for (const row of rows) {
    const list = out.get(row.quoteId) ?? []
    list.push(row.name)
    out.set(row.quoteId, list)
  }
  return out
}

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

export function tagRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => {
    const { prefix } = parseQuery(c, tagListQuery)
    // Same normalisation as stored tags, so "Road T" finds "road-trip".
    const normalised = prefix ? normalizeTag(prefix) : null
    const quoteCount = count(quotes.id)
    const rows = db
      .select({ name: tags.name, quoteCount })
      .from(tags)
      .innerJoin(quoteTags, eq(quoteTags.tagId, tags.id))
      .innerJoin(
        quotes,
        and(eq(quotes.id, quoteTags.quoteId), isNull(quotes.deletedAt)),
      )
      .where(
        normalised ? like(tags.name, `${escapeLike(normalised)}%`) : undefined,
      )
      .groupBy(tags.id)
      .orderBy(asc(tags.name))
      .all()
    return c.json<Tag[]>(rows)
  })

  return r
}
