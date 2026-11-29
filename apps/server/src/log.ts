import { createMiddleware } from 'hono/factory'
import type { Viewer } from './identity'

export type LogEntry = {
  level: 'info' | 'warn' | 'error'
  msg: string
} & Record<string, unknown>
export type Logger = (entry: LogEntry) => void

/** One JSON object per line on stdout/stderr, for `docker logs` and log shippers. */
export const jsonLogger: Logger = (entry) => {
  const line = JSON.stringify({ time: new Date().toISOString(), ...entry })
  if (entry.level === 'error') process.stderr.write(line + '\n')
  else process.stdout.write(line + '\n')
}

export type LogEnv = {
  Variables: { requestId: string; viewer?: Viewer }
}

const VALID_REQUEST_ID = /^[\w.:-]{1,128}$/

/**
 * Logs one line per request: id, method, path (no query string, so search
 * terms stay private), status, duration and the acting user. Bodies — and so
 * quote text — are never logged.
 */
export function requestLog(log: Logger) {
  return createMiddleware<LogEnv>(async (c, next) => {
    const incoming = c.req.header('x-request-id')
    const requestId =
      incoming && VALID_REQUEST_ID.test(incoming)
        ? incoming
        : crypto.randomUUID()
    c.set('requestId', requestId)
    const started = performance.now()

    await next()

    c.header('X-Request-Id', requestId)
    // Docker polls /health every 30s; only log it when it fails.
    if (c.req.path === '/health' && c.res.ok) return
    log({
      level: 'info',
      msg: 'request',
      requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Math.round((performance.now() - started) * 10) / 10,
      userId: c.get('viewer')?.user.id ?? null,
    })
  })
}
