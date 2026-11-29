export const TAG_MAX = 40
export const TAGS_PER_QUOTE_MAX = 10

/**
 * Canonical tag form: lowercase, no leading '#', words joined by '-',
 * only letters, digits and '-'. Returns null when nothing usable is left.
 */
export function normalizeTag(raw: string): string | null {
  const tag = raw
    .trim()
    .toLocaleLowerCase()
    .replace(/^#+/, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TAG_MAX)
    .replace(/-+$/, '')
  return tag || null
}

/** Normalise a list of raw tags, dropping empties and duplicates. */
export function normalizeTags(raw: readonly string[]): string[] {
  const out = new Set<string>()
  for (const r of raw) {
    const tag = normalizeTag(r)
    if (tag) out.add(tag)
  }
  return [...out]
}
