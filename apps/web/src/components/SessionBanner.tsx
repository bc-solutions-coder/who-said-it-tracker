import { useEffect, useState } from 'react'
import { onSessionExpired } from '../lib/api'
import { browser } from '../lib/browser'

/** A persistent banner shown once any API call finds the Pangolin session gone. */
export function SessionBanner() {
  const [expired, setExpired] = useState(false)

  useEffect(() => onSessionExpired(() => setExpired(true)), [])

  if (!expired) return null
  return (
    <div className="sticky top-0 z-30 bg-amber-500 text-stone-950">
      <button
        type="button"
        className="mx-auto block min-h-11 w-full max-w-2xl px-4 py-2 text-left font-semibold"
        onClick={() => browser.signIn()}
      >
        Session expired — tap to sign in
      </button>
    </div>
  )
}
