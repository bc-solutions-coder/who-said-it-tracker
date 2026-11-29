import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { BackToTop } from '../components/BackToTop'
import { sortLabelColors } from '@quotable/shared'
import { LabelSelect } from '../components/Labels'
import { QuoteCard } from '../components/QuoteCard'
import { Button, inputClass, Spinner } from '../components/ui'
import { messageFor } from '../lib/errors'
import {
  peopleQuery,
  quotesQuery,
  tagsQuery,
  type QuoteFilters,
} from '../lib/queries'

export function QuoteList({
  filters = {},
  empty,
}: {
  filters?: QuoteFilters
  empty?: React.ReactNode
}) {
  const quotes = useInfiniteQuery(quotesQuery(filters))
  const sentinel = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = quotes

  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  if (quotes.isPending) return <Spinner label="Loading quotes" />
  if (quotes.isError) {
    return (
      <p role="alert" className="text-amber-600 dark:text-amber-400">
        {messageFor(quotes.error)}
      </p>
    )
  }

  const items = quotes.data.pages.flatMap((p) => p.items)
  if (items.length === 0) {
    return (
      empty ?? (
        <div className="py-16 text-center">
          <p
            aria-hidden
            className="font-serif text-8xl leading-none text-amber-500"
          >
            “ ”
          </p>
          <p className="mt-2 font-serif text-3xl italic">No quotes yet.</p>
          <p className="kicker mt-2 text-stone-500">
            Somebody's going to say something dumb soon.
          </p>
          <Link
            to="/quotes/new"
            className="highlight mt-5 inline-block text-lg font-bold"
          >
            Add the first one
          </Link>
        </div>
      )
    )
  }

  return (
    <div className="space-y-7 pt-2">
      {items.map((quote) => (
        <QuoteCard key={quote.id} quote={quote} />
      ))}
      <div ref={sentinel} />
      {hasNextPage && (
        <Button
          variant="secondary"
          className="w-full"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? 'Loading…' : 'Load more'}
        </Button>
      )}
    </div>
  )
}

export function FeedPage() {
  const search = useSearch({ from: '/' })
  const filters: QuoteFilters = {
    q: search.q,
    personId: search.personId,
    tag: search.tag,
    labels: search.labels,
  }
  const filtered = Object.values(filters).some(Boolean)

  return (
    <div className="space-y-4">
      <FeedFilters />
      <QuoteList
        filters={filters}
        empty={filtered ? <NoMatches /> : undefined}
      />
      <BackToTop />
    </div>
  )
}

function NoMatches() {
  const navigate = useNavigate()
  return (
    <div className="py-12 text-center text-stone-500">
      <p className="font-serif text-2xl text-stone-700 italic dark:text-stone-300">
        No quotes match.
      </p>
      <p className="kicker mt-1">Try fewer words or another filter.</p>
      <Button
        variant="secondary"
        className="mt-3"
        onClick={() => void navigate({ to: '/', search: {}, replace: true })}
      >
        Clear filters
      </Button>
    </div>
  )
}

function FeedFilters() {
  const search = useSearch({ from: '/' })
  const navigate = useNavigate()
  const people = useQuery(peopleQuery)
  const tags = useQuery(tagsQuery())
  const [text, setText] = useState(search.q ?? '')

  // Keep the box in sync when the URL changes elsewhere (e.g. "Clear filters").
  const [syncedQ, setSyncedQ] = useState(search.q)
  if (syncedQ !== search.q) {
    setSyncedQ(search.q)
    if ((text.trim() || undefined) !== search.q) setText(search.q ?? '')
  }

  useEffect(() => {
    const q = text.trim() || undefined
    if (q === search.q) return
    const timer = setTimeout(() => {
      void navigate({
        to: '/',
        search: (prev) => ({ ...prev, q }),
        replace: true,
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [text, search.q, navigate])

  function setFilter(key: 'personId' | 'tag', value: string) {
    void navigate({
      to: '/',
      search: (prev) => ({ ...prev, [key]: value || undefined }),
      replace: true,
    })
  }

  return (
    <div role="search" className="space-y-2">
      <label className="sr-only" htmlFor="feed-search">
        Search quotes
      </label>
      <input
        id="feed-search"
        type="search"
        placeholder="Search quotes and context"
        className={inputClass}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-2">
        <label className="sr-only" htmlFor="feed-person">
          Person
        </label>
        <select
          id="feed-person"
          className={inputClass}
          value={search.personId ?? ''}
          onChange={(e) => setFilter('personId', e.target.value)}
        >
          <option value="">Everyone</option>
          {people.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="feed-tag">
          Tag
        </label>
        <select
          id="feed-tag"
          className={inputClass}
          value={search.tag ?? ''}
          onChange={(e) => setFilter('tag', e.target.value)}
        >
          <option value="">All tags</option>
          {tags.data?.map((t) => (
            <option key={t.name} value={t.name}>
              #{t.name}
            </option>
          ))}
        </select>
      </div>
      <LabelSelect
        label="Filter by label"
        hideLabel
        placeholder="Filter by label"
        value={search.labels ?? []}
        onChange={(labels) =>
          void navigate({
            to: '/',
            search: (prev) => ({
              ...prev,
              labels: labels.length ? sortLabelColors(labels) : undefined,
            }),
            replace: true,
          })
        }
      />
    </div>
  )
}
