import { createTestServer } from '@quotable/server/testing'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

describe('adding a quote', () => {
  it('captures who said it, what they said and the context', async () => {
    const server = createTestServer()
    await server.createPerson('Steve')
    const app = renderApp({ server })

    await app.user.click(await app.findByRole('link', { name: /add quote/i }))
    await app.user.type(
      app.getByRole('combobox', { name: /who said it/i }),
      'ste',
    )
    await app.user.click(await app.findByRole('option', { name: 'Steve' }))
    await app.user.type(
      app.getByLabelText(/what did they say/i),
      'Hold my drink',
    )
    await app.user.type(app.getByLabelText(/context/i), 'At the lake')
    await app.user.click(app.getByRole('button', { name: /save quote/i }))

    expect(await app.findByRole('article')).toHaveTextContent('Hold my drink')
    const feed = await (await server.request('/api/quotes')).json()
    expect(feed.items[0]).toMatchObject({
      text: 'Hold my drink',
      context: 'At the lake',
      person: { name: 'Steve' },
    })
  })

  it('creates a new person inline without leaving the form', async () => {
    const server = createTestServer()
    const app = renderApp({ server, path: '/quotes/new' })

    await app.user.type(
      await app.findByRole('combobox', { name: /who said it/i }),
      'Cousin Greg',
    )
    await app.user.click(
      await app.findByRole('option', { name: /add "Cousin Greg"/i }),
    )
    await app.user.type(app.getByLabelText(/what did they say/i), 'Hi')
    await app.user.click(app.getByRole('button', { name: /save quote/i }))

    await app.findByRole('article')
    const people = await (await server.request('/api/people')).json()
    expect(people).toEqual([
      expect.objectContaining({ name: 'Cousin Greg', quoteCount: 1 }),
    ])
  })

  it('picks the existing person instead of creating a case-insensitive duplicate', async () => {
    const server = createTestServer()
    await server.createPerson('Steve')
    const app = renderApp({ server, path: '/quotes/new' })

    await app.user.type(
      await app.findByRole('combobox', { name: /who said it/i }),
      'steve',
    )

    expect(
      await app.findByRole('option', { name: 'Steve' }),
    ).toBeInTheDocument()
    expect(
      app.queryByRole('option', { name: /add "/i }),
    ).not.toBeInTheDocument()
  })

  it('explains what is missing', async () => {
    const app = renderApp({ path: '/quotes/new' })

    await app.user.click(
      await app.findByRole('button', { name: /save quote/i }),
    )

    expect(await app.findByText('Pick who said it')).toBeInTheDocument()
    expect(app.getByText('Enter what they said')).toBeInTheDocument()
  })
})
