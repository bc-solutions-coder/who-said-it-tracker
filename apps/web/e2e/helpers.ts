import type { APIRequestContext, Page } from '@playwright/test'

/** Seed a quote through the API (as the e2e identity). */
export async function seedQuote(request: APIRequestContext, text: string) {
  const name = `Person ${Math.random().toString(36).slice(2, 8)}`
  const person = await (
    await request.post('/api/people', { data: { name } })
  ).json()
  const quote = await (
    await request.post('/api/quotes', { data: { personId: person.id, text } })
  ).json()
  return { person, quote }
}

/** Wait until a service worker controls the page (reloading once if needed). */
export async function waitForServiceWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) {
    await page.reload()
    await page.evaluate(() => navigator.serviceWorker.ready)
  }
}
