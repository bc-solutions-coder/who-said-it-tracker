import { ApiRequestError } from './api'

export type FieldErrors = Partial<Record<string, string>>

/** Map a 400 response's validation issues onto form field names. */
export function fieldErrorsFrom(error: unknown): FieldErrors {
  if (!(error instanceof ApiRequestError) || error.code !== 'invalid_request') {
    return {}
  }
  const issues =
    (error.details as { issues?: { path: string; message: string }[] })
      ?.issues ?? []
  const out: FieldErrors = {}
  for (const issue of issues) out[issue.path] ??= issue.message
  return out
}

export function messageFor(error: unknown): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case 'invalid_request':
        return 'Please fix the highlighted fields.'
      case 'forbidden':
        return "You don't have permission to do that."
      case 'not_found':
        return 'That no longer exists.'
      case 'unavailable':
        return "The server isn't responding. Try again in a moment."
    }
  }
  if (error instanceof TypeError)
    return "Couldn't reach the server. Are you offline?"
  return 'Something went wrong. Please try again.'
}
