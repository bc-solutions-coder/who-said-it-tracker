import { z } from 'zod'

/**
 * The fixed palette of highlighter labels, in display order. Every group gets
 * all eight; only their names can change.
 */
export const LABEL_COLORS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'gray',
] as const
export type LabelColor = (typeof LABEL_COLORS)[number]

export const DEFAULT_LABEL_NAMES: Record<LabelColor, string> = {
  red: 'Savage',
  orange: 'Unhinged',
  yellow: 'Iconic',
  green: 'Deep thoughts',
  blue: 'Wholesome',
  purple: 'Out of context',
  pink: 'Dramatic',
  gray: 'Dad joke',
}

export const LABEL_NAME_MAX = 30

export const labelColorSchema = z.enum(LABEL_COLORS)

/** Sort colours into palette order, dropping duplicates. */
export function sortLabelColors(colors: readonly LabelColor[]): LabelColor[] {
  const set = new Set(colors)
  return LABEL_COLORS.filter((c) => set.has(c))
}
