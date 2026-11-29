import { describe, expect, it } from 'vitest'
import { createQuoteInput, normalizeTag, TAG_MAX } from '../src'

describe('normalizeTag', () => {
  it.each([
    ['roadtrip', 'roadtrip'],
    ['  Roadtrip  ', 'roadtrip'],
    ['#wedding', 'wedding'],
    ['##wedding', 'wedding'],
    ['Road Trip', 'road-trip'],
    ['road_trip  2026', 'road-trip-2026'],
    ['bbq!!', 'bbq'],
    ['--a--b--', 'a-b'],
    ['café', 'café'],
    ['#', null],
    ['   ', null],
    ['!!!', null],
    ['x'.repeat(60), 'x'.repeat(TAG_MAX)],
  ])('%j → %j', (input, expected) => {
    expect(normalizeTag(input)).toBe(expected)
  })
})

describe('quote tags input', () => {
  const base = { personId: 'p1', text: 'hi' }

  it('normalises, drops empties and de-duplicates', () => {
    const parsed = createQuoteInput.parse({
      ...base,
      tags: ['#Wedding', 'wedding', ' ', 'Road Trip'],
    })
    expect(parsed.tags).toEqual(['wedding', 'road-trip'])
  })

  it('defaults to no tags', () => {
    expect(createQuoteInput.parse(base).tags).toEqual([])
  })

  it('rejects more than 10 tags', () => {
    const tags = Array.from({ length: 11 }, (_, i) => `t${i}`)
    expect(createQuoteInput.safeParse({ ...base, tags }).success).toBe(false)
  })
})
