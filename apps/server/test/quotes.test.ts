import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

describe('adding quotes', () => {
  it('records who said it, what they said, the context, and who added it', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')

    const res = await server.request('/api/quotes', {
      method: 'POST',
      as: { user: 'alice', name: 'Alice' },
      json: {
        personId: steve.id,
        text: 'I could totally jump that',
        context: 'Right before he did not jump that',
        saidAt: '2026-07-04',
      },
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      id: expect.any(String),
      text: 'I could totally jump that',
      context: 'Right before he did not jump that',
      saidAt: '2026-07-04',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      deletedAt: null,
      tags: [],
      labels: [],
      reactions: [],
      person: { id: steve.id, name: 'Steve' },
      createdBy: { id: expect.any(String), displayName: 'Alice' },
      canEdit: true,
    })
  })

  it('treats context and date as optional', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')

    const quote = await server.createQuote({ personId: steve.id, text: 'Hi' })

    expect(quote.context).toBeNull()
    expect(quote.saidAt).toBeNull()
  })

  it('validates the quote', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')

    const cases = [
      { personId: steve.id, text: '   ' },
      { personId: steve.id, text: 'x'.repeat(2001) },
      { personId: steve.id, text: 'ok', context: 'x'.repeat(4001) },
      { personId: steve.id, text: 'ok', saidAt: 'last tuesday' },
      { text: 'no speaker' },
    ]
    for (const json of cases) {
      const res = await server.request('/api/quotes', { method: 'POST', json })
      expect(res.status, JSON.stringify(json).slice(0, 60)).toBe(400)
    }
  })

  it('rejects a quote for a person who does not exist', async () => {
    const server = createTestServer()

    const res = await server.request('/api/quotes', {
      method: 'POST',
      json: { personId: 'nobody', text: 'hello' },
    })

    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: 'unknown_person' })
  })
})

describe('the feed', () => {
  it('shows quotes newest first', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    await server.createQuote({ personId: steve.id, text: 'first' })
    await server.createQuote({ personId: steve.id, text: 'second' })

    const page = await (await server.request('/api/quotes')).json()

    expect(page.items.map((q: { text: string }) => q.text)).toEqual([
      'second',
      'first',
    ])
    expect(page.nextCursor).toBeNull()
  })

  it('pages through quotes with a cursor without repeats or gaps', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    for (let i = 1; i <= 5; i++) {
      await server.createQuote({ personId: steve.id, text: `q${i}` })
    }

    const seen: string[] = []
    let cursor: string | null = null
    do {
      const qs: string = cursor ? `&cursor=${cursor}` : ''
      const page = await (
        await server.request(`/api/quotes?limit=2${qs}`)
      ).json()
      seen.push(...page.items.map((q: { text: string }) => q.text))
      cursor = page.nextCursor
    } while (cursor)

    expect(seen).toEqual(['q5', 'q4', 'q3', 'q2', 'q1'])
  })

  it('says whether the viewer can edit each quote', async () => {
    const server = createTestServer({ adminRemoteUsers: ['admin'] })
    const steve = await server.createPerson('Steve')
    await server.createQuote(
      { personId: steve.id, text: 'mine' },
      { user: 'alice' },
    )

    const canEditAs = async (user: string) =>
      (await (await server.request('/api/quotes', { as: { user } })).json())
        .items[0].canEdit

    expect(await canEditAs('alice')).toBe(true)
    expect(await canEditAs('bob')).toBe(false)
    expect(await canEditAs('admin')).toBe(true)
  })
})

describe('a single quote', () => {
  it('can be opened by id', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    const created = await server.createQuote({
      personId: steve.id,
      text: 'hello',
    })

    const res = await server.request(`/api/quotes/${created.id}`)

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(created)
  })

  it('returns 404 for an unknown id', async () => {
    const server = createTestServer()

    const res = await server.request('/api/quotes/nope')

    expect(res.status).toBe(404)
  })
})
