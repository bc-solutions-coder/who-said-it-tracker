import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { LabelColor, LabelRef } from '@quotable/shared'
import type { CSSProperties } from 'react'
import { labelsQuery } from '../lib/queries'

/** Inline style that points .marker / .swatch at a label's colour. */
export function markerStyle(color: LabelColor) {
  return { '--marker': `var(--color-label-${color})` } as CSSProperties
}

/** Toggle buttons for marking a quote with any number of labels. */
export function LabelPicker({
  value,
  onChange,
}: {
  value: LabelColor[]
  onChange: (colors: LabelColor[]) => void
}) {
  const labels = useQuery(labelsQuery)

  function toggle(color: LabelColor) {
    onChange(
      value.includes(color)
        ? value.filter((c) => c !== color)
        : [...value, color],
    )
  }

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">
        Labels <span className="font-normal text-stone-500">(optional)</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {labels.data?.map((label) => {
          const on = value.includes(label.color)
          return (
            <button
              key={label.color}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(label.color)}
              style={markerStyle(label.color)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-sm border-2 px-3 text-sm font-semibold transition-[transform,background-color,border-color] duration-150 active:scale-95 ${
                on
                  ? 'swatch -rotate-1 border-stone-900 text-stone-950 shadow-[2px_2px_0_var(--color-stone-900)] dark:border-stone-100 dark:shadow-[2px_2px_0_var(--color-stone-100)]'
                  : 'border-dashed border-stone-300 text-stone-700 hover:border-stone-500 dark:border-stone-700 dark:text-stone-300'
              }`}
            >
              <span
                aria-hidden
                className={`size-3 shrink-0 rounded-full ${on ? 'bg-stone-950/80' : 'swatch'}`}
              />
              {label.name}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** A quote's labels as highlighter swipes, each linking to the filtered feed. */
export function LabelChips({ labels }: { labels: LabelRef[] }) {
  if (labels.length === 0) return null
  return (
    <ul aria-label="Labels" className="flex flex-wrap gap-x-3 gap-y-1">
      {labels.map((label) => (
        <li key={label.color}>
          <Link
            to="/"
            search={{ labels: [label.color] }}
            style={markerStyle(label.color)}
            className="marker kicker inline-block px-0.5 font-medium text-stone-800 hover:text-stone-950 dark:text-stone-200 dark:hover:text-stone-50"
          >
            {label.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * The feed's row of label filters: "All" plus one toggle per colour. Any
 * number can be on; the feed shows quotes with any of them.
 */
export function LabelFilter({
  value,
  onChange,
}: {
  value: LabelColor[]
  onChange: (colors: LabelColor[]) => void
}) {
  const labels = useQuery(labelsQuery)
  const base =
    'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap transition-colors'
  const idle =
    'border-stone-300 text-stone-600 hover:border-stone-500 dark:border-stone-700 dark:text-stone-400'
  const active =
    'border-stone-900 bg-stone-900 text-stone-50 dark:border-stone-100 dark:bg-stone-100 dark:text-stone-950'

  return (
    <div
      role="group"
      aria-label="Filter by label"
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
    >
      <button
        type="button"
        aria-pressed={value.length === 0}
        onClick={() => onChange([])}
        className={`${base} ${value.length === 0 ? active : idle}`}
      >
        All
      </button>
      {labels.data?.map((label) => {
        const on = value.includes(label.color)
        return (
          <button
            key={label.color}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(
                on
                  ? value.filter((c) => c !== label.color)
                  : [...value, label.color],
              )
            }
            style={markerStyle(label.color)}
            className={`${base} ${on ? active : idle}`}
          >
            <span
              aria-hidden
              className={`swatch size-3 rounded-full ${on ? 'ring-2 ring-stone-50 dark:ring-stone-950' : ''}`}
            />
            {label.name}
          </button>
        )
      })}
    </div>
  )
}
