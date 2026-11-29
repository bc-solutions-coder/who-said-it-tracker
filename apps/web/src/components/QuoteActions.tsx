import { Link, useNavigate } from '@tanstack/react-router'
import type { Quote } from '@wsi/shared'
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
        className="rounded-2xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40"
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
          <p role="alert" className="mt-2 text-sm text-red-600">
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
        className="inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
      >
        Edit
      </Link>
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        Delete
      </Button>
    </div>
  )
}
