import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

describe('people', () => {
  it('lets a member add a person who has no account', async () => {
    const server = createTestServer()

    const res = await server.request('/api/people', {
      method: 'POST',
      json: { name: '  Big   Steve ' },
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      id: expect.any(String),
      name: 'Big Steve',
      quoteCount: 0,
      user: null,
    })
  })

  it('refuses a duplicate that differs only by case or spacing, returning the existing person', async () => {
    const server = createTestServer()
    const steve = await (
      await server.request('/api/people', {
        method: 'POST',
        json: { name: 'Big Steve' },
      })
    ).json()

    const res = await server.request('/api/people', {
      method: 'POST',
      json: { name: 'big  STEVE' },
    })

    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({
      error: 'person_exists',
      details: { person: { id: steve.id, name: 'Big Steve' } },
    })
  })

  it('rejects a blank name', async () => {
    const server = createTestServer()

    const res = await server.request('/api/people', {
      method: 'POST',
      json: { name: '   ' },
    })

    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: 'invalid_request' })
  })

  it('lists people alphabetically with how many times each has been quoted', async () => {
    const server = createTestServer()
    const zed = await server.createPerson('Zed')
    await server.createPerson('amy')
    await server.createQuote({ personId: zed.id, text: 'one' })
    await server.createQuote({ personId: zed.id, text: 'two' })

    const people = await (await server.request('/api/people')).json()

    expect(people).toEqual([
      { id: expect.any(String), name: 'amy', quoteCount: 0, user: null },
      { id: zed.id, name: 'Zed', quoteCount: 2, user: null },
    ])
  })
})
