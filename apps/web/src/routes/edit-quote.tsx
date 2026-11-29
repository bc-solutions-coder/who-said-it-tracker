import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { DraftQuoteForm } from '../components/DraftQuoteForm'
import { clearDraft, quoteDraftKey } from '../lib/drafts'
import { Spinner } from '../components/ui'
import { fieldErrorsFrom, messageFor } from '../lib/errors'
import { quoteQuery, useUpdateQuote } from '../lib/queries'
import { toQuoteInput } from './new-quote'

export function EditQuotePage() {
  const { quoteId } = useParams({ from: '/quotes/$quoteId/edit' })
  const navigate = useNavigate()
  const quote = useQuery(quoteQuery(quoteId))
  const update = useUpdateQuote(quoteId)
  const errors = fieldErrorsFrom(update.error)

  if (quote.isPending) return <Spinner label="Loading quote" />
  if (quote.isError) {
    return <p role="alert">{messageFor(quote.error)}</p>
  }
  if (!quote.data.canEdit) {
    return <p role="alert">You can only edit quotes you added.</p>
  }

  const q = quote.data
  return (
    <div>
      <h1 className="mb-4 font-serif text-5xl leading-none tracking-tight">
        Edit quote
      </h1>
      <DraftQuoteForm
        key={quoteId}
        draftKey={quoteDraftKey.edit(quoteId)}
        initial={{
          person: q.person,
          text: q.text,
          context: q.context ?? '',
          saidAt: q.saidAt ?? '',
          tags: q.tags,
          labels: q.labels.map((l) => l.color),
        }}
        submitLabel="Save changes"
        submitting={update.isPending}
        errors={errors}
        formError={
          update.isError && Object.keys(errors).length === 0
            ? messageFor(update.error)
            : undefined
        }
        onSubmit={(values) =>
          update.mutate(toQuoteInput(values), {
            onSuccess: () => {
              clearDraft(quoteDraftKey.edit(quoteId))
              void navigate({ to: '/quotes/$quoteId', params: { quoteId } })
            },
          })
        }
      />
    </div>
  )
}
