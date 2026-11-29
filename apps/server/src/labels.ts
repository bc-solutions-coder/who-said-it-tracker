import { and, count, eq, inArray, isNull } from 'drizzle-orm'
import { Hono } from 'hono'
import {
  DEFAULT_LABEL_NAMES,
  LABEL_COLORS,
  labelColorSchema,
  sortLabelColors,
  updateLabelInput,
  type Label,
  type LabelColor,
  type LabelRef,
} from '@quotable/shared'
import type { Db } from './db/client'
import { labels, quoteLabels, quotes } from './db/schema'
import { notFound } from './http'
import { requireAdmin, type AppEnv } from './identity'
import { parseBody } from './validate'

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/** Current name of every colour: the custom name if renamed, else the default. */
export function labelNames(db: Db | Tx): Record<LabelColor, string> {
  const names = { ...DEFAULT_LABEL_NAMES }
  for (const row of db.select().from(labels).all()) {
    const color = labelColorSchema.safeParse(row.color)
    if (color.success) names[color.data] = row.name
  }
  return names
}

/** Replace a quote's labels with `colors` (already validated). */
export function setQuoteLabels(
  tx: Db | Tx,
  quoteId: string,
  colors: LabelColor[],
) {
  tx.delete(quoteLabels).where(eq(quoteLabels.quoteId, quoteId)).run()
  if (colors.length === 0) return
  tx.insert(quoteLabels)
    .values(colors.map((color) => ({ quoteId, color })))
    .run()
}

/** Labels for each quote id, in palette order. */
export function labelsForQuotes(db: Db, quoteIds: string[]) {
  const out = new Map<string, LabelRef[]>()
  if (quoteIds.length === 0) return out
  const rows = db
    .select()
    .from(quoteLabels)
    .where(inArray(quoteLabels.quoteId, quoteIds))
    .all()
  const colorsByQuote = new Map<string, LabelColor[]>()
  for (const row of rows) {
    const color = labelColorSchema.safeParse(row.color)
    if (!color.success) continue
    const list = colorsByQuote.get(row.quoteId) ?? []
    list.push(color.data)
    colorsByQuote.set(row.quoteId, list)
  }
  const names = labelNames(db)
  for (const [quoteId, colors] of colorsByQuote) {
    out.set(
      quoteId,
      sortLabelColors(colors).map((color) => ({ color, name: names[color] })),
    )
  }
  return out
}

function listLabels(db: Db): Label[] {
  const names = labelNames(db)
  const counts = new Map(
    db
      .select({ color: quoteLabels.color, quoteCount: count(quotes.id) })
      .from(quoteLabels)
      .innerJoin(
        quotes,
        and(eq(quotes.id, quoteLabels.quoteId), isNull(quotes.deletedAt)),
      )
      .groupBy(quoteLabels.color)
      .all()
      .map((r) => [r.color, r.quoteCount]),
  )
  return LABEL_COLORS.map((color) => ({
    color,
    name: names[color],
    quoteCount: counts.get(color) ?? 0,
  }))
}

export function labelRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => c.json<Label[]>(listLabels(db)))

  r.patch('/:color', async (c) => {
    requireAdmin(c.get('viewer'))
    const color = labelColorSchema.safeParse(c.req.param('color'))
    if (!color.success) throw notFound()
    const { name } = await parseBody(c, updateLabelInput)
    db.insert(labels)
      .values({ color: color.data, name })
      .onConflictDoUpdate({ target: labels.color, set: { name } })
      .run()
    const label = listLabels(db).find((l) => l.color === color.data)
    return c.json<Label | undefined>(label)
  })

  return r
}
