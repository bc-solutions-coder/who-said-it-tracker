import { createTestServer } from '@quotable/server/testing'
import { waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

const admin = { user: 'admin', name: 'Admin' }

async function seed() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  return { server, steve }
}

const articleTexts = (app: ReturnType<typeof renderApp>) =>
  app.queryAllByRole('article').map((a) => a.querySelector('a')?.textContent)

describe('colour labels', () => {
  it('marks a new quote with several labels and shows them in the feed', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })

    await app.user.type(
      await app.findByRole('combobox', { name: /who said it/i }),
      'Ste',
    )
    await app.user.click(await app.findByRole('option', { name: 'Steve' }))
    await app.user.type(app.getByLabelText(/what did they say/i), 'Bold move')

    const labels = app.getByRole('group', { name: /labels/i })
    const savage = await within(labels).findByRole('button', {
      name: 'Savage',
    })
    await app.user.click(savage)
    await app.user.click(within(labels).getByRole('button', { name: 'Iconic' }))
    expect(savage).toHaveAttribute('aria-pressed', 'true')
    // Clicking again unmarks it.
    await app.user.click(within(labels).getByRole('button', { name: 'Iconic' }))
    await app.user.click(
      within(labels).getByRole('button', { name: 'Wholesome' }),
    )
    await app.user.click(app.getByRole('button', { name: /save quote/i }))

    const article = await app.findByRole('article')
    const chips = within(article).getByRole('list', { name: /labels/i })
    expect(
      within(chips)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Savage', 'Wholesome'])
  })

  it('filters the feed by several labels and keeps them in the URL', async () => {
    const { server, steve } = await seed()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    await server.createQuote({
      personId: steve.id,
      text: 'b',
      labels: ['blue'],
    })
    await server.createQuote({ personId: steve.id, text: 'c' })
    const app = renderApp({ server })
    await waitFor(() => expect(app.queryAllByRole('article')).toHaveLength(3))

    const filter = app.getByRole('group', { name: /filter by label/i })
    const savage = await within(filter).findByRole('button', {
      name: /savage/i,
    })
    await app.user.click(savage)
    await waitFor(() => expect(articleTexts(app)).toEqual(['“a”']))

    await app.user.click(
      within(filter).getByRole('button', { name: /wholesome/i }),
    )
    await waitFor(() => expect(articleTexts(app)).toEqual(['“b”', '“a”']))
    expect(app.router.state.location.search).toMatchObject({
      labels: ['red', 'blue'],
    })
    expect(savage).toHaveAttribute('aria-pressed', 'true')

    // Tapping a selected label deselects it.
    await app.user.click(savage)
    await waitFor(() => expect(articleTexts(app)).toEqual(['“b”']))

    await app.user.click(within(filter).getByRole('button', { name: /all/i }))
    await waitFor(() => expect(app.queryAllByRole('article')).toHaveLength(3))
    expect(app.router.state.location.search).not.toHaveProperty('labels')
  })

  it('restores the label filter from the URL', async () => {
    const { server, steve } = await seed()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    await server.createQuote({ personId: steve.id, text: 'b' })
    const app = renderApp({ server, path: '/?labels=red' })

    await waitFor(() => expect(articleTexts(app)).toEqual(['“a”']))
    const filter = app.getByRole('group', { name: /filter by label/i })
    expect(
      within(filter).getByRole('button', { name: /savage/i }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('changes labels when editing a quote', async () => {
    const { server, steve } = await seed()
    const quote = await server.createQuote({
      personId: steve.id,
      text: 'a',
      labels: ['red'],
    })
    const app = renderApp({ server, path: `/quotes/${quote.id}/edit` })

    const labels = await app.findByRole('group', { name: /labels/i })
    const savage = within(labels).getByRole('button', { name: 'Savage' })
    expect(savage).toHaveAttribute('aria-pressed', 'true')
    await app.user.click(savage)
    await app.user.click(
      within(labels).getByRole('button', { name: 'Dramatic' }),
    )
    await app.user.click(app.getByRole('button', { name: /save changes/i }))

    const chips = await app.findByRole('list', { name: /labels/i })
    expect(within(chips).getByRole('listitem')).toHaveTextContent('Dramatic')
  })

  it('lists labels with counts on the Tags page and links to the filter', async () => {
    const { server, steve } = await seed()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    const app = renderApp({ server, path: '/tags' })

    const link = await app.findByRole('link', { name: /savage\s*1/i })
    await app.user.click(link)

    await waitFor(() =>
      expect(app.router.state.location.search).toMatchObject({
        labels: ['red'],
      }),
    )
    expect(app.queryByRole('button', { name: /rename/i })).toBeNull()
  })

  it('lets an admin rename a label', async () => {
    const { server, steve } = await seed()
    await server.createQuote({ personId: steve.id, text: 'a', labels: ['red'] })
    const app = renderApp({ server, as: admin, path: '/tags' })

    await app.user.click(
      await app.findByRole('button', { name: /rename savage/i }),
    )
    const input = app.getByRole('textbox', { name: /name for red label/i })
    await app.user.clear(input)
    await app.user.type(input, 'Brutal{Enter}')

    expect(
      await app.findByRole('link', { name: /brutal\s*1/i }),
    ).toBeInTheDocument()

    await app.router.navigate({ to: '/' })
    const article = await app.findByRole('article')
    expect(
      within(article).getByRole('list', { name: /labels/i }),
    ).toHaveTextContent('Brutal')
  })
})
