import {
  and,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lt,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { Hono } from 'hono'
import {
  createQuoteInput,
  normalizeTag,
  quoteListQuery,
  updateQuoteInput,
  type Quote,
  type QuotePage,
} from '@quotable/shared'
import type { Db } from './db/client'
import {
  people,
  quoteLabels,
  quoteTags,
  quotes,
  tags,
  users,
} from './db/schema'
import { ApiError, forbidden, notFound } from './http'
import { newId, now } from './ids'
import { requireAdmin, type AppEnv, type Viewer } from './identity'
import { labelsForQuotes, setQuoteLabels } from './labels'
import { reactionsForQuotes } from './reactions'
import { matchesSearch } from './search'
import { setQuoteTags, tagsForQuotes } from './tags'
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
      deletedAt: quotes.deletedAt,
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

function toQuote(
  row: QuoteSelection,
  viewer: Viewer,
  tagNames: string[] = [],
  labelList: Quote['labels'] = [],
  reactionList: Quote['reactions'] = [],
): Quote {
  return {
    id: row.id,
    text: row.text,
    context: row.context,
    saidAt: row.saidAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    person: { id: row.personId, name: row.personName },
    createdBy: { id: row.creatorId, displayName: row.creatorName },
    tags: tagNames,
    labels: labelList,
    reactions: reactionList,
    // Deleted quotes are read-only until an admin restores them.
    canEdit: !row.deletedAt && canEditQuote(viewer, row.creatorId),
  }
}

/** Convert rows to API quotes, batch-loading their tags, labels and reactions. */
export function toQuotes(
  db: Db,
  rows: QuoteSelection[],
  viewer: Viewer,
  { withReactors = false } = {},
) {
  const ids = rows.map((r) => r.id)
  const tagMap = tagsForQuotes(db, ids)
  const labelMap = labelsForQuotes(db, ids)
  const reactionMap = reactionsForQuotes(db, ids, viewer.user.id, {
    withUsers: withReactors,
  })
  return rows.map((row) =>
    toQuote(
      row,
      viewer,
      tagMap.get(row.id),
      labelMap.get(row.id),
      reactionMap.get(row.id),
    ),
  )
}

/** A quote the viewer may see: deleted quotes are visible to admins only. */
export function findQuote(
  db: Db,
  viewer: Viewer,
  id: string,
  opts: { withReactors?: boolean } = {},
) {
  const row = selectQuotes(db)
    .where(
      and(
        eq(quotes.id, id),
        viewer.isAdmin ? undefined : isNull(quotes.deletedAt),
      ),
    )
    .get()
  return row ? toQuotes(db, [row], viewer, opts)[0] : undefined
}

/** The live (not deleted) quote row, or 404. */
function liveQuoteRow(db: Db, id: string) {
  const row = db
    .select({ id: quotes.id, createdBy: quotes.createdBy })
    .from(quotes)
    .where(and(eq(quotes.id, id), isNull(quotes.deletedAt)))
    .get()
  if (!row) throw notFound()
  return row
}

function requireEditable(db: Db, viewer: Viewer, id: string) {
  const row = liveQuoteRow(db, id)
  if (!canEditQuote(viewer, row.createdBy)) throw forbidden()
  return row
}

function assertPersonExists(db: Db, personId: string) {
  const person = db
    .select({ id: people.id })
    .from(people)
    .where(eq(people.id, personId))
    .get()
  if (!person) throw new ApiError(400, 'unknown_person')
}

function hasTag(db: Db, name: string) {
  return exists(
    db
      .select({ one: quoteTags.quoteId })
      .from(quoteTags)
      .innerJoin(tags, eq(tags.id, quoteTags.tagId))
      .where(and(eq(quoteTags.quoteId, quotes.id), eq(tags.name, name))),
  )
}

/** The quote has at least one of `colors`. */
function hasAnyLabel(db: Db, colors: string[]) {
  return exists(
    db
      .select({ one: quoteLabels.quoteId })
      .from(quoteLabels)
      .where(
        and(
          eq(quoteLabels.quoteId, quotes.id),
          inArray(quoteLabels.color, colors),
        ),
      ),
  )
}

export function quoteRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => {
    const { cursor, limit, tag, labels, q, personId } = parseQuery(
      c,
      quoteListQuery,
    )
    const tagName = tag === undefined ? undefined : (normalizeTag(tag) ?? '')
    const rows = selectQuotes(db)
      .where(
        and(
          isNull(quotes.deletedAt),
          cursor ? lt(quotes.id, cursor) : undefined,
          tagName === undefined ? undefined : hasTag(db, tagName),
          labels?.length ? hasAnyLabel(db, labels) : undefined,
          personId ? eq(quotes.personId, personId) : undefined,
          q ? matchesSearch(q) : undefined,
        ),
      )
      // ids are time-sortable, so id order is creation order
      .orderBy(desc(quotes.id))
      .limit(limit + 1)
      .all()
    const viewer = c.get('viewer')
    const page = rows.slice(0, limit)
    return c.json<QuotePage>({
      items: toQuotes(db, page, viewer),
      nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null,
    })
  })

  r.get('/deleted', (c) => {
    const viewer = c.get('viewer')
    requireAdmin(viewer)
    const rows = selectQuotes(db)
      .where(isNotNull(quotes.deletedAt))
      .orderBy(desc(quotes.deletedAt))
      .all()
    return c.json<QuotePage>({
      items: toQuotes(db, rows, viewer),
      nextCursor: null,
    })
  })

  r.get('/:id', (c) => {
    const quote = findQuote(db, c.get('viewer'), c.req.param('id'), {
      withReactors: true,
    })
    if (!quote) throw notFound()
    return c.json(quote)
  })

  r.post('/', async (c) => {
    const input = await parseBody(c, createQuoteInput)
    assertPersonExists(db, input.personId)

    const viewer = c.get('viewer')
    const id = newId()
    const timestamp = now()
    db.transaction((tx) => {
      tx.insert(quotes)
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
      setQuoteTags(tx, id, input.tags)
      setQuoteLabels(tx, id, input.labels)
    })
    return c.json(findQuote(db, viewer, id), 201)
  })

  r.patch('/:id', async (c) => {
    const viewer = c.get('viewer')
    const { id } = requireEditable(db, viewer, c.req.param('id'))
    const input = await parseBody(c, updateQuoteInput)
    if (input.personId !== undefined) assertPersonExists(db, input.personId)

    db.transaction((tx) => {
      tx.update(quotes)
        .set({
          personId: input.personId,
          text: input.text,
          context: input.context,
          saidAt: input.saidAt,
          updatedAt: now(),
        })
        .where(eq(quotes.id, id))
        .run()
      if (input.tags !== undefined) setQuoteTags(tx, id, input.tags)
      if (input.labels !== undefined) setQuoteLabels(tx, id, input.labels)
    })
    return c.json(findQuote(db, viewer, id))
  })

  r.delete('/:id', (c) => {
    const { id } = requireEditable(db, c.get('viewer'), c.req.param('id'))
    db.update(quotes).set({ deletedAt: now() }).where(eq(quotes.id, id)).run()
    return c.body(null, 204)
  })

  r.post('/:id/restore', (c) => {
    const viewer = c.get('viewer')
    requireAdmin(viewer)
    const id = c.req.param('id')
    const result = db
      .update(quotes)
      .set({ deletedAt: null })
      .where(and(eq(quotes.id, id), isNotNull(quotes.deletedAt)))
      .run()
    if (result.changes === 0) throw notFound()
    return c.json(findQuote(db, viewer, id))
  })

  return r
}
