import { Link } from '@tanstack/react-router'
import type { Quote } from '@quotable/shared'
import { formatAgo } from '../lib/format'
import { LabelChips } from './Labels'
import { ReactionBar } from './ReactionBar'
import { TagLinks } from './TagList'

export function QuoteCard({ quote }: { quote: Quote }) {
  return (
    <article className="clipping rounded-[2px] bg-[#fffaf0] px-5 pt-6 pb-4 dark:bg-stone-900">
      <Link
        to="/quotes/$quoteId"
        params={{ quoteId: quote.id }}
        className="relative block font-serif text-[1.65rem] leading-[1.15] whitespace-pre-line text-stone-900 decoration-amber-500 decoration-2 underline-offset-4 hover:underline dark:text-stone-50"
      >
        <span aria-hidden className="-ml-[0.4em] text-amber-500">
          “
        </span>
        {quote.text}
        <span aria-hidden className="text-amber-500">
          ”
        </span>
      </Link>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-2 border-t border-dashed border-stone-300 pt-3 dark:border-stone-700">
        <span aria-hidden className="text-amber-500">
          —
        </span>
        <Link
          to="/people/$personId"
          params={{ personId: quote.person.id }}
          className="highlight text-lg font-bold tracking-tight text-stone-900 dark:text-stone-50"
        >
          {quote.person.name}
        </Link>
        <time
          dateTime={quote.createdAt}
          className="kicker ml-auto text-stone-500"
        >
          {formatAgo(quote.createdAt)}
        </time>
      </div>
      {quote.labels.length > 0 && (
        <div className="mt-3">
          <LabelChips labels={quote.labels} />
        </div>
      )}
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
