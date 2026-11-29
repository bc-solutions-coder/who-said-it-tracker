import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { Spinner } from '../components/ui'
import { messageFor } from '../lib/errors'
import { tagsQuery } from '../lib/queries'
import { QuoteList } from './feed'

export function TagsPage() {
  const tags = useQuery(tagsQuery())

  if (tags.isPending) return <Spinner label="Loading tags" />
  if (tags.isError) return <p role="alert">{messageFor(tags.error)}</p>

  return (
    <div>
      <h1 className="mb-6 font-serif text-5xl leading-none tracking-tight">
        Tags
      </h1>
      {tags.data.length === 0 ? (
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
    </div>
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
