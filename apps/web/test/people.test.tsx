import { createTestServer } from '@quotable/server/testing'
import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

const admin = { user: 'admin', name: 'Admin' }
const alice = { user: 'alice', name: 'Alice' }

async function seed() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  const amy = await server.createPerson('Amy')
  await server.createQuote({ personId: steve.id, text: 'Steve one' })
  await server.createQuote({ personId: steve.id, text: 'Steve two' })
  await server.createQuote({ personId: amy.id, text: 'Amy one' })
  return { server, steve, amy }
}

describe('people', () => {
  it('lists people with quote counts and opens a person page', async () => {
    const { server } = await seed()
    const app = renderApp({ server })

    await app.user.click(await app.findByRole('link', { name: /^people$/i }))
    const steve = await app.findByRole('link', { name: /steve/i })
    expect(steve).toHaveTextContent('2')
    await app.user.click(steve)

    expect(
      await app.findByRole('heading', { name: 'Steve' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(app.getAllByRole('article')).toHaveLength(2))
    expect(app.queryByText(/Amy one/)).not.toBeInTheDocument()
  })

  it('paginates a person page', async () => {
    const { server, amy } = await seed()
    for (let i = 0; i < 22; i++) {
      await server.createQuote({ personId: amy.id, text: `more ${i}` })
    }
    const app = renderApp({ server, path: `/people/${amy.id}` })

    await app.user.click(await app.findByRole('button', { name: /load more/i }))

    await waitFor(() => expect(app.getAllByRole('article')).toHaveLength(23))
  })

  it('opens a person page from a quote', async () => {
    const { server } = await seed()
    const app = renderApp({ server })

    await app.user.click((await app.findAllByRole('link', { name: 'Amy' }))[0]!)

    expect(await app.findByRole('heading', { name: 'Amy' })).toBeInTheDocument()
  })

  it('hides admin controls from members', async () => {
    const { server, steve } = await seed()
    const app = renderApp({ server, as: alice, path: `/people/${steve.id}` })

    await app.findByRole('heading', { name: 'Steve' })

    expect(
      app.queryByRole('button', { name: /rename/i }),
    ).not.toBeInTheDocument()
    expect(
      app.queryByRole('combobox', { name: /merge/i }),
    ).not.toBeInTheDocument()
  })
})

describe('admin person controls', () => {
  it('renames a person', async () => {
    const { server, steve } = await seed()
    const app = renderApp({ server, as: admin, path: `/people/${steve.id}` })

    await app.user.click(await app.findByRole('button', { name: /rename/i }))
    const name = app.getByRole('textbox', { name: /name/i })
    await app.user.clear(name)
    await app.user.type(name, 'Steven')
    await app.user.click(app.getByRole('button', { name: /save name/i }))

    expect(
      await app.findByRole('heading', { name: 'Steven' }),
    ).toBeInTheDocument()
  })

  it('shows a collision when renaming to an existing name', async () => {
    const { server, steve } = await seed()
    const app = renderApp({ server, as: admin, path: `/people/${steve.id}` })

    await app.user.click(await app.findByRole('button', { name: /rename/i }))
    const name = app.getByRole('textbox', { name: /name/i })
    await app.user.clear(name)
    await app.user.type(name, 'amy')
    await app.user.click(app.getByRole('button', { name: /save name/i }))

    expect(
      await app.findByText(/already someone called amy/i),
    ).toBeInTheDocument()
  })

  it('links a person to a user account', async () => {
    const { server, steve } = await seed()
    await server.request('/api/me', { as: alice })
    const app = renderApp({ server, as: admin, path: `/people/${steve.id}` })

    await app.user.selectOptions(
      await app.findByRole('combobox', { name: /linked account/i }),
      await app.findByRole('option', { name: 'Alice' }),
    )

    expect(await app.findByText(/linked to alice/i)).toBeInTheDocument()
  })

  it('merges a duplicate into another person', async () => {
    const { server, steve } = await seed()
    const app = renderApp({ server, as: admin, path: `/people/${steve.id}` })

    await app.user.selectOptions(
      await app.findByRole('combobox', { name: /merge into/i }),
      await app.findByRole('option', { name: 'Amy' }),
    )
    await app.user.click(app.getByRole('button', { name: /^merge$/i }))
    await app.user.click(app.getByRole('button', { name: /yes, merge/i }))

    expect(await app.findByRole('heading', { name: 'Amy' })).toBeInTheDocument()
    await waitFor(() => expect(app.getAllByRole('article')).toHaveLength(3))
  })
})
