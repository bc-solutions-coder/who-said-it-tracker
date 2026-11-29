import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

describe('request logs', () => {
  it('records who did what, without the quote text', async () => {
    const server = createTestServer()
    const steve = await server.createPerson('Steve')
    server.logs.length = 0

    await server.request('/api/quotes', {
      method: 'POST',
      json: { personId: steve.id, text: 'A very secret thing' },
      headers: { 'X-Request-Id': 'req-123' },
    })

    expect(server.logs).toEqual([
      {
        level: 'info',
        msg: 'request',
        requestId: 'req-123',
        method: 'POST',
        path: '/api/quotes',
        status: 201,
        durationMs: expect.any(Number),
        userId: expect.any(String),
      },
    ])
    expect(JSON.stringify(server.logs)).not.toContain('secret')
  })

  it('logs the path without the query string (search terms stay private)', async () => {
    const server = createTestServer()

    await server.request('/api/quotes?q=embarrassing')

    expect(server.logs[0]).toMatchObject({ path: '/api/quotes', status: 200 })
    expect(JSON.stringify(server.logs)).not.toContain('embarrassing')
  })

  it('generates a request id and echoes it back', async () => {
    const server = createTestServer()

    const res = await server.request('/api/me', { as: null })

    const id = res.headers.get('x-request-id')
    expect(id).toMatch(/\S{8,}/)
    expect(server.logs[0]).toMatchObject({
      requestId: id,
      path: '/api/me',
      status: 401,
      userId: null,
    })
  })

  it('keeps healthy health checks out of the logs', async () => {
    const server = createTestServer()

    await server.request('/health')

    expect(server.logs).toEqual([])
  })

  it('logs unhandled errors as JSON with the request id', async () => {
    const server = createTestServer()
    server.app.get('/boom', () => {
      throw new Error('kaboom')
    })

    const res = await server.request('/boom')

    expect(res.status).toBe(500)
    expect(server.logs).toContainEqual(
      expect.objectContaining({
        level: 'error',
        msg: 'unhandled_error',
        requestId: res.headers.get('x-request-id'),
        error: expect.stringContaining('kaboom'),
      }),
    )
  })
})
