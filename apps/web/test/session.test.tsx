import { describe, expect, it, vi } from 'vitest'
import { browser } from '../src/lib/browser'
import { renderApp } from './harness'

const loginPage = () =>
  new Response('<html><body>Pangolin login</body></html>', {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  })

describe('session expiry', () => {
  it.each([
    ['a login page (non-JSON)', loginPage],
    [
      'a redirect',
      () => new Response(null, { status: 302, headers: { Location: '/auth' } }),
    ],
    [
      'a 401',
      () => Response.json({ error: 'unauthenticated' }, { status: 401 }),
    ],
  ])('shows a banner when the API returns %s', async (_name, respond) => {
    const app = renderApp({
      intercept: (req) =>
        new URL(req.url).pathname.startsWith('/api/') ? respond() : undefined,
    })

    const banner = await app.findByRole('button', { name: /session expired/i })

    expect(banner).toHaveTextContent(/tap to sign in/i)
  })

  it('treats a gateway error page as an outage, not an expired session', async () => {
    const app = renderApp({
      path: '/people',
      intercept: (req) =>
        new URL(req.url).pathname.startsWith('/api/people')
          ? new Response('<html>502 Bad Gateway</html>', {
              status: 502,
              headers: { 'Content-Type': 'text/html' },
            })
          : undefined,
    })

    expect(await app.findByRole('alert')).toHaveTextContent(
      /server isn.t responding/i,
    )
    expect(
      app.queryByRole('button', { name: /session expired/i }),
    ).not.toBeInTheDocument()
  })

  it('signs in again through Pangolin when tapped', async () => {
    const signIn = vi.spyOn(browser, 'signIn').mockImplementation(() => {})
    const app = renderApp({ intercept: () => loginPage() })

    await app.user.click(
      await app.findByRole('button', { name: /session expired/i }),
    )

    expect(signIn).toHaveBeenCalledOnce()
  })

  it('does not show the banner while signed in', async () => {
    const app = renderApp()

    await app.findByText('Test User')

    expect(
      app.queryByRole('button', { name: /session expired/i }),
    ).not.toBeInTheDocument()
  })
})
