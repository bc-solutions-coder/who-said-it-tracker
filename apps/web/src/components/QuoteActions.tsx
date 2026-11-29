import { Link, useNavigate } from '@tanstack/react-router'
import type { Quote } from '@quotable/shared'
import { useState } from 'react'
import { messageFor } from '../lib/errors'
import { useDeleteQuote } from '../lib/queries'
import { Button } from './ui'

export function QuoteActions({ quote }: { quote: Quote }) {
  const navigate = useNavigate()
  const remove = useDeleteQuote(quote.id)
  const [confirming, setConfirming] = useState(false)

  if (!quote.canEdit || quote.deletedAt) return null

  if (confirming) {
    return (
      <div
        role="alertdialog"
        aria-labelledby="confirm-delete"
        className="rounded-sm border-2 border-dashed border-amber-500 bg-amber-50 p-4 dark:bg-amber-950/40"
      >
        <p id="confirm-delete" className="mb-3 font-semibold">
          Delete this quote? It will disappear for everyone.
        </p>
        <div className="flex gap-2">
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(undefined, {
                onSuccess: () => void navigate({ to: '/' }),
              })
            }
          >
            Yes, delete
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
        {remove.isError && (
          <p
            role="alert"
            className="mt-2 text-sm text-amber-600 dark:text-amber-400"
          >
            {messageFor(remove.error)}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      <Link
        to="/quotes/$quoteId/edit"
        params={{ quoteId: quote.id }}
        className="inline-flex min-h-11 items-center rounded-sm border-2 border-stone-900 bg-[#fffaf0] px-4 font-mono text-sm font-medium tracking-wide uppercase shadow-[3px_3px_0_var(--color-stone-900)] transition-all hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-stone-900 dark:shadow-[3px_3px_0_var(--color-stone-100)]"
      >
        Edit
      </Link>
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        Delete
      </Button>
    </div>
  )
}
