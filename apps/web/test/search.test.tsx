import { createTestServer } from '@quotable/server/testing'
import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

async function seed() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  const amy = await server.createPerson('Amy')
  await server.createQuote({
    personId: steve.id,
    text: 'Pass the salt',
    tags: ['dinner'],
  })
  await server.createQuote({
    personId: amy.id,
    text: 'Salty language',
    tags: ['work'],
  })
  await server.createQuote({
    personId: steve.id,
    text: 'Road trip!',
    tags: ['travel'],
  })
  return { server, steve, amy }
}

const articleTexts = (app: ReturnType<typeof renderApp>) =>
  app.queryAllByRole('article').map((a) => a.querySelector('a')?.textContent)

describe('search and filters', () => {
  it('searches as you type and puts the search in the URL', async () => {
    const { server } = await seed()
    const app = renderApp({ server })
    await app.findAllByRole('article')

    await app.user.type(app.getByRole('searchbox', { name: /search/i }), 'salt')

    await waitFor(() => expect(app.queryAllByRole('article')).toHaveLength(2))
    expect(app.router.state.location.search).toMatchObject({ q: 'salt' })
  })

  it('restores search and filters from the URL', async () => {
    const { server, steve } = await seed()
    const app = renderApp({ server, path: `/?q=salt&personId=${steve.id}` })

    await waitFor(() => expect(articleTexts(app)).toEqual(['“Pass the salt”']))
    expect(app.getByRole('searchbox', { name: /search/i })).toHaveValue('salt')
    expect(app.getByRole('combobox', { name: /person/i })).toHaveValue(steve.id)
  })

  it('filters by person and tag', async () => {
    const { server } = await seed()
    const app = renderApp({ server })
    await app.findAllByRole('article')

    await app.user.selectOptions(
      app.getByRole('combobox', { name: /person/i }),
      await app.findByRole('option', { name: 'Steve' }),
    )
    await waitFor(() => expect(app.queryAllByRole('article')).toHaveLength(2))

    await app.user.selectOptions(
      app.getByRole('combobox', { name: /tag/i }),
      await app.findByRole('option', { name: '#travel' }),
    )
    await waitFor(() => expect(articleTexts(app)).toEqual(['“Road trip!”']))
  })

  it('shows a friendly empty state and can clear filters', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/?q=zebra' })

    expect(await app.findByText(/no quotes match/i)).toBeInTheDocument()
    await app.user.click(app.getByRole('button', { name: /clear/i }))

    await waitFor(() => expect(app.queryAllByRole('article')).toHaveLength(3))
    expect(app.getByRole('searchbox', { name: /search/i })).toHaveValue('')
  })
})
