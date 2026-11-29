import { sql, type SQL } from 'drizzle-orm'
import { quotes } from './db/schema'

/**
 * Turn free text into a safe FTS5 query: every word must match as a prefix.
 * Each word is quoted (with embedded quotes doubled) so FTS operators and
 * punctuation in user input are treated as plain text. Returns null when the
 * input has no searchable words.
 */
export function toFtsQuery(input: string): string | null {
  const terms = input
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
    .map((word) => `"${word.replaceAll('"', '""')}"*`)
  return terms.length > 0 ? terms.join(' ') : null
}

/**
 * A condition matching quotes whose text or context matches the search.
 * A blank search filters nothing; one with no searchable words (just
 * punctuation) matches nothing, rather than silently showing everything.
 */
export function matchesSearch(input: string): SQL | undefined {
  if (!input.trim()) return undefined
  const query = toFtsQuery(input)
  if (!query) return sql`0`
  return sql`${quotes.id} IN (SELECT quote_id FROM quotes_fts WHERE quotes_fts MATCH ${query})`
}
