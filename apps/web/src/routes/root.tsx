import { useQuery } from '@tanstack/react-query'
import { Link, Outlet } from '@tanstack/react-router'
import { SessionBanner } from '../components/SessionBanner'
import { useOnline } from '../lib/online'
import { meQuery } from '../lib/queries'

export function RootLayout() {
  const me = useQuery(meQuery)
  const online = useOnline()

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  const navLink =
    'kicker relative py-2 whitespace-nowrap text-stone-500 transition-colors hover:text-stone-900 dark:hover:text-stone-100'
  const navActive = {
    className:
      'text-stone-900 dark:text-stone-100 after:absolute after:inset-x-0 after:bottom-0.5 after:h-[3px] after:-rotate-1 after:rounded-full after:bg-amber-500',
  }

  return (
    <div className="min-h-dvh text-stone-900 dark:text-stone-100">
      {/*
        The installed app draws under the iOS status bar and Dynamic Island
        (black-translucent), so this sticky bar pads itself down by the safe
        area and tints the strip behind the clock.
      */}
      <div className="sticky top-0 z-10 bg-stone-50/85 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:bg-stone-950/85">
        <SessionBanner />
        {!online && (
          <p
            role="status"
            className="kicker bg-stone-900 px-4 py-2 text-center text-stone-100 dark:bg-highlight dark:text-stone-950"
          >
            ⚠ You're offline. Showing saved quotes. Adding and editing need a
            connection.
          </p>
        )}
        <header>
          <div className="mx-auto max-w-2xl px-4 pt-3">
            <div className="kicker flex items-center justify-between gap-3 border-b border-stone-300 pb-1.5 text-stone-500 dark:border-stone-700">
              <span className="hidden sm:inline">{today}</span>
              <span className="sm:hidden">Vol. 1</span>
              {me.data && (
                <span className="truncate" aria-label="Signed in as">
                  {me.data.displayName}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-4 pt-2 pb-1">
              <Link
                to="/"
                className="group flex min-w-0 items-center gap-2 font-serif text-[2.3rem] leading-[0.9] min-[360px]:text-[2.6rem] tracking-tight italic sm:text-5xl"
              >
                <img
                  src="/logo-mark.svg"
                  alt=""
                  width={56}
                  height={56}
                  className="size-11 shrink-0 -rotate-6 drop-shadow-[2px_3px_0_rgb(40_25_10/0.25)] transition-transform duration-300 ease-[cubic-bezier(.2,.9,.3,1.6)] group-hover:rotate-6 sm:size-13"
                />
                <span className="pb-[0.18em]">Quotable</span>
              </Link>
              <Link
                to="/quotes/new"
                className="group relative inline-flex shrink-0 -rotate-2 items-center gap-1.5 rounded-sm border-2 border-stone-900 bg-amber-500 px-3 py-1.5 font-mono text-sm font-medium tracking-wide text-stone-50 uppercase shadow-[3px_3px_0_var(--color-stone-900)] transition-transform hover:rotate-0 hover:shadow-[1px_1px_0_var(--color-stone-900)] active:translate-x-0.5 active:translate-y-0.5 dark:border-stone-100 dark:shadow-[3px_3px_0_var(--color-stone-100)]"
              >
                <span aria-hidden className="text-base leading-none">
                  ✎
                </span>
                <span className="max-[359px]:sr-only">Add quote</span>
              </Link>
            </div>
          </div>
          <nav
            aria-label="Main"
            className="rule-double mx-auto flex max-w-2xl gap-5 overflow-x-auto px-4 text-stone-900 dark:text-stone-100"
          >
            <Link
              to="/"
              className={navLink}
              activeProps={navActive}
              activeOptions={{ exact: true }}
            >
              Feed
            </Link>
            <Link to="/people" className={navLink} activeProps={navActive}>
              People
            </Link>
            <Link to="/tags" className={navLink} activeProps={navActive}>
              Tags
            </Link>
            {me.data?.isAdmin && (
              <Link
                to="/admin/deleted"
                className={navLink}
                activeProps={navActive}
              >
                Deleted quotes
              </Link>
            )}
          </nav>
        </header>
      </div>
      <main className="mx-auto max-w-2xl px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
    </div>
  )
}
