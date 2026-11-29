import { useQuery } from '@tanstack/react-query'
import { Button, Spinner } from '../components/ui'
import { messageFor } from '../lib/errors'
import { formatAgo } from '../lib/format'
import { deletedQuotesQuery, meQuery, useRestoreQuote } from '../lib/queries'

export function DeletedQuotesPage() {
  const me = useQuery(meQuery)
  const deleted = useQuery({
    ...deletedQuotesQuery,
    enabled: !!me.data?.isAdmin,
  })
  const restore = useRestoreQuote()

  if (me.data && !me.data.isAdmin) {
    return <p role="alert">Only admins can see deleted quotes.</p>
  }
  if (!me.data || deleted.isPending) return <Spinner />
  if (deleted.isError) return <p role="alert">{messageFor(deleted.error)}</p>

  return (
    <div>
      <h1 className="mb-6 font-serif text-5xl leading-none tracking-tight">
        Deleted quotes
      </h1>
      {deleted.data.items.length === 0 ? (
        <p className="py-8 text-center text-stone-500">
          Nothing has been deleted.
        </p>
      ) : (
        <ul className="space-y-3">
          {deleted.data.items.map((q) => (
            <li
              key={q.id}
              className="clipping rounded-[2px] bg-[#fffaf0] p-4 pt-5 dark:bg-stone-900"
            >
              <p className="font-medium whitespace-pre-line">“{q.text}”</p>
              <p className="mt-1 text-sm text-stone-500">
                {q.person.name} · added by {q.createdBy.displayName} · deleted{' '}
                {q.deletedAt && formatAgo(q.deletedAt)}
              </p>
              <Button
                variant="secondary"
                className="mt-3"
                disabled={restore.isPending}
                onClick={() => restore.mutate(q.id)}
              >
                Restore
              </Button>
            </li>
          ))}
        </ul>
      )}
      {restore.isError && (
        <p role="alert" className="mt-2 text-amber-600 dark:text-amber-400">
          {messageFor(restore.error)}
        </p>
      )}
    </div>
  )
}
