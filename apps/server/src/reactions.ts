import {
  isReactionEmoji,
  REACTION_EMOJI,
  type ReactionSummary,
} from '@quotable/shared'
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import { Hono } from 'hono'
import type { Db } from './db/client'
import { quotes, reactions, users } from './db/schema'
import { ApiError, notFound } from './http'
import { now } from './ids'
import type { AppEnv } from './identity'

/**
 * Reaction summaries for each quote, in the fixed emoji order, omitting
 * emoji nobody used. With `withUsers`, each summary lists who reacted.
 */
export function reactionsForQuotes(
  db: Db,
  quoteIds: string[],
  viewerId: string,
  { withUsers = false } = {},
) {
  const out = new Map<string, ReactionSummary[]>()
  if (quoteIds.length === 0) return out
  const rows = db
    .select({
      quoteId: reactions.quoteId,
      emoji: reactions.emoji,
      userId: users.id,
      displayName: users.displayName,
    })
    .from(reactions)
    .innerJoin(users, eq(users.id, reactions.userId))
    .where(inArray(reactions.quoteId, quoteIds))
    .orderBy(asc(reactions.createdAt))
    .all()

  const byQuote = new Map<string, Map<string, typeof rows>>()
  for (const row of rows) {
    const emojis = byQuote.get(row.quoteId) ?? new Map<string, typeof rows>()
    emojis.set(row.emoji, [...(emojis.get(row.emoji) ?? []), row])
    byQuote.set(row.quoteId, emojis)
  }
  for (const [quoteId, emojis] of byQuote) {
    out.set(
      quoteId,
      REACTION_EMOJI.filter((e) => emojis.has(e)).map((emoji) => {
        const reactors = emojis.get(emoji)!
        return {
          emoji,
          count: reactors.length,
          reacted: reactors.some((r) => r.userId === viewerId),
          ...(withUsers && {
            users: reactors.map((r) => ({
              id: r.userId,
              displayName: r.displayName,
            })),
          }),
        }
      }),
    )
  }
  return out
}

export function reactionRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  function target(id: string, emoji: string) {
    if (!isReactionEmoji(emoji)) throw new ApiError(400, 'invalid_emoji')
    const quote = db
      .select({ id: quotes.id })
      .from(quotes)
      .where(and(eq(quotes.id, id), isNull(quotes.deletedAt)))
      .get()
    if (!quote) throw notFound()
    return quote.id
  }

  function summary(quoteId: string, viewerId: string) {
    return reactionsForQuotes(db, [quoteId], viewerId).get(quoteId) ?? []
  }

  r.put('/:id/reactions/:emoji', (c) => {
    const quoteId = target(c.req.param('id'), c.req.param('emoji'))
    const viewer = c.get('viewer')
    db.insert(reactions)
      .values({
        quoteId,
        userId: viewer.user.id,
        emoji: c.req.param('emoji'),
        createdAt: now(),
      })
      .onConflictDoNothing()
      .run()
    return c.json(summary(quoteId, viewer.user.id))
  })

  r.delete('/:id/reactions/:emoji', (c) => {
    const quoteId = target(c.req.param('id'), c.req.param('emoji'))
    const viewer = c.get('viewer')
    db.delete(reactions)
      .where(
        and(
          eq(reactions.quoteId, quoteId),
          eq(reactions.userId, viewer.user.id),
          eq(reactions.emoji, c.req.param('emoji')),
        ),
      )
      .run()
    return c.json(summary(quoteId, viewer.user.id))
  })

  return r
}
