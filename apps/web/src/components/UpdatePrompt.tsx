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
      className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-stone-900 p-3 pl-4 text-stone-50 shadow-xl dark:bg-stone-100 dark:text-stone-900"
    >
      <span>A new version is available.</span>
      <div className="flex gap-1">
        <button
          type="button"
          className="min-h-11 rounded-xl px-3 text-stone-400"
          onClick={() => setNeedRefresh(false)}
        >
          Later
        </button>
        <button
          type="button"
          className="min-h-11 rounded-xl bg-amber-500 px-4 font-semibold text-stone-950"
          onClick={() => void updateServiceWorker(true)}
        >
          Refresh
        </button>
      </div>
    </div>
  )
}
