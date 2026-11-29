import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

describe('identity', () => {
  it('rejects API requests that did not come through Pangolin', async () => {
    const server = createTestServer()

    const res = await server.request('/api/me', { as: null })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'unauthenticated' })
  })

  it('recognises a Pangolin user and returns their profile', async () => {
    const server = createTestServer()

    const res = await server.request('/api/me', {
      as: { user: 'alice', email: 'alice@example.test', name: 'Alice A' },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      id: expect.any(String),
      displayName: 'Alice A',
      email: 'alice@example.test',
      isAdmin: false,
    })
  })

  it('keeps the same user across requests and refreshes their profile', async () => {
    const server = createTestServer()

    const first = await (
      await server.request('/api/me', { as: { user: 'alice', name: 'Alice' } })
    ).json()
    const second = await (
      await server.request('/api/me', {
        as: { user: 'alice', name: 'Alice Renamed', email: 'new@example.test' },
      })
    ).json()

    expect(second.id).toBe(first.id)
    expect(second.displayName).toBe('Alice Renamed')
    expect(second.email).toBe('new@example.test')
  })

  it('falls back to the remote user id when no name is forwarded', async () => {
    const server = createTestServer()

    const me = await (
      await server.request('/api/me', { as: { user: 'bob' } })
    ).json()

    expect(me.displayName).toBe('bob')
    expect(me.email).toBeNull()
  })

  it('marks users listed in ADMIN_REMOTE_USERS as admins', async () => {
    const server = createTestServer({ adminRemoteUsers: ['admin'] })

    const admin = await (
      await server.request('/api/me', { as: { user: 'admin' } })
    ).json()
    const member = await (
      await server.request('/api/me', { as: { user: 'member' } })
    ).json()

    expect(admin.isAdmin).toBe(true)
    expect(member.isAdmin).toBe(false)
  })

  it('matches admins regardless of letter case', async () => {
    const server = createTestServer({
      adminRemoteUsers: ['Bryan.Cordes@Example.com'],
    })

    const me = await (
      await server.request('/api/me', {
        as: { user: 'bryan.cordes@example.COM' },
      })
    ).json()

    expect(me.isAdmin).toBe(true)
  })

  it('serves the health check without identity', async () => {
    const server = createTestServer()

    const res = await server.request('/health', { as: null })

    expect(res.status).toBe(200)
  })

  it('returns a JSON 404 for unknown API routes', async () => {
    const server = createTestServer()

    const res = await server.request('/api/nope')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'not_found' })
  })
})

describe('dev fake user', () => {
  it('injects the configured identity when no headers are present', async () => {
    const server = createTestServer({
      devFakeUser: { user: 'dev', name: 'Dev User' },
    })

    const me = await (await server.request('/api/me', { as: null })).json()

    expect(me.displayName).toBe('Dev User')
  })
})
