import { useEffect, useState } from 'react'

const SHOW_AFTER_PX = 400

/** Floating stamp, bottom right, that appears once you've scrolled a way down. */
export function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const update = () => setVisible(window.scrollY > SHOW_AFTER_PX)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  if (!visible) return null

  const reduceMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
      }
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex size-12 rotate-3 animate-clip-in flex-col items-center justify-center rounded-full border-2 border-stone-900 bg-highlight font-mono text-stone-950 shadow-[3px_3px_0_var(--color-stone-900)] transition-all hover:-translate-y-0.5 hover:rotate-0 hover:shadow-[4px_4px_0_var(--color-stone-900)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-amber-500 dark:text-stone-50 dark:shadow-[3px_3px_0_var(--color-stone-100)]"
    >
      <span aria-hidden className="text-lg leading-none">
        ↑
      </span>
      <span aria-hidden className="text-[0.55rem] leading-none tracking-widest">
        TOP
      </span>
    </button>
  )
}
