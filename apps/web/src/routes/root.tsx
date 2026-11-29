import { useQuery } from '@tanstack/react-query'
import { Link, Outlet } from '@tanstack/react-router'
import { meQuery } from '../lib/queries'

export function RootLayout() {
  const me = useQuery(meQuery)

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Who Said It
          </Link>
          {me.data && (
            <span
              className="truncate text-sm text-stone-500"
              aria-label="Signed in as"
            >
              {me.data.displayName}
            </span>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
        <Outlet />
      </main>
    </div>
  )
}
