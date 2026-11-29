import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { Spinner } from '../components/ui'
import { ApiRequestError } from '../lib/api'
import { messageFor } from '../lib/errors'
import { formatAgo, formatDay } from '../lib/format'
import { quoteQuery } from '../lib/queries'

export function QuoteDetailPage() {
  const { quoteId } = useParams({ from: '/quotes/$quoteId' })
  const quote = useQuery(quoteQuery(quoteId))

  if (quote.isPending) return <Spinner label="Loading quote" />
  if (quote.isError) {
    const missing =
      quote.error instanceof ApiRequestError && quote.error.status === 404
    return (
      <div className="py-12 text-center">
        <p role="alert" className="text-stone-500">
          {missing ? 'Quote not found.' : messageFor(quote.error)}
        </p>
        <Link to="/" className="mt-2 inline-block font-semibold underline">
          Back to the feed
        </Link>
      </div>
    )
  }

  const q = quote.data
  return (
    <article className="space-y-6">
      <blockquote className="text-2xl leading-snug font-semibold whitespace-pre-line">
        “{q.text}”
      </blockquote>
      <p className="text-lg">
        — <span className="font-bold">{q.person.name}</span>
        {q.saidAt && (
          <span className="text-stone-500">, {formatDay(q.saidAt)}</span>
        )}
      </p>
      {q.context && (
        <section className="rounded-2xl bg-stone-100 p-4 dark:bg-stone-900">
          <h2 className="mb-1 text-sm font-semibold tracking-wide text-stone-500 uppercase">
            Context
          </h2>
          <p className="whitespace-pre-line">{q.context}</p>
        </section>
      )}
      <p className="text-sm text-stone-500">
        Added by {q.createdBy.displayName} ·{' '}
        <time dateTime={q.createdAt}>{formatAgo(q.createdAt)}</time>
      </p>
    </article>
  )
}
