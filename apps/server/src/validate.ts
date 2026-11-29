import type { Context } from 'hono'
import type { z } from 'zod'
import { ApiError } from './http'

function invalid(error: z.ZodError) {
  return new ApiError(400, 'invalid_request', {
    issues: error.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    })),
  })
}

export async function parseBody<S extends z.ZodType>(
  c: Context,
  schema: S,
): Promise<z.output<S>> {
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw new ApiError(400, 'invalid_json')
  }
  const result = schema.safeParse(raw)
  if (!result.success) throw invalid(result.error)
  return result.data
}

export function parseQuery<S extends z.ZodType>(
  c: Context,
  schema: S,
): z.output<S> {
  const result = schema.safeParse(c.req.query())
  if (!result.success) throw invalid(result.error)
  return result.data
}
