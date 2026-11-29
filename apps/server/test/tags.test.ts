import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

async function setup() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  return { server, steve }
}

describe('tags', () => {
  it('normalises tags on create and returns them with the quote', async () => {
    const { server, steve } = await setup()

    const quote = await server.createQuote({
      personId: steve.id,
      text: 'Are we there yet?',
      tags: ['#RoadTrip', 'Family Dinner'],
    })

    expect(quote.tags).toEqual(['family-dinner', 'roadtrip'])
    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items[0].tags).toEqual(['family-dinner', 'roadtrip'])
  })

  it('replaces the tag set on edit and leaves it alone when omitted', async () => {
    const { server, steve } = await setup()
    const quote = await server.createQuote({
      personId: steve.id,
      text: 'x',
      tags: ['a', 'b'],
    })

    const kept = await (
      await server.request(`/api/quotes/${quote.id}`, {
        method: 'PATCH',
        json: { text: 'y' },
      })
    ).json()
    expect(kept.tags).toEqual(['a', 'b'])

    const replaced = await (
      await server.request(`/api/quotes/${quote.id}`, {
        method: 'PATCH',
        json: { tags: ['b', 'c'] },
      })
    ).json()
    expect(replaced.tags).toEqual(['b', 'c'])
  })

  it('lists tags with counts, excluding deleted quotes', async () => {
    const { server, steve } = await setup()
    await server.createQuote({
      personId: steve.id,
      text: '1',
      tags: ['wedding'],
    })
    await server.createQuote({
      personId: steve.id,
      text: '2',
      tags: ['wedding', 'work'],
    })
    const gone = await server.createQuote({
      personId: steve.id,
      text: '3',
      tags: ['work', 'gone'],
    })
    await server.request(`/api/quotes/${gone.id}`, { method: 'DELETE' })

    const tags = await (await server.request('/api/tags')).json()

    expect(tags).toEqual([
      { name: 'wedding', quoteCount: 2 },
      { name: 'work', quoteCount: 1 },
    ])
  })

  it('filters tags by prefix for autocomplete', async () => {
    const { server, steve } = await setup()
    await server.createQuote({
      personId: steve.id,
      text: '1',
      tags: ['wedding', 'work', 'beach'],
    })

    const tags = await (await server.request('/api/tags?prefix=W')).json()

    expect(tags.map((t: { name: string }) => t.name)).toEqual([
      'wedding',
      'work',
    ])
  })

  it('normalises the prefix the same way tags are stored', async () => {
    const { server, steve } = await setup()
    await server.createQuote({
      personId: steve.id,
      text: '1',
      tags: ['road-trip', 'roadside'],
    })

    const res = await server.request(
      `/api/tags?prefix=${encodeURIComponent('#Road T')}`,
    )

    expect((await res.json()).map((t: { name: string }) => t.name)).toEqual([
      'road-trip',
    ])
  })

  it('filters the feed by tag', async () => {
    const { server, steve } = await setup()
    await server.createQuote({
      personId: steve.id,
      text: 'beachy',
      tags: ['beach'],
    })
    await server.createQuote({
      personId: steve.id,
      text: 'worky',
      tags: ['work'],
    })

    const feed = await (await server.request('/api/quotes?tag=%23Beach')).json()

    expect(feed.items.map((q: { text: string }) => q.text)).toEqual(['beachy'])
  })
})
