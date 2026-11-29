import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

const admin = { user: 'admin', name: 'Admin' }

async function setup() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  return { server, steve }
}

describe('labels', () => {
  it('lists the eight colour labels with default names and counts', async () => {
    const { server } = await setup()

    const labels = await (await server.request('/api/labels')).json()

    expect(labels.map((l: { color: string }) => l.color)).toEqual([
      'red',
      'orange',
      'yellow',
      'green',
      'blue',
      'purple',
      'pink',
      'gray',
    ])
    expect(labels[0]).toEqual({ color: 'red', name: 'Savage', quoteCount: 0 })
  })

  it('stores several labels on a quote, in palette order', async () => {
    const { server, steve } = await setup()

    const quote = await server.createQuote({
      personId: steve.id,
      text: 'I am the main character',
      labels: ['blue', 'red', 'blue'],
    })

    expect(quote.labels).toEqual([
      { color: 'red', name: 'Savage' },
      { color: 'blue', name: 'Wholesome' },
    ])
  })

  it('defaults to no labels and rejects unknown colours', async () => {
    const { server, steve } = await setup()
    const plain = await server.createQuote({ personId: steve.id, text: 'x' })
    expect(plain.labels).toEqual([])

    const res = await server.request('/api/quotes', {
      method: 'POST',
      json: { personId: steve.id, text: 'y', labels: ['teal'] },
    })
    expect(res.status).toBe(400)
  })

  it('replaces labels on edit and leaves them alone when omitted', async () => {
    const { server, steve } = await setup()
    const quote = await server.createQuote({
      personId: steve.id,
      text: 'x',
      labels: ['red'],
    })

    const kept = await (
      await server.request(`/api/quotes/${quote.id}`, {
        method: 'PATCH',
        json: { text: 'y' },
      })
    ).json()
    expect(kept.labels.map((l: { color: string }) => l.color)).toEqual(['red'])

    const replaced = await (
      await server.request(`/api/quotes/${quote.id}`, {
        method: 'PATCH',
        json: { labels: ['green', 'pink'] },
      })
    ).json()
    expect(replaced.labels.map((l: { color: string }) => l.color)).toEqual([
      'green',
      'pink',
    ])
  })

  it('filters the feed by label, combined with other filters', async () => {
    const { server, steve } = await setup()
    const bob = await server.createPerson('Bob')
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    await server.createQuote({
      personId: steve.id,
      text: 'b',
      labels: ['blue'],
    })
    await server.createQuote({ personId: bob.id, text: 'c', labels: ['red'] })

    const texts = async (qs: string) =>
      (await (await server.request(`/api/quotes?${qs}`)).json()).items.map(
        (q: { text: string }) => q.text,
      )

    expect(await texts('labels=red')).toEqual(['c', 'a'])
    // Several labels match quotes with any of them.
    expect(await texts('labels=red,blue')).toEqual(['c', 'b', 'a'])
    expect(await texts(`labels=red,blue&personId=${steve.id}`)).toEqual([
      'b',
      'a',
    ])

    const bad = await server.request('/api/quotes?labels=red,teal')
    expect(bad.status).toBe(400)
  })

  it('counts only live quotes per label', async () => {
    const { server, steve } = await setup()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    const gone = await server.createQuote({
      personId: steve.id,
      text: 'b',
      labels: ['red'],
    })
    await server.request(`/api/quotes/${gone.id}`, { method: 'DELETE' })

    const labels = await (await server.request('/api/labels')).json()
    expect(
      labels.find((l: { color: string }) => l.color === 'red').quoteCount,
    ).toBe(1)
  })

  it('lets admins rename a label, which shows on quotes', async () => {
    const { server, steve } = await setup()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })

    const forbidden = await server.request('/api/labels/red', {
      method: 'PATCH',
      json: { name: 'Brutal' },
    })
    expect(forbidden.status).toBe(403)

    const renamed = await server.request('/api/labels/red', {
      method: 'PATCH',
      json: { name: '  Brutal  ' },
      as: admin,
    })
    expect(renamed.status).toBe(200)
    expect(await renamed.json()).toEqual({
      color: 'red',
      name: 'Brutal',
      quoteCount: 1,
    })

    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items[0].labels).toEqual([{ color: 'red', name: 'Brutal' }])
  })

  it('rejects empty names and unknown colours when renaming', async () => {
    const { server } = await setup()
    const empty = await server.request('/api/labels/red', {
      method: 'PATCH',
      json: { name: '   ' },
      as: admin,
    })
    expect(empty.status).toBe(400)

    const unknown = await server.request('/api/labels/teal', {
      method: 'PATCH',
      json: { name: 'Teal' },
      as: admin,
    })
    expect(unknown.status).toBe(404)
  })
})
