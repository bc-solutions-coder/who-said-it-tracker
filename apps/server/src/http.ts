import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

export class ApiError extends HTTPException {
  constructor(
    status: ContentfulStatusCode,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(status, { message: code })
  }
}

export const unauthenticated = () => new ApiError(401, 'unauthenticated')
export const forbidden = () => new ApiError(403, 'forbidden')
export const notFound = () => new ApiError(404, 'not_found')

export function errorBody(code: string, details?: unknown) {
  return details === undefined ? { error: code } : { error: code, details }
}

export function handleError(err: Error, c: Context) {
  if (err instanceof ApiError) {
    return c.json(errorBody(err.code, err.details), err.status)
  }
  if (err instanceof HTTPException) {
    return c.json(errorBody(err.message || 'error'), err.status)
  }
  console.error(err)
  return c.json(errorBody('internal_error'), 500)
}
