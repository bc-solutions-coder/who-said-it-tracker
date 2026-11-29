import { expect, test } from '@playwright/test'
import { seedQuote, waitForServiceWorker } from './helpers'

test('reads cached quotes offline, and keeps drafts with saving disabled', async ({
  page,
  context,
  request,
}) => {
  const text = `Offline smoke ${Date.now()}`
  await seedQuote(request, text)

  await page.goto('/')
  await expect(page.getByText(text)).toBeVisible()
  await waitForServiceWorker(page)
  await expect(page.getByText(text)).toBeVisible()

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByText(/you.re offline/i)).toBeVisible()
  await expect(page.getByText(text)).toBeVisible()

  await page.getByRole('link', { name: 'Add quote' }).click()
  await page.getByLabel(/what did they say/i).fill('Typed on the train')
  await expect(page.getByRole('button', { name: /save quote/i })).toBeDisabled()

  await page.reload()
  await expect(page.getByText(/draft restored/i)).toBeVisible()
  await expect(page.getByLabel(/what did they say/i)).toHaveValue(
    'Typed on the train',
  )

  await context.setOffline(false)
  await expect(page.getByRole('button', { name: /save quote/i })).toBeEnabled()
})
