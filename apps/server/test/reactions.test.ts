import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

const alice = { user: 'alice', name: 'Alice' }
const bob = { user: 'bob', name: 'Bob' }
const laugh = encodeURIComponent('😂')
const fire = encodeURIComponent('🔥')

async function setup() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  const quote = await server.createQuote({ personId: steve.id, text: 'lol' })
  const react = (emoji: string, as = alice, method = 'PUT') =>
    server.request(`/api/quotes/${quote.id}/reactions/${emoji}`, { method, as })
  const feedItem = async (as = alice) =>
    (await (await server.request('/api/quotes', { as })).json()).items[0]
  return { server, quote, react, feedItem }
}

describe('reactions', () => {
  it('summarises reactions per emoji with whether the viewer reacted', async () => {
    const { react, feedItem } = await setup()

    expect((await react(laugh)).status).toBe(200)
    await react(laugh, bob)
    await react(fire, bob)

    expect((await feedItem(alice)).reactions).toEqual([
      { emoji: '😂', count: 2, reacted: true },
      { emoji: '🔥', count: 1, reacted: false },
    ])
  })

  it('returns the updated summary from PUT and DELETE', async () => {
    const { react } = await setup()

    const put = await (await react(laugh)).json()
    expect(put).toEqual([{ emoji: '😂', count: 1, reacted: true }])

    const del = await (await react(laugh, alice, 'DELETE')).json()
    expect(del).toEqual([])
  })

  it('is idempotent: one reaction per user per emoji', async () => {
    const { react, feedItem } = await setup()

    await react(laugh)
    await react(laugh)
    await react(laugh, alice, 'DELETE')
    expect((await react(laugh, alice, 'DELETE')).status).toBe(200)

    expect((await feedItem()).reactions).toEqual([])
  })

  it('rejects emoji outside the fixed set', async () => {
    const { react } = await setup()

    const res = await react(encodeURIComponent('🍕'))

    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('invalid_emoji')
  })

  it('shows who reacted on the quote detail', async () => {
    const { server, quote, react } = await setup()
    await react(laugh)
    await react(laugh, bob)

    const detail = await (
      await server.request(`/api/quotes/${quote.id}`, { as: bob })
    ).json()

    expect(detail.reactions).toEqual([
      {
        emoji: '😂',
        count: 2,
        reacted: true,
        users: [
          expect.objectContaining({ displayName: 'Alice' }),
          expect.objectContaining({ displayName: 'Bob' }),
        ],
      },
    ])
  })

  it('returns 404 when reacting to a deleted or missing quote', async () => {
    const { server, quote, react } = await setup()
    await server.request(`/api/quotes/${quote.id}`, { method: 'DELETE' })

    expect((await react(laugh)).status).toBe(404)
    expect(
      (
        await server.request(`/api/quotes/nope/reactions/${laugh}`, {
          method: 'PUT',
        })
      ).status,
    ).toBe(404)
  })
})
