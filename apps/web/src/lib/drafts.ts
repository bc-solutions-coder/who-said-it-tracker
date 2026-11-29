import { useState } from 'react'

const PREFIX = 'quotable:draft:'
export const quoteDraftKey = {
  create: 'quote:new',
  edit: (quoteId: string) => `quote:edit:${quoteId}`,
}

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

interface Stored<T> {
  savedAt: number
  values: T
}

function read<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return undefined
    const stored = JSON.parse(raw) as Stored<T>
    if (Date.now() - stored.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(PREFIX + key)
      return undefined
    }
    return stored.values
  } catch {
    return undefined
  }
}

/**
 * A form draft kept in localStorage under `key`. `restored` is the draft that
 * existed when the form opened (if any). Pass `pristine` to `save` so a form
 * edited back to its starting values doesn't leave a draft behind.
 */
export function useDraft<T>(key: string) {
  const [restored] = useState(() => read<T>(key))

  return {
    restored,
    save(values: T, pristine: T) {
      try {
        if (JSON.stringify(values) === JSON.stringify(pristine)) {
          localStorage.removeItem(PREFIX + key)
        } else {
          const stored: Stored<T> = { savedAt: Date.now(), values }
          localStorage.setItem(PREFIX + key, JSON.stringify(stored))
        }
      } catch {
        // Storage full or unavailable: drafts are best-effort.
      }
    },
    clear: () => clearDraft(key),
  }
}

export function clearDraft(key: string) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // Storage unavailable: nothing to clear.
  }
}
