import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { QuoteActions } from '../components/QuoteActions'
import { ReactionBar, Reactors } from '../components/ReactionBar'
import { LabelChips } from '../components/Labels'
import { TagLinks } from '../components/TagList'
import { Button, Spinner } from '../components/ui'
import { ApiRequestError } from '../lib/api'
import { messageFor } from '../lib/errors'
import { formatAgo, formatDay } from '../lib/format'
import { quoteQuery, useRestoreQuote } from '../lib/queries'

export function QuoteDetailPage() {
  const { quoteId } = useParams({ from: '/quotes/$quoteId' })
  const quote = useQuery(quoteQuery(quoteId))
  const restore = useRestoreQuote()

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
    <article className="space-y-7">
      {q.deletedAt && (
        <div className="flex items-center justify-between gap-3 border-2 border-dashed border-amber-500 bg-amber-50 p-3 dark:bg-amber-950/40">
          <span className="kicker text-amber-700 dark:text-amber-300">
            This quote was deleted.
          </span>
          <Button
            variant="secondary"
            disabled={restore.isPending}
            onClick={() =>
              restore.mutate(q.id, {
                onSuccess: () => void quote.refetch(),
              })
            }
          >
            Restore
          </Button>
        </div>
      )}
      <div className="relative pt-6">
        <span
          aria-hidden
          className="pointer-events-none absolute -top-6 -left-3 font-serif text-[10rem] leading-none text-amber-500 select-none sm:-left-8"
        >
          “
        </span>
        <blockquote className="relative animate-clip-in font-serif text-[2.6rem] leading-[1.05] tracking-tight whitespace-pre-line sm:text-6xl">
          <span className="sr-only">“</span>
          {q.text}
          <span className="sr-only">”</span>
        </blockquote>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-2 text-xl">
          <span aria-hidden className="text-amber-500">
            —
          </span>
          <span className="highlight font-bold tracking-tight">
            {q.person.name}
          </span>
          {q.saidAt && (
            <span className="kicker text-stone-500">
              , {formatDay(q.saidAt)}
            </span>
          )}
        </p>
      </div>
      {q.context && (
        <section className="clipping rounded-[2px] bg-[#fffaf0] p-5 pt-6 dark:bg-stone-900">
          <h2 className="kicker mb-2 text-amber-600 dark:text-amber-400">
            Context
          </h2>
          <p className="font-serif text-xl leading-snug whitespace-pre-line italic">
            {q.context}
          </p>
        </section>
      )}
      <LabelChips labels={q.labels} />
      <TagLinks tags={q.tags} />
      <ReactionBar quote={q} />
      <Reactors quote={q} />
      <p className="kicker border-t-[3px] border-double border-stone-300 pt-3 text-stone-500 dark:border-stone-700">
        Added by {q.createdBy.displayName} ·{' '}
        <time dateTime={q.createdAt}>{formatAgo(q.createdAt)}</time>
        {q.updatedAt !== q.createdAt && ' · edited'}
      </p>
      <QuoteActions quote={q} />
    </article>
  )
}
