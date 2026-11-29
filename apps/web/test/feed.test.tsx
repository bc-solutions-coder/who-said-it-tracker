import { createTestServer } from '@quotable/server/testing'
import { fireEvent, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from './harness'

describe('feed', () => {
  it('shows quotes newest first with who said them', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    const amy = await server.createPerson('Amy')
    await server.createQuote({ personId: steve.id, text: 'Old news' })
    await server.createQuote({ personId: amy.id, text: 'Fresh take' })

    const app = renderApp({ server })

    const items = await app.findAllByRole('article')
    expect(items).toHaveLength(2)
    expect(within(items[0]!).getByText(/Fresh take/)).toBeInTheDocument()
    expect(within(items[0]!).getByText('Amy')).toBeInTheDocument()
    expect(within(items[1]!).getByText(/Old news/)).toBeInTheDocument()
  })

  it('invites the first quote when there are none', async () => {
    const app = renderApp()

    expect(await app.findByText(/no quotes yet/i)).toBeInTheDocument()
  })

  it('loads older quotes on demand', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    for (let i = 1; i <= 25; i++) {
      await server.createQuote({
        personId: steve.id,
        text: `Quote number ${i}`,
      })
    }

    const app = renderApp({ server })
    expect(await app.findByText('Quote number 25')).toBeInTheDocument()
    expect(app.queryByText('Quote number 1')).not.toBeInTheDocument()

    await app.user.click(app.getByRole('button', { name: /load more/i }))

    expect(await app.findByText('Quote number 1')).toBeInTheDocument()
    expect(
      app.queryByRole('button', { name: /load more/i }),
    ).not.toBeInTheDocument()
  })

  it('opens a quote to show the whole story', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    await server.createQuote(
      {
        personId: steve.id,
        text: 'I know a shortcut',
        context: 'We were lost for three hours',
        saidAt: '2026-06-01',
      },
      { user: 'alice', name: 'Alice' },
    )

    const app = renderApp({ server })
    await app.user.click(
      await app.findByRole('link', { name: /I know a shortcut/ }),
    )

    expect(
      await app.findByText('We were lost for three hours'),
    ).toBeInTheDocument()
    expect(app.getByText(/added by Alice/i)).toBeInTheDocument()
    expect(app.getByText(/June 1, 2026/)).toBeInTheDocument()
  })

  it('shows a not-found message for a missing quote', async () => {
    const app = renderApp({ path: '/quotes/missing' })

    expect(await app.findByText(/quote not found/i)).toBeInTheDocument()
  })

  it('offers a way back to the top once you have scrolled down', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    await server.createQuote({ personId: steve.id, text: 'Way up here' })
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    const app = renderApp({ server })
    await app.findByText(/Way up here/)
    expect(
      app.queryByRole('button', { name: /back to top/i }),
    ).not.toBeInTheDocument()

    window.scrollY = 1200
    fireEvent.scroll(window)
    fireEvent.click(await app.findByRole('button', { name: /back to top/i }))

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    window.scrollY = 0
    fireEvent.scroll(window)
    expect(
      app.queryByRole('button', { name: /back to top/i }),
    ).not.toBeInTheDocument()
    scrollTo.mockRestore()
  })
})
