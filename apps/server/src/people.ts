import { and, asc, count, eq, isNull } from 'drizzle-orm'
import { Hono } from 'hono'
import { createPersonInput, personNameKey, type Person } from '@wsi/shared'
import type { Db } from './db/client'
import { people, quotes } from './db/schema'
import { ApiError } from './http'
import { newId, now } from './ids'
import type { AppEnv } from './identity'
import { parseBody } from './validate'

function selectPeople(db: Db) {
  return db
    .select({
      id: people.id,
      name: people.name,
      quoteCount: count(quotes.id),
    })
    .from(people)
    .leftJoin(
      quotes,
      and(eq(quotes.personId, people.id), isNull(quotes.deletedAt)),
    )
    .groupBy(people.id)
    .$dynamic()
}

export function listPeople(db: Db): Person[] {
  return selectPeople(db).orderBy(asc(people.nameKey)).all()
}

export function getPerson(db: Db, id: string): Person | undefined {
  return selectPeople(db).where(eq(people.id, id)).get()
}

export function peopleRoutes(db: Db) {
  const r = new Hono<AppEnv>()

  r.get('/', (c) => c.json(listPeople(db)))

  r.post('/', async (c) => {
    const { name } = await parseBody(c, createPersonInput)
    const nameKey = personNameKey(name)
    const existing = db
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(eq(people.nameKey, nameKey))
      .get()
    if (existing) {
      throw new ApiError(409, 'person_exists', { person: existing })
    }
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

  return r
}
