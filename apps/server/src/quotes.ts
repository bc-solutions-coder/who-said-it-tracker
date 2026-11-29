import { and, desc, eq, isNull, lt } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { Hono } from 'hono'
import {
  createQuoteInput,
  quoteListQuery,
  type Quote,
  type QuotePage,
} from '@wsi/shared'
import type { Db } from './db/client'
import { people, quotes, users } from './db/schema'
import { ApiError, notFound } from './http'
import { newId, now } from './ids'
import type { AppEnv, Viewer } from './identity'
import { parseBody, parseQuery } from './validate'

const creator = alias(users, 'creator')

export function canEditQuote(viewer: Viewer, createdBy: string) {
  return viewer.isAdmin || viewer.user.id === createdBy
}

function selectQuotes(db: Db) {
  return db
    .select({
      id: quotes.id,
      text: quotes.text,
      context: quotes.context,
      saidAt: quotes.saidAt,
      createdAt: quotes.createdAt,
      updatedAt: quotes.updatedAt,
      personId: people.id,
      personName: people.name,
      creatorId: creator.id,
      creatorName: creator.displayName,
    })
    .from(quotes)
    .innerJoin(people, eq(people.id, quotes.personId))
    .innerJoin(creator, eq(creator.id, quotes.createdBy))
}

type QuoteSelection = Awaited<
  ReturnType<ReturnType<typeof selectQuotes>['all']>
>[number]

function toQuote(row: QuoteSelection, viewer: Viewer): Quote {
  return {
    id: row.id,
    text: row.text,
    context: row.context,
    saidAt: row.saidAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    person: { id: row.personId, name: row.personName },
    createdBy: { id: row.creatorId, displayName: row.creatorName },
    canEdit: canEditQuote(viewer, row.creatorId),
  }
}

export function findQuote(db: Db, viewer: Viewer, id: string) {
  const row = selectQuotes(db)
    .where(and(eq(quotes.id, id), isNull(quotes.deletedAt)))
    .get()
  return row ? toQuote(row, viewer) : undefined
}

export function quoteRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => {
    const { cursor, limit } = parseQuery(c, quoteListQuery)
    const rows = selectQuotes(db)
      .where(
        and(
          isNull(quotes.deletedAt),
          cursor ? lt(quotes.id, cursor) : undefined,
        ),
      )
      // ids are time-sortable, so id order is creation order
      .orderBy(desc(quotes.id))
      .limit(limit + 1)
      .all()
    const viewer = c.get('viewer')
    const page = rows.slice(0, limit)
    return c.json<QuotePage>({
      items: page.map((row) => toQuote(row, viewer)),
      nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null,
    })
  })

  r.get('/:id', (c) => {
    const quote = findQuote(db, c.get('viewer'), c.req.param('id'))
    if (!quote) throw notFound()
    return c.json(quote)
  })

  r.post('/', async (c) => {
    const input = await parseBody(c, createQuoteInput)
    const person = db
      .select({ id: people.id })
      .from(people)
      .where(eq(people.id, input.personId))
      .get()
    if (!person) throw new ApiError(400, 'unknown_person')

    const viewer = c.get('viewer')
    const id = newId()
    const timestamp = now()
    db.insert(quotes)
      .values({
        id,
        personId: input.personId,
        text: input.text,
        context: input.context,
        saidAt: input.saidAt,
        createdBy: viewer.user.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .run()
    return c.json(findQuote(db, viewer, id), 201)
  })

  return r
}
