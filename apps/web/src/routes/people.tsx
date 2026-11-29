import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import type { Person } from '@quotable/shared'
import { useState, type FormEvent } from 'react'
import { Button, inputClass, Spinner } from '../components/ui'
import { ApiRequestError } from '../lib/api'
import { fieldErrorsFrom, messageFor } from '../lib/errors'
import {
  meQuery,
  peopleQuery,
  personQuery,
  useMergePerson,
  usersQuery,
  useUpdatePerson,
} from '../lib/queries'
import { QuoteList } from './feed'

export function PeoplePage() {
  const people = useQuery(peopleQuery)

  if (people.isPending) return <Spinner label="Loading people" />
  if (people.isError) return <p role="alert">{messageFor(people.error)}</p>

  return (
    <div>
      <h1 className="mb-6 font-serif text-5xl leading-none tracking-tight">
        People
      </h1>
      {people.data.length === 0 ? (
        <p className="py-8 text-center text-stone-500">
          Nobody has been quoted yet.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 overflow-hidden rounded-sm border-2 border-stone-900 bg-[#fffaf0] shadow-[4px_4px_0_var(--color-stone-900)] dark:divide-stone-800 dark:border-stone-100 dark:bg-stone-900 dark:shadow-[4px_4px_0_var(--color-stone-100)]">
          {people.data.map((person) => (
            <li key={person.id}>
              <Link
                to="/people/$personId"
                params={{ personId: person.id }}
                className="flex items-center justify-between px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-800"
              >
                <span className="font-medium">{person.name}</span>
                <span className="text-sm text-stone-500 tabular-nums">
                  {person.quoteCount}
                  <span className="sr-only"> quotes</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function PersonPage() {
  const { personId } = useParams({ from: '/people/$personId' })
  const person = useQuery(personQuery(personId))
  const me = useQuery(meQuery)

  if (person.isPending) return <Spinner />
  if (person.isError) {
    const missing =
      person.error instanceof ApiRequestError && person.error.status === 404
    return (
      <p role="alert" className="py-12 text-center text-stone-500">
        {missing ? 'Person not found.' : messageFor(person.error)}
      </p>
    )
  }

  const p = person.data
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-5xl leading-none tracking-tight">
          {p.name}
        </h1>
        <p className="text-sm text-stone-500">
          {p.quoteCount} {p.quoteCount === 1 ? 'quote' : 'quotes'}
          {p.user && ` · linked to ${p.user.displayName}`}
        </p>
      </div>
      {me.data?.isAdmin && <AdminPersonControls person={p} />}
      <QuoteList
        filters={{ personId: p.id }}
        empty={
          <p className="py-8 text-center text-stone-500">No quotes yet.</p>
        }
      />
    </div>
  )
}

function AdminPersonControls({ person }: { person: Person }) {
  return (
    <details
      className="rounded-sm border-2 border-dashed border-stone-400 p-4 dark:border-stone-600"
      open
    >
      <summary className="cursor-pointer text-sm font-semibold text-stone-500">
        Admin
      </summary>
      <div className="mt-3 space-y-4">
        <RenamePerson key={person.name} person={person} />
        <LinkPerson person={person} />
        <MergePerson person={person} />
      </div>
    </details>
  )
}

function RenamePerson({ person }: { person: Person }) {
  const update = useUpdatePerson(person.id)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(person.name)

  if (!editing) {
    return (
      <Button variant="secondary" onClick={() => setEditing(true)}>
        Rename
      </Button>
    )
  }

  const collision =
    update.error instanceof ApiRequestError &&
    update.error.code === 'person_exists'
  const error = collision
    ? `There's already someone called ${name.trim()}. Merge them instead.`
    : (fieldErrorsFrom(update.error).name ??
      (update.isError ? messageFor(update.error) : undefined))

  function submit(e: FormEvent) {
    e.preventDefault()
    update.mutate({ name }, { onSuccess: () => setEditing(false) })
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <label htmlFor="person-name" className="block text-sm font-semibold">
        Name
      </label>
      <input
        id="person-name"
        className={inputClass}
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-invalid={error ? true : undefined}
      />
      {error && (
        <p role="alert" className="text-sm text-amber-600 dark:text-amber-400">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={update.isPending}>
          Save name
        </Button>
        <Button variant="secondary" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function LinkPerson({ person }: { person: Person }) {
  const users = useQuery(usersQuery)
  const update = useUpdatePerson(person.id)

  return (
    <div>
      <label htmlFor="person-user" className="mb-1 block text-sm font-semibold">
        Linked account
      </label>
      <select
        id="person-user"
        className={inputClass}
        value={person.user?.id ?? ''}
        disabled={update.isPending}
        onChange={(e) => update.mutate({ userId: e.target.value || null })}
      >
        <option value="">Not linked</option>
        {users.data?.map((u) => (
          <option key={u.id} value={u.id}>
            {u.displayName}
          </option>
        ))}
      </select>
      {update.isError && (
        <p
          role="alert"
          className="mt-1 text-sm text-amber-600 dark:text-amber-400"
        >
          {messageFor(update.error)}
        </p>
      )}
    </div>
  )
}

function MergePerson({ person }: { person: Person }) {
  const people = useQuery(peopleQuery)
  const merge = useMergePerson(person.id)
  const navigate = useNavigate()
  const [intoId, setIntoId] = useState('')
  const [confirming, setConfirming] = useState(false)
  const others = people.data?.filter((p) => p.id !== person.id) ?? []
  const target = others.find((p) => p.id === intoId)

  return (
    <div>
      <label
        htmlFor="person-merge"
        className="mb-1 block text-sm font-semibold"
      >
        Merge into
      </label>
      <div className="flex gap-2">
        <select
          id="person-merge"
          className={inputClass}
          value={intoId}
          onChange={(e) => {
            setIntoId(e.target.value)
            setConfirming(false)
          }}
        >
          <option value="">Choose a person…</option>
          {others.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          disabled={!target}
          onClick={() => setConfirming(true)}
        >
          Merge
        </Button>
      </div>
      {confirming && target && (
        <div
          role="alertdialog"
          aria-labelledby="confirm-merge"
          className="mt-2 rounded-sm border-2 border-dashed border-amber-500 bg-amber-50 p-3 dark:bg-amber-950/40"
        >
          <p id="confirm-merge" className="mb-2 text-sm">
            Move all of {person.name}'s quotes to {target.name} and remove{' '}
            {person.name}? This can't be undone.
          </p>
          <div className="flex gap-2">
            <Button
              variant="danger"
              disabled={merge.isPending}
              onClick={() =>
                merge.mutate(
                  { intoId: target.id },
                  {
                    onSuccess: () =>
                      void navigate({
                        to: '/people/$personId',
                        params: { personId: target.id },
                        replace: true,
                      }),
                  },
                )
              }
            >
              Yes, merge
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {merge.isError && (
        <p
          role="alert"
          className="mt-1 text-sm text-amber-600 dark:text-amber-400"
        >
          {messageFor(merge.error)}
        </p>
      )}
    </div>
  )
}
