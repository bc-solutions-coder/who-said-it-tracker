import type { ButtonHTMLAttributes, ReactNode } from 'react'

const variants = {
  primary:
    'bg-amber-500 text-stone-950 hover:bg-amber-400 disabled:bg-stone-300 disabled:text-stone-500 dark:disabled:bg-stone-800',
  secondary:
    'border border-stone-300 bg-white hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800',
  danger: 'bg-red-600 text-white hover:bg-red-500',
  ghost: 'hover:bg-stone-200/60 dark:hover:bg-stone-800',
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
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
    <p id={id} className="mt-1 text-sm text-red-600 dark:text-red-400">
      {children}
    </p>
  )
}

export const inputClass =
  'w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-stone-700 dark:bg-stone-900 aria-invalid:border-red-500'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <p role="status" className="py-8 text-center text-stone-500">
      {label}…
    </p>
  )
}
