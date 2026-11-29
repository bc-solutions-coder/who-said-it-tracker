import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

async function setup() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  const amy = await server.createPerson('Amy')
  const q = (person: { id: string }, text: string, extra = {}) =>
    server.createQuote({ personId: person.id, text, ...extra })
  return { server, steve, amy, q }
}

const texts = (page: { items: { text: string }[] }) =>
  page.items.map((i) => i.text)

async function search(server: ReturnType<typeof createTestServer>, qs: string) {
  const res = await server.request(`/api/quotes?${qs}`)
  expect(res.status).toBe(200)
  return res.json()
}

describe('searching quotes', () => {
  it('matches word prefixes in text and context', async () => {
    const { server, steve, q } = await setup()
    await q(steve, 'I am the captain now')
    await q(steve, 'Pass the salt', { context: 'At the captaincy dinner' })
    await q(steve, 'Nothing relevant')

    const page = await search(server, 'q=capt')

    expect(texts(page)).toEqual(['Pass the salt', 'I am the captain now'])
  })

  it('requires every word to match', async () => {
    const { server, steve, q } = await setup()
    await q(steve, 'red car')
    await q(steve, 'red bike')

    expect(texts(await search(server, 'q=red%20car'))).toEqual(['red car'])
  })

  it('treats FTS syntax characters as plain text', async () => {
    const { server, steve, q } = await setup()
    await q(steve, 'He said "no" AND left')

    for (const raw of [
      '"',
      'AND',
      'no"',
      '*',
      '(left',
      'NEAR(',
      'a:b',
      '-',
      '^',
    ]) {
      const res = await server.request(
        `/api/quotes?q=${encodeURIComponent(raw)}`,
      )
      expect(res.status, raw).toBe(200)
    }
    expect(
      texts(await search(server, `q=${encodeURIComponent('"no"')}`)),
    ).toEqual(['He said "no" AND left'])
  })

  it('reflects edits and never returns deleted quotes', async () => {
    const { server, steve, q } = await setup()
    const edited = await q(steve, 'original wording')
    const deleted = await q(steve, 'original but deleted')
    await server.request(`/api/quotes/${edited.id}`, {
      method: 'PATCH',
      json: { text: 'changed wording' },
    })
    await server.request(`/api/quotes/${deleted.id}`, { method: 'DELETE' })

    expect(texts(await search(server, 'q=original'))).toEqual([])
    expect(texts(await search(server, 'q=changed'))).toEqual([
      'changed wording',
    ])
  })

  it('filters by person', async () => {
    const { server, steve, amy, q } = await setup()
    await q(steve, 'steve one')
    await q(amy, 'amy one')

    expect(texts(await search(server, `personId=${amy.id}`))).toEqual([
      'amy one',
    ])
  })

  it('combines search, person and tag with pagination', async () => {
    const { server, steve, amy, q } = await setup()
    for (let i = 0; i < 5; i++) {
      await q(steve, `beach day ${i}`, { tags: ['summer'] })
    }
    await q(steve, 'beach but untagged')
    await q(amy, 'beach by amy', { tags: ['summer'] })
    await q(steve, 'mountain', { tags: ['summer'] })

    const qs = `q=beach&personId=${steve.id}&tag=summer&limit=3`
    const first = await search(server, qs)
    const second = await search(server, `${qs}&cursor=${first.nextCursor}`)

    expect(texts(first)).toEqual(['beach day 4', 'beach day 3', 'beach day 2'])
    expect(texts(second)).toEqual(['beach day 1', 'beach day 0'])
    expect(second.nextCursor).toBeNull()
  })

  it('ignores a blank search', async () => {
    const { server, steve, q } = await setup()
    await q(steve, 'anything')

    expect(texts(await search(server, 'q=%20%20'))).toEqual(['anything'])
  })

  it('matches nothing when the search has no searchable words', async () => {
    const { server, steve, q } = await setup()
    await q(steve, 'anything')

    expect(texts(await search(server, 'q=!!!'))).toEqual([])
  })
})
