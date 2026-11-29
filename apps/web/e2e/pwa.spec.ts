import { expect, test } from '@playwright/test'
import { waitForServiceWorker } from './helpers'

test('registers a service worker', async ({ page }) => {
  await page.goto('/')

  const scope = await page.evaluate(
    async () => (await navigator.serviceWorker.ready).scope,
  )

  expect(new URL(scope).pathname).toBe('/')
})

test('has an installable manifest', async ({ page, request }) => {
  await page.goto('/')
  const link = page.locator('link[rel="manifest"]')
  await expect(link).toHaveAttribute('crossorigin', 'use-credentials')

  const manifest = await (
    await request.get((await link.getAttribute('href'))!)
  ).json()

  expect(manifest).toMatchObject({
    name: 'Who Said It',
    display: 'standalone',
    start_url: '/',
    theme_color: expect.stringMatching(/^#/),
  })
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(
    manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable'),
  ).toBe(true)
  for (const icon of manifest.icons) {
    const res = await request.get(`/${icon.src}`)
    expect(res.ok(), icon.src).toBe(true)
    expect(res.headers()['content-type']).toContain('image/png')
  }
})

test('loads the app shell offline after the first visit', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await waitForServiceWorker(page)

  await context.setOffline(true)
  await page.goto('/people')

  await expect(page.getByRole('link', { name: 'Who Said It' })).toBeVisible()
})

test('shows the session-expired banner when the API returns a login page', async ({
  page,
  context,
}) => {
  await context.route('**/api/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><title>Sign in</title><form>Pangolin</form>',
    }),
  )

  await page.goto('/')

  await expect(
    page.getByRole('button', { name: /session expired/i }),
  ).toBeVisible()
})
