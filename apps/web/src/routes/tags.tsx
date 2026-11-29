import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { LABEL_NAME_MAX, type LabelColor } from '@quotable/shared'
import { useState, type FormEvent } from 'react'
import { markerStyle } from '../components/Labels'
import { Button, FieldError, inputClass, Spinner } from '../components/ui'
import { fieldErrorsFrom, messageFor } from '../lib/errors'
import { labelsQuery, meQuery, tagsQuery, useRenameLabel } from '../lib/queries'
import { QuoteList } from './feed'

export function TagsPage() {
  const tags = useQuery(tagsQuery())

  return (
    <div className="space-y-10">
      <LabelsSection />
      <section>
        <h1 className="mb-6 font-serif text-5xl leading-none tracking-tight">
          Tags
        </h1>
        {tags.isPending ? (
          <Spinner label="Loading tags" />
        ) : tags.isError ? (
          <p role="alert">{messageFor(tags.error)}</p>
        ) : tags.data.length === 0 ? (
          <p className="py-8 text-center text-stone-500">
            No tags yet. Add some when you save a quote.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {tags.data.map((tag) => (
              <li key={tag.name}>
                <Link
                  to="/tags/$tag"
                  params={{ tag: tag.name }}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-2 hover:border-amber-500 dark:border-stone-800 dark:bg-stone-900"
                >
                  <span>#{tag.name}</span>
                  <span className="rounded-full bg-stone-100 px-2 text-sm text-stone-500 dark:bg-stone-800">
                    {tag.quoteCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function LabelsSection() {
  const labels = useQuery(labelsQuery)
  const me = useQuery(meQuery)
  const [editing, setEditing] = useState<LabelColor | null>(null)

  return (
    <section>
      <h1 className="font-serif text-5xl leading-none tracking-tight">
        Labels
      </h1>
      <p className="kicker mt-2 mb-5 text-stone-500">
        Highlighters for marking quotes.{' '}
        {me.data?.isAdmin ? 'Rename them to suit the group.' : ''}
      </p>
      {labels.isError ? (
        <p role="alert">{messageFor(labels.error)}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {labels.data?.map((label) => (
            <li
              key={label.color}
              style={markerStyle(label.color)}
              className="flex min-h-12 items-center gap-3 border-b border-dashed border-stone-300 dark:border-stone-700"
            >
              <span
                aria-hidden
                className="swatch size-5 shrink-0 -rotate-6 rounded-[3px] shadow-[1px_1px_0_var(--color-stone-900)]"
              />
              {editing === label.color ? (
                <RenameLabel
                  color={label.color}
                  name={label.name}
                  onDone={() => setEditing(null)}
                />
              ) : (
                <>
                  <Link
                    to="/"
                    search={{ labels: [label.color] }}
                    className="flex min-w-0 flex-1 items-baseline gap-2 py-2"
                  >
                    <span className="marker truncate text-lg font-semibold">
                      {label.name}
                    </span>
                    <span className="kicker text-stone-500">
                      {label.quoteCount}
                    </span>
                  </Link>
                  {me.data?.isAdmin && (
                    <button
                      type="button"
                      aria-label={`Rename ${label.name}`}
                      onClick={() => setEditing(label.color)}
                      className="kicker min-h-11 px-2 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
                    >
                      Rename
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RenameLabel(props: {
  color: LabelColor
  name: string
  onDone: () => void
}) {
  const rename = useRenameLabel()
  const [name, setName] = useState(props.name)
  const error = fieldErrorsFrom(rename.error).name

  function submit(e: FormEvent) {
    e.preventDefault()
    if (name.trim() === props.name) return props.onDone()
    rename.mutate({ color: props.color, name }, { onSuccess: props.onDone })
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-1 py-1.5">
      <div className="flex items-center gap-2">
        <input
          autoFocus
          aria-label={`Name for ${props.color} label`}
          maxLength={LABEL_NAME_MAX}
          className={`${inputClass} py-1.5`}
          value={name}
          aria-invalid={error ? true : undefined}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') props.onDone()
          }}
        />
        <Button type="submit" disabled={rename.isPending}>
          Save
        </Button>
      </div>
      <FieldError id={`label-${props.color}-error`}>
        {error ?? (rename.isError ? messageFor(rename.error) : undefined)}
      </FieldError>
    </form>
  )
}

export function TagPage() {
  const { tag } = useParams({ from: '/tags/$tag' })
  return (
    <div>
      <h1 className="mb-6 font-serif text-5xl leading-none tracking-tight">
        #{tag}
      </h1>
      <QuoteList
        filters={{ tag }}
        empty={
          <p className="py-8 text-center text-stone-500">
            No quotes with this tag.
          </p>
        }
      />
    </div>
  )
}
