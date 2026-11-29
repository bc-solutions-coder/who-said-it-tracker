import { and, asc, count, eq, isNull, ne } from 'drizzle-orm'
import { Hono } from 'hono'
import {
  createPersonInput,
  mergePersonInput,
  personNameKey,
  updatePersonInput,
  type Person,
} from '@wsi/shared'
import type { Db } from './db/client'
import { people, quotes, users } from './db/schema'
import { ApiError, forbidden, notFound } from './http'
import { newId, now } from './ids'
import type { AppEnv, Viewer } from './identity'
import { parseBody } from './validate'

function selectPeople(db: Db) {
  return db
    .select({
      id: people.id,
      name: people.name,
      quoteCount: count(quotes.id),
      userId: users.id,
      userDisplayName: users.displayName,
    })
    .from(people)
    .leftJoin(
      quotes,
      and(eq(quotes.personId, people.id), isNull(quotes.deletedAt)),
    )
    .leftJoin(users, eq(users.id, people.userId))
    .groupBy(people.id)
    .$dynamic()
}

type PersonSelection = Awaited<
  ReturnType<ReturnType<typeof selectPeople>['all']>
>[number]

function toPerson(row: PersonSelection): Person {
  return {
    id: row.id,
    name: row.name,
    quoteCount: row.quoteCount,
    user:
      row.userId && row.userDisplayName
        ? { id: row.userId, displayName: row.userDisplayName }
        : null,
  }
}

export function listPeople(db: Db): Person[] {
  return selectPeople(db).orderBy(asc(people.nameKey)).all().map(toPerson)
}

export function getPerson(db: Db, id: string): Person | undefined {
  const row = selectPeople(db).where(eq(people.id, id)).get()
  return row && toPerson(row)
}

function requirePerson(db: Db, id: string) {
  const row = db.select().from(people).where(eq(people.id, id)).get()
  if (!row) throw notFound()
  return row
}

function requireAdmin(viewer: Viewer) {
  if (!viewer.isAdmin) throw forbidden()
}

/** 409 if another person (not `exceptId`) already has this normalised name. */
function assertNameFree(db: Db, nameKey: string, exceptId?: string) {
  const existing = db
    .select({ id: people.id, name: people.name })
    .from(people)
    .where(
      and(
        eq(people.nameKey, nameKey),
        exceptId ? ne(people.id, exceptId) : undefined,
      ),
    )
    .get()
  if (existing) throw new ApiError(409, 'person_exists', { person: existing })
}

export function peopleRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => c.json(listPeople(db)))

  r.get('/:id', (c) => {
    const person = getPerson(db, c.req.param('id'))
    if (!person) throw notFound()
    return c.json(person)
  })

  r.post('/', async (c) => {
    const { name } = await parseBody(c, createPersonInput)
    const nameKey = personNameKey(name)
    assertNameFree(db, nameKey)
    const id = newId()
    db.insert(people)
      .values({
        id,
        name,
        nameKey,
        createdBy: c.get('viewer').user.id,
        createdAt: now(),
      })
      .run()
    return c.json(getPerson(db, id), 201)
  })

  r.patch('/:id', async (c) => {
    requireAdmin(c.get('viewer'))
    const person = requirePerson(db, c.req.param('id'))
    const input = await parseBody(c, updatePersonInput)

    const nameKey =
      input.name === undefined ? undefined : personNameKey(input.name)
    if (nameKey !== undefined) assertNameFree(db, nameKey, person.id)
    if (input.userId) {
      const user = db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.userId))
        .get()
      if (!user) throw new ApiError(400, 'unknown_user')
    }

    db.update(people)
      .set({ name: input.name, nameKey, userId: input.userId })
      .where(eq(people.id, person.id))
      .run()
    return c.json(getPerson(db, person.id))
  })

  r.post('/:id/merge', async (c) => {
    requireAdmin(c.get('viewer'))
    const source = requirePerson(db, c.req.param('id'))
    const { intoId } = await parseBody(c, mergePersonInput)
    if (intoId === source.id) throw new ApiError(400, 'merge_into_self')
    const target = requirePerson(db, intoId)

    db.transaction((tx) => {
      tx.update(quotes)
        .set({ personId: target.id })
        .where(eq(quotes.personId, source.id))
        .run()
      if (!target.userId && source.userId) {
        tx.update(people)
          .set({ userId: source.userId })
          .where(eq(people.id, target.id))
          .run()
      }
      tx.delete(people).where(eq(people.id, source.id)).run()
    })
    return c.json(getPerson(db, target.id))
  })

  return r
}
