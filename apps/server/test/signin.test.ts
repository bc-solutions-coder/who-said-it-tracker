import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

describe('/signin', () => {
  it('redirects back to the page the user was on', async () => {
    const server = createTestServer()

    const res = await server.request(
      `/signin?next=${encodeURIComponent('/quotes/abc?x=1')}`,
    )

    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('/quotes/abc?x=1')
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', ''])(
    'refuses to redirect off-site (%j)',
    async (next) => {
      const server = createTestServer()

      const res = await server.request(
        `/signin?next=${encodeURIComponent(next)}`,
      )

      expect(res.headers.get('location')).toBe('/')
    },
  )
})
