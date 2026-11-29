import { useNavigate } from '@tanstack/react-router'
import { QuoteForm, type QuoteFormValues } from '../components/QuoteForm'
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
      <QuoteForm
        submitting={create.isPending}
        errors={errors}
        formError={
          create.isError && Object.keys(errors).length === 0
            ? messageFor(create.error)
            : undefined
        }
        onSubmit={(values) =>
          create.mutate(toQuoteInput(values), {
            onSuccess: () => void navigate({ to: '/' }),
          })
        }
      />
    </div>
  )
}
