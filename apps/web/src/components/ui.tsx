import type { ButtonHTMLAttributes, ReactNode } from 'react'

const stamped =
  'border-2 border-stone-900 shadow-[3px_3px_0_var(--color-stone-900)] hover:-translate-y-px hover:shadow-[4px_4px_0_var(--color-stone-900)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-stone-900)] disabled:translate-0 disabled:shadow-none dark:border-stone-100 dark:shadow-[3px_3px_0_var(--color-stone-100)]'

const variants = {
  primary: `${stamped} bg-amber-500 text-stone-50 disabled:border-stone-300 disabled:bg-stone-200 disabled:text-stone-500 dark:disabled:border-stone-700 dark:disabled:bg-stone-800`,
  secondary: `${stamped} bg-[#fffaf0] text-stone-900 dark:bg-stone-900 dark:text-stone-100`,
  danger: `${stamped} bg-stone-900 text-highlight dark:bg-highlight dark:text-stone-950`,
  ghost:
    'text-stone-600 underline decoration-dotted underline-offset-4 hover:bg-highlight/40 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-amber-500/20',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
}) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 font-mono text-sm font-medium tracking-wide uppercase transition-all disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    />
  )
}

export function FieldError({
  id,
  children,
}: {
  id: string
  children?: ReactNode
}) {
  if (!children) return null
  return (
    <p id={id} className="kicker mt-1.5 text-amber-600 dark:text-amber-400">
      {children}
    </p>
  )
}

export const inputClass =
  'w-full rounded-none border-0 border-b-2 border-stone-900 bg-[#fffaf0]/70 px-3 py-2.5 text-base outline-none placeholder:text-stone-400 placeholder:italic focus:border-amber-500 focus:bg-[#fffaf0] dark:border-stone-500 dark:bg-stone-900/70 dark:focus:bg-stone-900 aria-invalid:border-amber-600'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <p
      role="status"
      className="kicker animate-pulse py-10 text-center text-stone-500"
    >
      {label}…
    </p>
  )
}
