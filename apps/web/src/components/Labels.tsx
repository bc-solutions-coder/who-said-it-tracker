import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { LabelColor, LabelRef } from '@quotable/shared'
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { labelsQuery } from '../lib/queries'
import { inputClass } from './ui'

/** Inline style that points .marker / .swatch at a label's colour. */
export function markerStyle(color: LabelColor) {
  return { '--marker': `var(--color-label-${color})` } as CSSProperties
}

/**
 * Multi-select combobox for labels: chosen labels show as coloured chips
 * with a remove button; the input opens a filterable list of the rest.
 */
export function LabelSelect({
  value,
  onChange,
  label,
  hideLabel = false,
  placeholder,
}: {
  value: LabelColor[]
  onChange: (colors: LabelColor[]) => void
  label: ReactNode
  hideLabel?: boolean
  placeholder: string
}) {
  const id = useId()
  const labels = useQuery(labelsQuery)
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  // Closing waits a beat so a click on an option lands first; refocusing
  // cancels it.
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const names = new Map(labels.data?.map((l) => [l.color, l.name]))
  const query = draft.trim().toLowerCase()
  const options = (labels.data ?? []).filter(
    (l) => !value.includes(l.color) && l.name.toLowerCase().includes(query),
  )

  function add(color: LabelColor) {
    onChange([...value, color])
    setDraft('')
    setActive(0)
  }

  function remove(color: LabelColor) {
    onChange(value.filter((c) => c !== color))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      const chosen = open ? options[active] : undefined
      if (chosen) {
        e.preventDefault()
        add(chosen.color)
      } else if (draft) {
        e.preventDefault()
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      remove(value.at(-1)!)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const showList = open && options.length > 0

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1 block text-sm font-semibold'}
      >
        {label}
      </label>
      <div
        className={`${inputClass} flex min-h-12 cursor-text flex-wrap items-center gap-1.5 py-1.5 focus-within:border-amber-500 focus-within:bg-[#fffaf0] dark:focus-within:bg-stone-900`}
        onClick={() => document.getElementById(id)?.focus()}
      >
        {value.length > 0 && (
          <ul aria-label="Selected labels" className="contents">
            {value.map((color) => (
              <li
                key={color}
                style={markerStyle(color)}
                className="swatch inline-flex items-center gap-0.5 rounded-sm border-2 border-stone-900 py-0.5 pr-0.5 pl-2 text-sm font-semibold text-stone-950 shadow-[2px_2px_0_var(--color-stone-900)] dark:border-stone-100 dark:shadow-[2px_2px_0_var(--color-stone-100)]"
              >
                {names.get(color) ?? color}
                <button
                  type="button"
                  aria-label={`Remove ${names.get(color) ?? color}`}
                  className="grid size-7 place-items-center rounded-sm text-base leading-none hover:bg-stone-950/15"
                  onClick={(e) => {
                    e.stopPropagation()
                    remove(color)
                  }}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={
            showList && options[active] ? `${id}-opt-${active}` : undefined
          }
          autoComplete="off"
          enterKeyHint="enter"
          placeholder={value.length ? '' : placeholder}
          className="min-w-24 flex-1 bg-transparent !outline-none placeholder:text-stone-400 placeholder:italic"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => {
            clearTimeout(closeTimer.current)
            setOpen(true)
          }}
          onBlur={() => {
            closeTimer.current = setTimeout(() => setOpen(false), 150)
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      {showList && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-multiselectable
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-sm border-2 border-stone-900 bg-[#fffaf0] py-1 shadow-[4px_4px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-stone-900 dark:shadow-[4px_4px_0_var(--color-stone-100)]"
        >
          {options.map((l, i) => (
            <li
              key={l.color}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`flex cursor-pointer items-center gap-2.5 px-3 py-2.5 ${i === active ? 'bg-amber-100 dark:bg-amber-900/40' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => add(l.color)}
            >
              <span
                aria-hidden
                style={markerStyle(l.color)}
                className="swatch size-3.5 shrink-0 rounded-full border border-stone-900/30"
              />
              {l.name}
            </li>
          ))}
        </ul>
      )}
    </div>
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
