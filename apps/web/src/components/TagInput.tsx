import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { normalizeTag, TAGS_PER_QUOTE_MAX } from '@quotable/shared'
import { useId, useState, type KeyboardEvent } from 'react'
import { tagsQuery } from '../lib/queries'
import { inputClass } from './ui'

export function TagInput(props: {
  value: string[]
  onChange: (tags: string[]) => void
  error?: string | undefined
}) {
  const id = useId()
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const prefix = normalizeTag(draft) ?? ''
  const suggestions = useQuery({
    ...tagsQuery(prefix),
    enabled: prefix.length > 0,
    placeholderData: keepPreviousData,
  })
  const options = prefix
    ? (suggestions.data ?? [])
        .filter(
          (t) => t.name.startsWith(prefix) && !props.value.includes(t.name),
        )
        .slice(0, 6)
    : []
  const full = props.value.length >= TAGS_PER_QUOTE_MAX

  function add(raw: string) {
    const tag = normalizeTag(raw)
    if (tag && !props.value.includes(tag) && !full) {
      props.onChange([...props.value, tag])
    }
    setDraft('')
    setActive(-1)
  }

  function remove(tag: string) {
    props.onChange(props.value.filter((t) => t !== tag))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      if (!draft.trim()) return
      e.preventDefault()
      const chosen = options[active]
      add(chosen ? chosen.name : draft)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Backspace' && !draft && props.value.length > 0) {
      remove(props.value.at(-1)!)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const showList = open && options.length > 0

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        Tags <span className="font-normal text-stone-500">(optional)</span>
      </label>
      {props.value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label="Selected tags">
          {props.value.map((tag) => (
            <li
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 py-1 pr-1 pl-3 text-sm dark:bg-amber-900/40"
            >
              #{tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                className="grid size-6 place-items-center rounded-full hover:bg-amber-200 dark:hover:bg-amber-800"
                onClick={() => remove(tag)}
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
          showList && active >= 0 ? `${id}-opt-${active}` : undefined
        }
        aria-invalid={props.error ? true : undefined}
        autoComplete="off"
        enterKeyHint="enter"
        disabled={full}
        placeholder={
          full ? `Up to ${TAGS_PER_QUOTE_MAX} tags` : 'e.g. roadtrip, wedding'
        }
        className={inputClass}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          setActive(-1)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 150)
          if (draft.trim()) add(draft)
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-20 mt-1 w-full overflow-auto rounded-sm border-2 border-stone-900 bg-[#fffaf0] py-1 shadow-[4px_4px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-stone-900 dark:shadow-[4px_4px_0_var(--color-stone-100)]"
        >
          {options.map((tag, i) => (
            <li
              key={tag.name}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`flex cursor-pointer justify-between px-3 py-2.5 ${i === active ? 'bg-amber-100 dark:bg-amber-900/40' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => add(tag.name)}
            >
              <span>#{tag.name}</span>
              <span className="text-sm text-stone-500">{tag.quoteCount}</span>
            </li>
          ))}
        </ul>
      )}
      {props.error && (
        <p className="mt-1 text-sm text-amber-600 dark:text-amber-400">
          {props.error}
        </p>
      )}
    </div>
  )
}
