import { createTestServer } from '@quotable/server/testing'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

const alice = { user: 'alice', name: 'Alice' }
const bob = { user: 'bob', name: 'Bob' }
const admin = { user: 'admin', name: 'Admin' }

async function seed() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  const quote = await server.createQuote(
    { personId: steve.id, text: 'Original words', context: 'Old context' },
    alice,
  )
  return { server, quote }
}

describe('editing and deleting', () => {
  it('lets the author edit their quote', async () => {
    const { server, quote } = await seed()
    const app = renderApp({ server, as: alice, path: `/quotes/${quote.id}` })

    await app.user.click(await app.findByRole('link', { name: /edit/i }))
    const text = await app.findByLabelText(/what did they say/i)
    expect(text).toHaveValue('Original words')
    await app.user.clear(text)
    await app.user.type(text, 'Better words')
    await app.user.click(app.getByRole('button', { name: /save changes/i }))

    expect(await app.findByText(/Better words/)).toBeInTheDocument()
    expect(app.getByText('Old context')).toBeInTheDocument()
  })

  it('hides edit and delete from other members', async () => {
    const { server, quote } = await seed()
    const app = renderApp({ server, as: bob, path: `/quotes/${quote.id}` })

    await app.findByText(/Original words/)

    expect(app.queryByRole('link', { name: /edit/i })).not.toBeInTheDocument()
    expect(
      app.queryByRole('button', { name: /delete/i }),
    ).not.toBeInTheDocument()
  })

  it('asks for confirmation, then deletes and returns to the feed', async () => {
    const { server, quote } = await seed()
    const app = renderApp({ server, as: alice, path: `/quotes/${quote.id}` })

    await app.user.click(await app.findByRole('button', { name: /^delete$/i }))
    await app.user.click(app.getByRole('button', { name: /yes, delete/i }))

    expect(await app.findByText(/no quotes yet/i)).toBeInTheDocument()
  })

  it('can cancel a delete', async () => {
    const { server, quote } = await seed()
    const app = renderApp({ server, as: alice, path: `/quotes/${quote.id}` })

    await app.user.click(await app.findByRole('button', { name: /^delete$/i }))
    await app.user.click(app.getByRole('button', { name: /cancel/i }))

    expect(app.getByText(/Original words/)).toBeInTheDocument()
    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items).toHaveLength(1)
  })
})

describe('admin restore', () => {
  it('lets an admin find a deleted quote and restore it', async () => {
    const { server, quote } = await seed()
    await server.request(`/api/quotes/${quote.id}`, {
      method: 'DELETE',
      as: alice,
    })
    const app = renderApp({ server, as: admin })

    await app.user.click(
      await app.findByRole('link', { name: /deleted quotes/i }),
    )
    expect(await app.findByText(/Original words/)).toBeInTheDocument()
    await app.user.click(app.getByRole('button', { name: /restore/i }))

    expect(
      await app.findByText(/nothing has been deleted/i),
    ).toBeInTheDocument()
    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items).toHaveLength(1)
  })

  it('does not show the deleted-quotes link to members', async () => {
    const { server } = await seed()
    const app = renderApp({ server, as: bob })

    await app.findByText('Bob')

    expect(
      app.queryByRole('link', { name: /deleted quotes/i }),
    ).not.toBeInTheDocument()
  })
})
