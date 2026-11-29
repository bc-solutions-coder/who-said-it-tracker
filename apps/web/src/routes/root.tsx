import { useQuery } from '@tanstack/react-query'
import { Link, Outlet } from '@tanstack/react-router'
import { SessionBanner } from '../components/SessionBanner'
import { useOnline } from '../lib/online'
import { meQuery } from '../lib/queries'

export function RootLayout() {
  const me = useQuery(meQuery)
  const online = useOnline()

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <SessionBanner />
      {!online && (
        <p
          role="status"
          className="bg-stone-800 px-4 py-1.5 text-center text-sm text-stone-100 dark:bg-stone-200 dark:text-stone-900"
        >
          You're offline — showing saved quotes. Adding and editing need a
          connection.
        </p>
      )}
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Who Said It
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            {me.data && (
              <span
                className="truncate text-sm text-stone-500"
                aria-label="Signed in as"
              >
                {me.data.displayName}
              </span>
            )}
            <Link
              to="/quotes/new"
              className="rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-stone-950 hover:bg-amber-400"
            >
              Add quote
            </Link>
          </div>
        </div>
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-2xl gap-4 px-4 pb-2 text-sm"
        >
          <Link
            to="/"
            className="text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
            activeProps={{
              className: 'font-semibold text-stone-900 dark:text-stone-100',
            }}
            activeOptions={{ exact: true }}
          >
            Feed
          </Link>
          <Link
            to="/people"
            className="text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
            activeProps={{
              className: 'font-semibold text-stone-900 dark:text-stone-100',
            }}
          >
            People
          </Link>
          <Link
            to="/tags"
            className="text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
            activeProps={{
              className: 'font-semibold text-stone-900 dark:text-stone-100',
            }}
          >
            Tags
          </Link>
          {me.data?.isAdmin && (
            <Link
              to="/admin/deleted"
              className="text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
              activeProps={{ className: 'font-semibold' }}
            >
              Deleted quotes
            </Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
        <Outlet />
      </main>
    </div>
  )
}
