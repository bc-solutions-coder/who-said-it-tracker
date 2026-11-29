import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createTestServer,
  defaultTestUser,
  identityHeaders,
  type TestIdentity,
  type TestServer,
} from '@quotable/server/testing'
import { vi } from 'vitest'
import { App, createAppQueryClient, createAppRouter } from '../src/app'

export interface RenderAppOptions {
  path?: string
  as?: TestIdentity
  server?: TestServer
  /** Intercept a request before it reaches the server (e.g. to fake Pangolin's login page). */
  intercept?: (request: Request) => Response | Promise<Response> | undefined
}

/**
 * Renders the whole app with fetch routed straight into the real,
 * in-process server, as the given Pangolin identity.
 */
export function renderApp(options: RenderAppOptions = {}) {
  const server = options.server ?? createTestServer()
  let identity = options.as ?? defaultTestUser

  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(
        new URL(
          String(input instanceof Request ? input.url : input),
          'http://localhost',
        ),
        init,
      )
      const intercepted = options.intercept?.(request)
      if (intercepted) return intercepted
      for (const [k, v] of Object.entries(identityHeaders(identity))) {
        request.headers.set(k, v)
      }
      return server.app.fetch(request)
    },
  )

  const queryClient = createAppQueryClient({ retry: false })
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [options.path ?? '/'] }),
  })
  const result = render(<App router={router} queryClient={queryClient} />)

  return {
    ...result,
    server,
    router,
    queryClient,
    user: userEvent.setup(),
    signInAs(next: TestIdentity) {
      identity = next
    },
  }
}
