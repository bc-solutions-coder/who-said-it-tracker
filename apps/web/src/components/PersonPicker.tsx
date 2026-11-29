import { useQuery } from '@tanstack/react-query'
import { personNameKey, type PersonRef } from '@quotable/shared'
import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import { ApiRequestError } from '../lib/api'
import { messageFor } from '../lib/errors'
import { peopleQuery, useCreatePerson } from '../lib/queries'
import { inputClass } from './ui'

type Option =
  | { kind: 'person'; person: PersonRef }
  | { kind: 'create'; name: string }

export function PersonPicker(props: {
  value: PersonRef | null
  onChange: (person: PersonRef | null) => void
  error?: string | undefined
  label?: string
}) {
  const id = useId()
  const people = useQuery(peopleQuery)
  const createPerson = useCreatePerson()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const options = useMemo<Option[]>(() => {
    const key = personNameKey(query)
    const all = people.data ?? []
    const matches = all
      .filter((p) => personNameKey(p.name).includes(key))
      .slice(0, 8)
      .map((p): Option => ({ kind: 'person', person: p }))
    const exact = all.some((p) => personNameKey(p.name) === key)
    if (key && !exact) matches.push({ kind: 'create', name: query.trim() })
    return matches
  }, [people.data, query])

  async function choose(option: Option) {
    if (option.kind === 'person') {
      props.onChange({ id: option.person.id, name: option.person.name })
    } else {
      try {
        const person = await createPerson.mutateAsync({ name: option.name })
        props.onChange({ id: person.id, name: person.name })
      } catch (err) {
        // Someone else created them meanwhile: use the existing person.
        if (err instanceof ApiRequestError && err.status === 409) {
          const existing = (err.details as { person?: PersonRef })?.person
          if (existing) props.onChange(existing)
        }
        return
      }
    }
    setQuery('')
    setOpen(false)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && open && options[active]) {
      e.preventDefault()
      void choose(options[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const label = props.label ?? 'Who said it?'
  const errorId = `${id}-error`

  if (props.value) {
    return (
      <div>
        <span className="mb-1 block text-sm font-semibold">{label}</span>
        <div className="flex items-center justify-between rounded-sm border-2 border-stone-900 bg-highlight/60 px-3 py-2 dark:border-amber-500 dark:bg-amber-950/40">
          <span className="font-semibold">{props.value.name}</span>
          <button
            type="button"
            className="text-sm text-amber-700 underline dark:text-amber-400"
            onClick={() => props.onChange(null)}
          >
            Change
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls={`${id}-listbox`}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errorId : undefined}
        autoComplete="off"
        placeholder="Start typing a name"
        className={inputClass}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      {open && options.length > 0 && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-sm border-2 border-stone-900 bg-[#fffaf0] py-1 shadow-[4px_4px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-stone-900 dark:shadow-[4px_4px_0_var(--color-stone-100)]"
        >
          {options.map((option, i) => (
            <li
              key={option.kind === 'person' ? option.person.id : 'create'}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`cursor-pointer px-3 py-2.5 ${i === active ? 'bg-amber-100 dark:bg-amber-900/40' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => void choose(option)}
            >
              {option.kind === 'person' ? (
                option.person.name
              ) : (
                <span className="font-semibold">Add "{option.name}"</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {createPerson.isError &&
        !(
          createPerson.error instanceof ApiRequestError &&
          createPerson.error.status === 409
        ) && (
          <p className="mt-1 text-sm text-amber-600 dark:text-amber-400">
            {messageFor(createPerson.error)}
          </p>
        )}
      <p
        id={errorId}
        className="mt-1 text-sm text-amber-600 dark:text-amber-400"
        hidden={!props.error}
      >
        {props.error}
      </p>
    </div>
  )
}
