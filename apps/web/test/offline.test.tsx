import { onlineManager } from '@tanstack/react-query'
import { createTestServer } from '@wsi/server/testing'
import { act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

async function seed() {
  const server = createTestServer()
  const steve = await server.createPerson('Steve')
  const quote = await server.createQuote({
    personId: steve.id,
    text: 'Original',
  })
  return { server, steve, quote }
}

async function fillNewQuote(app: ReturnType<typeof renderApp>) {
  await app.user.type(
    await app.findByRole('combobox', { name: /who said it/i }),
    'Ste',
  )
  await app.user.click(await app.findByRole('option', { name: 'Steve' }))
  await app.user.type(
    app.getByLabelText(/what did they say/i),
    'Half-typed quote',
  )
  await app.user.type(app.getByLabelText(/context/i), 'At the bar')
}

describe('drafts', () => {
  it('keeps what you typed when you leave and come back', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })
    await fillNewQuote(app)

    await app.user.click(app.getByRole('link', { name: 'Who Said It' }))
    await app.user.click(await app.findByRole('link', { name: /add quote/i }))

    expect(await app.findByText(/draft restored/i)).toBeInTheDocument()
    expect(app.getByLabelText(/what did they say/i)).toHaveValue(
      'Half-typed quote',
    )
    expect(app.getByLabelText(/context/i)).toHaveValue('At the bar')
    expect(app.getByText('Steve')).toBeInTheDocument()
  })

  it('clears the draft after a successful save', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })
    await fillNewQuote(app)
    await app.user.click(app.getByRole('button', { name: /save quote/i }))
    await app.findByText(/Half-typed quote/)

    await app.user.click(app.getByRole('link', { name: /add quote/i }))

    expect(await app.findByLabelText(/what did they say/i)).toHaveValue('')
    expect(app.queryByText(/draft restored/i)).not.toBeInTheDocument()
  })

  it('keeps the draft when saving fails', async () => {
    const { server } = await seed()
    const app = renderApp({
      server,
      path: '/quotes/new',
      intercept: (req) =>
        req.method === 'POST' && new URL(req.url).pathname === '/api/quotes'
          ? Response.json({ error: 'internal' }, { status: 500 })
          : undefined,
    })
    await fillNewQuote(app)
    await app.user.click(app.getByRole('button', { name: /save quote/i }))
    await app.findByRole('alert')

    await app.user.click(app.getByRole('link', { name: 'Who Said It' }))
    await app.user.click(await app.findByRole('link', { name: /add quote/i }))

    expect(await app.findByLabelText(/what did they say/i)).toHaveValue(
      'Half-typed quote',
    )
  })

  it('can discard a restored draft', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })
    await fillNewQuote(app)
    await app.user.click(app.getByRole('link', { name: 'Who Said It' }))
    await app.user.click(await app.findByRole('link', { name: /add quote/i }))

    await app.user.click(await app.findByRole('button', { name: /discard/i }))

    expect(app.getByLabelText(/what did they say/i)).toHaveValue('')
    expect(
      app.getByRole('combobox', { name: /who said it/i }),
    ).toBeInTheDocument()
  })

  it('keeps a separate draft per quote being edited', async () => {
    const { server, steve, quote } = await seed()
    const other = await server.createQuote({
      personId: steve.id,
      text: 'Other',
    })
    const app = renderApp({ server, path: `/quotes/${quote.id}/edit` })
    const text = await app.findByLabelText(/what did they say/i)
    await app.user.clear(text)
    await app.user.type(text, 'Edited but unsaved')

    await app.router.navigate({
      to: '/quotes/$quoteId/edit',
      params: { quoteId: other.id },
    })
    expect(await app.findByDisplayValue('Other')).toBeInTheDocument()

    await app.router.navigate({
      to: '/quotes/$quoteId/edit',
      params: { quoteId: quote.id },
    })
    expect(
      await app.findByDisplayValue('Edited but unsaved'),
    ).toBeInTheDocument()
  })
})

describe('offline', () => {
  it('shows an indicator and disables saving, keeping the draft', async () => {
    const { server } = await seed()
    const app = renderApp({ server, path: '/quotes/new' })
    await fillNewQuote(app)

    act(() => onlineManager.setOnline(false))

    expect(await app.findByText(/you.re offline/i)).toBeInTheDocument()
    expect(app.getByRole('button', { name: /save quote/i })).toBeDisabled()

    act(() => onlineManager.setOnline(true))
    expect(app.getByRole('button', { name: /save quote/i })).toBeEnabled()
    expect(app.queryByText(/you.re offline/i)).not.toBeInTheDocument()
  })

  it('disables reactions while offline', async () => {
    const { server } = await seed()
    const app = renderApp({ server })
    await app.findByRole('article')

    act(() => onlineManager.setOnline(false))

    expect(app.getByRole('button', { name: /react with 😂/i })).toBeDisabled()
  })

  it('never queues writes to replay later: they are attempted immediately', async () => {
    const { server, quote } = await seed()
    let attempted = false
    const app = renderApp({
      server,
      path: `/quotes/${quote.id}`,
      intercept: (req) => {
        if (req.method !== 'DELETE') return undefined
        attempted = true
        return Promise.reject(new TypeError('Failed to fetch'))
      },
    })
    const del = await app.findByRole('button', { name: 'Delete' })

    act(() => onlineManager.setOnline(false))
    await app.user.click(del)
    await app.user.click(app.getByRole('button', { name: /yes, delete/i }))

    expect(await app.findByRole('alert')).toHaveTextContent(/offline/i)
    expect(attempted).toBe(true)
  })
})
