import { useNavigate } from '@tanstack/react-router'
import { DraftQuoteForm } from '../components/DraftQuoteForm'
import { emptyQuoteForm, type QuoteFormValues } from '../components/QuoteForm'
import { clearDraft, quoteDraftKey } from '../lib/drafts'
import { fieldErrorsFrom, messageFor } from '../lib/errors'
import { useCreateQuote } from '../lib/queries'

export function toQuoteInput(values: QuoteFormValues) {
  return {
    personId: values.person?.id ?? '',
    text: values.text,
    context: values.context || null,
    saidAt: values.saidAt || null,
    tags: values.tags,
  }
}

export function NewQuotePage() {
  const navigate = useNavigate()
  const create = useCreateQuote()
  const errors = fieldErrorsFrom(create.error)

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Add a quote</h1>
      <DraftQuoteForm
        draftKey={quoteDraftKey.create}
        initial={emptyQuoteForm}
        submitting={create.isPending}
        errors={errors}
        formError={
          create.isError && Object.keys(errors).length === 0
            ? messageFor(create.error)
            : undefined
        }
        onSubmit={(values) =>
          create.mutate(toQuoteInput(values), {
            onSuccess: () => {
              clearDraft(quoteDraftKey.create)
              void navigate({ to: '/' })
            },
          })
        }
      />
    </div>
  )
}
