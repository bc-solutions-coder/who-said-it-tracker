import { useRegisterSW } from 'virtual:pwa-register/react'

const HOUR = 60 * 60 * 1000

/** Offers a one-tap refresh when a new version's service worker is waiting. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Installed apps can stay open for days; check for updates hourly.
      if (registration) setInterval(() => void registration.update(), HOUR)
    },
  })

  if (!needRefresh) return null
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 -rotate-1 rounded-sm border-2 border-stone-900 bg-highlight p-3 pl-4 text-stone-950 shadow-[5px_5px_0_var(--color-stone-900)] dark:border-stone-100 dark:shadow-[5px_5px_0_var(--color-stone-100)]"
    >
      <span>A new version is available.</span>
      <div className="flex gap-1">
        <button
          type="button"
          className="min-h-11 rounded-sm px-3 font-mono text-xs uppercase text-stone-600 underline decoration-dotted"
          onClick={() => setNeedRefresh(false)}
        >
          Later
        </button>
        <button
          type="button"
          className="min-h-11 rounded-sm border-2 border-stone-900 bg-stone-900 px-4 font-mono text-sm uppercase text-highlight"
          onClick={() => void updateServiceWorker(true)}
        >
          Refresh
        </button>
      </div>
    </div>
  )
}
