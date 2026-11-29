import type { z } from 'zod'

/** Pangolin's session lapsed: the API answered with a login redirect/page instead of JSON. */
export class SessionExpiredError extends Error {
  constructor() {
    super('Your session has expired')
    this.name = 'SessionExpiredError'
  }
}

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(code)
    this.name = 'ApiRequestError'
  }
}

type Listener = () => void
const sessionListeners = new Set<Listener>()

export function onSessionExpired(listener: Listener) {
  sessionListeners.add(listener)
  return () => {
    sessionListeners.delete(listener)
  }
}

export interface ApiOptions {
  method?: string
  json?: unknown
  signal?: AbortSignal
}

export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  options: ApiOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  let body: string | undefined
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  }

  const res = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
    credentials: 'same-origin',
    redirect: 'manual',
  })

  if (res.status === 204) return undefined as T
  const isJson = res.headers.get('content-type')?.includes('application/json')
  // A gateway/server error page (502 while the container restarts, say) is an
  // outage, not Pangolin asking the user to sign in again.
  if (!isJson && res.status >= 500) {
    throw new ApiRequestError(res.status, 'unavailable')
  }
  if (
    res.type === 'opaqueredirect' ||
    (res.status >= 300 && res.status < 400) ||
    res.status === 401 ||
    !isJson
  ) {
    for (const listener of sessionListeners) listener()
    throw new SessionExpiredError()
  }

  const data: unknown = await res.json()
  if (!res.ok) {
    const err = data as { error?: string; details?: unknown }
    throw new ApiRequestError(res.status, err.error ?? 'error', err.details)
  }
  return schema.parse(data)
}
