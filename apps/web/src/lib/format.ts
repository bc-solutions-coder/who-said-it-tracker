const dateFmt = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
const relFmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** A calendar date like 2026-06-01 → "June 1, 2026". */
export function formatDay(isoDate: string): string {
  return dateFmt.format(new Date(`${isoDate}T00:00:00Z`))
}

/** A timestamp → "3 days ago" style, falling back to a date after a month. */
export function formatAgo(iso: string, nowMs: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - nowMs) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return 'just now'
  if (abs < 3600) return relFmt.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relFmt.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86400 * 30) return relFmt.format(Math.round(seconds / 86400), 'day')
  return formatDay(iso.slice(0, 10))
}
