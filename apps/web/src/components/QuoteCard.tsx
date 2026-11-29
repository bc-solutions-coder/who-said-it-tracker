import { Link } from '@tanstack/react-router'
import type { Quote } from '@wsi/shared'
import { formatAgo } from '../lib/format'
import { ReactionBar } from './ReactionBar'
import { TagLinks } from './TagList'

export function QuoteCard({ quote }: { quote: Quote }) {
  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <Link
        to="/quotes/$quoteId"
        params={{ quoteId: quote.id }}
        className="block text-lg leading-snug font-medium whitespace-pre-line"
      >
        <span aria-hidden>“</span>
        {quote.text}
        <span aria-hidden>”</span>
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-stone-500">
        <Link
          to="/people/$personId"
          params={{ personId: quote.person.id }}
          className="font-semibold text-stone-700 hover:underline dark:text-stone-300"
        >
          {quote.person.name}
        </Link>
        <span aria-hidden>·</span>
        <time dateTime={quote.createdAt}>{formatAgo(quote.createdAt)}</time>
      </div>
      {quote.tags.length > 0 && (
        <div className="mt-3">
          <TagLinks tags={quote.tags} />
        </div>
      )}
      <div className="mt-3">
        <ReactionBar quote={quote} />
      </div>
    </article>
  )
}
