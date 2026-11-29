import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

const alice = { user: 'alice', name: 'Alice' }
const bob = { user: 'bob', name: 'Bob' }
const admin = { user: 'admin', name: 'Admin' }

async function setup() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  const quote = await server.createQuote(
    { personId: steve.id, text: 'Original', context: 'Some context' },
    alice,
  )
  return { server, steve, quote }
}

describe('editing quotes', () => {
  it('lets the author fix their quote without touching other fields', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      as: alice,
      json: { text: 'Fixed' },
    })

    expect(res.status).toBe(200)
    const updated = await res.json()
    expect(updated).toMatchObject({ text: 'Fixed', context: 'Some context' })
    expect(updated.updatedAt >= quote.updatedAt).toBe(true)
  })

  it('can clear optional fields and change who said it', async () => {
    const { server, quote } = await setup()
    const amy = await server.createPerson('Amy')

    const updated = await (
      await server.request(`/api/quotes/${quote.id}`, {
        method: 'PATCH',
        as: alice,
        json: { context: null, personId: amy.id },
      })
    ).json()

    expect(updated.context).toBeNull()
    expect(updated.person.name).toBe('Amy')
  })

  it('lets an admin edit anyone’s quote', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      as: admin,
      json: { text: 'Moderated' },
    })

    expect(res.status).toBe(200)
  })

  it('forbids other members from editing', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      as: bob,
      json: { text: 'Vandalised' },
    })

    expect(res.status).toBe(403)
    const unchanged = await (
      await server.request(`/api/quotes/${quote.id}`)
    ).json()
    expect(unchanged.text).toBe('Original')
  })

  it('validates edits', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      as: alice,
      json: { text: '' },
    })

    expect(res.status).toBe(400)
  })
})

describe('deleting quotes', () => {
  it('lets the author delete, hiding the quote everywhere', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })

    expect(res.status).toBe(204)
    expect(
      (await server.request(`/api/quotes/${quote.id}`, { as: alice })).status,
    ).toBe(404)
    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items).toEqual([])
    const people = await (await server.request('/api/people')).json()
    expect(people[0].quoteCount).toBe(0)
  })

  it('forbids other members from deleting', async () => {
    const { server, quote } = await setup()

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: bob,
    })

    expect(res.status).toBe(403)
  })

  it('cannot edit a deleted quote', async () => {
    const { server, quote } = await setup()
    await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })

    const res = await server.request(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      as: alice,
      json: { text: 'back from the dead' },
    })

    expect(res.status).toBe(404)
  })
})

describe('restoring quotes', () => {
  it('lets an admin list deleted quotes and restore one', async () => {
    const { server, quote } = await setup()
    await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })

    const deleted = await (
      await server.request('/api/quotes/deleted', { as: admin })
    ).json()
    expect(deleted.items).toEqual([
      expect.objectContaining({ id: quote.id, deletedAt: expect.any(String) }),
    ])

    const res = await server.request(`/api/quotes/${quote.id}/restore`, {
      method: 'POST',
      as: admin,
    })
    expect(res.status).toBe(200)
    expect((await res.json()).deletedAt).toBeNull()

    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items.map((q: { id: string }) => q.id)).toEqual([quote.id])
  })

  it('lets an admin open a deleted quote', async () => {
    const { server, quote } = await setup()
    await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })

    const res = await server.request(`/api/quotes/${quote.id}`, { as: admin })

    expect(res.status).toBe(200)
    const opened = await res.json()
    expect(opened.deletedAt).not.toBeNull()
    // Deleted quotes are read-only until restored.
    expect(opened.canEdit).toBe(false)
  })

  it('keeps the deleted list and restore admin-only', async () => {
    const { server, quote } = await setup()
    await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })

    expect(
      (await server.request('/api/quotes/deleted', { as: alice })).status,
    ).toBe(403)
    expect(
      (
        await server.request(`/api/quotes/${quote.id}/restore`, {
          method: 'POST',
          as: alice,
        })
      ).status,
    ).toBe(403)
  })
})
