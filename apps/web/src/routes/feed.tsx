import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { QuoteCard } from '../components/QuoteCard'
import { Button, Spinner } from '../components/ui'
import { messageFor } from '../lib/errors'
import { quotesQuery, type QuoteFilters } from '../lib/queries'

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
      <p role="alert" className="text-red-600">
        {messageFor(quotes.error)}
      </p>
    )
  }

  const items = quotes.data.pages.flatMap((p) => p.items)
  if (items.length === 0) {
    return (
      empty ?? (
        <div className="py-12 text-center text-stone-500">
          <p>No quotes yet.</p>
          <Link
            to="/quotes/new"
            className="mt-2 inline-block font-semibold text-amber-700 underline dark:text-amber-400"
          >
            Add the first one
          </Link>
        </div>
      )
    )
  }

  return (
    <div className="space-y-3">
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
  return <QuoteList />
}
