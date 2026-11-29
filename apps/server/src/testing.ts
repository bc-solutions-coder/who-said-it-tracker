import type { CreateQuoteInput, Person, Quote } from '@quotable/shared'
import { createApp } from './app'
import type { Config } from './config'
import { openDb } from './db/client'
import type { LogEntry } from './log'

export interface TestIdentity {
  user: string
  email?: string
  name?: string
}

export interface TestRequestInit extends Omit<RequestInit, 'body'> {
  /** Identity Pangolin would forward. `null` sends no identity headers. */
  as?: TestIdentity | null
  /** JSON body; serialised automatically. */
  json?: unknown
}

export const defaultTestUser: TestIdentity = {
  user: 'tester',
  name: 'Test User',
  email: 'tester@example.test',
}

export function identityHeaders(identity: TestIdentity | null) {
  const headers: Record<string, string> = {}
  if (!identity) return headers
  headers['Remote-User'] = identity.user
  if (identity.email) headers['Remote-Email'] = identity.email
  if (identity.name) headers['Remote-Name'] = identity.name
  return headers
}

/** The app over a fresh in-memory database, as Pangolin would see it. */
export function createTestServer(config: Partial<Config> = {}) {
  const db = openDb(':memory:')
  /** Everything the app logged, in order. */
  const logs: LogEntry[] = []
  const app = createApp({
    db,
    config: { adminRemoteUsers: [], ...config },
    log: (entry) => logs.push(entry),
  })

  function request(path: string, init: TestRequestInit = {}) {
    const { as = defaultTestUser, json, headers, ...rest } = init
    const merged = new Headers(headers)
    for (const [k, v] of Object.entries(identityHeaders(as))) merged.set(k, v)
    let body: string | undefined
    if (json !== undefined) {
      merged.set('Content-Type', 'application/json')
      body = JSON.stringify(json)
    }
    return app.request(path, { ...rest, headers: merged, body })
  }

  async function expectJson<T>(res: Response, status: number): Promise<T> {
    if (res.status !== status) {
      throw new Error(
        `Expected ${status}, got ${res.status}: ${await res.text()}`,
      )
    }
    return res.json() as Promise<T>
  }

  /** Seed helpers that go through the public API. */
  async function createPerson(
    name: string,
    as?: TestIdentity,
  ): Promise<Person> {
    return expectJson(
      await request('/api/people', { method: 'POST', json: { name }, as }),
      201,
    )
  }

  async function createQuote(
    input: CreateQuoteInput,
    as?: TestIdentity,
  ): Promise<Quote> {
    return expectJson(
      await request('/api/quotes', { method: 'POST', json: input, as }),
      201,
    )
  }

  return { app, db, logs, request, createPerson, createQuote }
}

export type TestServer = ReturnType<typeof createTestServer>
