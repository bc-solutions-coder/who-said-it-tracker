import { createTestServer } from '@quotable/server/testing'
import { within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

async function seed() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  return { server, steve }
}

describe('tags', () => {
  it('adds tags while creating a quote and shows them in the feed', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })

    await app.user.type(
      await app.findByRole('combobox', { name: /who said it/i }),
      'Ste',
    )
    await app.user.click(await app.findByRole('option', { name: 'Steve' }))
    await app.user.type(
      app.getByLabelText(/what did they say/i),
      'Are we there yet?',
    )
    const tagInput = app.getByRole('combobox', { name: /tags/i })
    await app.user.type(tagInput, '#Road Trip{Enter}')
    expect(
      app.getByRole('button', { name: /remove road-trip/i }),
    ).toBeInTheDocument()
    await app.user.click(app.getByRole('button', { name: /save quote/i }))

    const article = await app.findByRole('article')
    expect(
      within(article).getByRole('link', { name: '#road-trip' }),
    ).toBeInTheDocument()
  })

  it('suggests existing tags while typing', async () => {
    const { server, steve } = await seed()
    await server.createQuote({
      personId: steve.id,
      text: 'I do',
      tags: ['wedding'],
    })
    const app = renderApp({ server, path: '/quotes/new' })

    await app.user.type(
      await app.findByRole('combobox', { name: /tags/i }),
      'we',
    )
    await app.user.click(await app.findByRole('option', { name: /wedding/ }))

    expect(
      app.getByRole('button', { name: /remove wedding/i }),
    ).toBeInTheDocument()
  })

  it('lets you remove tags when editing', async () => {
    const { server, steve } = await seed()
    const quote = await server.createQuote({
      personId: steve.id,
      text: 'I do',
      tags: ['wedding', 'oops'],
    })
    const app = renderApp({ server, path: `/quotes/${quote.id}/edit` })

    await app.user.click(
      await app.findByRole('button', { name: /remove oops/i }),
    )
    await app.user.click(app.getByRole('button', { name: /save changes/i }))

    expect(
      await app.findByRole('link', { name: '#wedding' }),
    ).toBeInTheDocument()
    expect(app.queryByRole('link', { name: '#oops' })).not.toBeInTheDocument()
  })

  it('browses all tags with counts and opens a tag page', async () => {
    const { server, steve } = await seed()
    await server.createQuote({
      personId: steve.id,
      text: 'Toast!',
      tags: ['wedding'],
    })
    await server.createQuote({
      personId: steve.id,
      text: 'I do',
      tags: ['wedding'],
    })
    await server.createQuote({
      personId: steve.id,
      text: 'Deadline',
      tags: ['work'],
    })
    const app = renderApp({ server })

    await app.user.click(await app.findByRole('link', { name: /^tags$/i }))
    const wedding = await app.findByRole('link', { name: /wedding/ })
    expect(wedding).toHaveTextContent('2')
    await app.user.click(wedding)

    expect(
      await app.findByRole('heading', { name: '#wedding' }),
    ).toBeInTheDocument()
    expect(await app.findAllByRole('article')).toHaveLength(2)
    expect(app.queryByText(/Deadline/)).not.toBeInTheDocument()
  })

  it('tapping a tag on a quote opens its tag page', async () => {
    const { server, steve } = await seed()
    await server.createQuote({
      personId: steve.id,
      text: 'Toast!',
      tags: ['wedding'],
    })
    await server.createQuote({
      personId: steve.id,
      text: 'Deadline',
      tags: ['work'],
    })
    const app = renderApp({ server })

    await app.user.click(await app.findByRole('link', { name: '#work' }))

    expect(
      await app.findByRole('heading', { name: '#work' }),
    ).toBeInTheDocument()
    expect(await app.findAllByRole('article')).toHaveLength(1)
  })
})
