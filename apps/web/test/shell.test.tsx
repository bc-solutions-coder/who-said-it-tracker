import { describe, expect, it } from 'vitest'
import { renderApp } from './harness'

describe('app shell', () => {
  it('shows who is signed in', async () => {
    const app = renderApp({ as: { user: 'alice', name: 'Alice A' } })

    expect(await app.findByText('Alice A')).toBeInTheDocument()
  })
})
