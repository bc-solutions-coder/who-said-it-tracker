import { createTestServer } from '@quotable/server/testing'
import { waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

const bob = { user: 'bob', name: 'Bob' }

async function seed() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  const quote = await server.createQuote({ personId: steve.id, text: 'lol' })
  return { server, quote }
}

async function serverReactions(server: ReturnType<typeof createTestServer>) {
  const feed = await (await server.request('/api/quotes')).json()
  return feed.items[0].reactions
}

describe('reactions', () => {
  it('reacts from the feed and un-reacts on a second tap', async () => {
    const { server } = await seed()
    const app = renderApp({ server })
    const article = await app.findByRole('article')
    const laugh = within(article).getByRole('button', {
      name: /react with 😂/i,
    })
    expect(laugh).toHaveAttribute('aria-pressed', 'false')

    await app.user.click(laugh)

    expect(laugh).toHaveAttribute('aria-pressed', 'true')
    expect(laugh).toHaveTextContent('1')
    await waitFor(async () =>
      expect(await serverReactions(server)).toEqual([
        { emoji: '😂', count: 1, reacted: true },
      ]),
    )

    await app.user.click(laugh)
    expect(laugh).toHaveAttribute('aria-pressed', 'false')
    await waitFor(async () => expect(await serverReactions(server)).toEqual([]))
  })

  it('updates instantly, then rolls back when the server fails', async () => {
    const { server } = await seed()
    let fail!: () => void
    const app = renderApp({
      server,
      intercept: (req) =>
        req.method === 'PUT'
          ? new Promise<Response>((resolve) => {
              fail = () =>
                resolve(Response.json({ error: 'boom' }, { status: 500 }))
            })
          : undefined,
    })
    const article = await app.findByRole('article')
    const fire = within(article).getByRole('button', { name: /react with 🔥/i })

    await app.user.click(fire)
    expect(fire).toHaveAttribute('aria-pressed', 'true')

    fail()

    await waitFor(() => expect(fire).toHaveAttribute('aria-pressed', 'false'))
    expect(await app.findByRole('alert')).toHaveTextContent(/couldn.t save/i)
  })

  it('shows who reacted on the quote page', async () => {
    const { server, quote } = await seed()
    await server.request(
      `/api/quotes/${quote.id}/reactions/${encodeURIComponent('💀')}`,
      {
        method: 'PUT',
        as: bob,
      },
    )
    const app = renderApp({ server, path: `/quotes/${quote.id}` })

    expect(await app.findByText(/💀\s*Bob/)).toBeInTheDocument()
  })
})
