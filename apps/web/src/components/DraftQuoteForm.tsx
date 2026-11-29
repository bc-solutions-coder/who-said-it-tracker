import { useState, type ComponentProps } from 'react'
import { useDraft } from '../lib/drafts'
import { useOnline } from '../lib/online'
import { QuoteForm, type QuoteFormValues } from './QuoteForm'

type Props = Omit<ComponentProps<typeof QuoteForm>, 'initial' | 'onChange'> & {
  /** Where this form's draft is kept, e.g. `new` or `edit:<id>`. */
  draftKey: string
  initial: QuoteFormValues
}

/**
 * A QuoteForm whose unsaved input survives leaving the page, closing the app
 * or losing connection. Saving is disabled while offline (writes need the
 * network). The caller clears the draft with `clearDraft` after a successful save.
 */
export function DraftQuoteForm({ draftKey, initial, ...props }: Props) {
  const online = useOnline()
  const draft = useDraft<QuoteFormValues>(draftKey)
  const [showRestored, setShowRestored] = useState(Boolean(draft.restored))
  const [formKey, setFormKey] = useState(0)
  const [start, setStart] = useState(
    draft.restored ? { ...initial, ...draft.restored } : initial,
  )

  function discard() {
    draft.clear()
    setShowRestored(false)
    setStart(initial)
    setFormKey((k) => k + 1)
  }

  return (
    <>
      {showRestored && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-sm border-l-4 border-amber-500 bg-highlight/40 px-3 py-2 text-sm text-stone-900 dark:bg-amber-950 dark:text-amber-100"
        >
          <span>Draft restored.</span>
          <button
            type="button"
            className="min-h-11 px-2 font-semibold underline"
            onClick={discard}
          >
            Discard draft
          </button>
        </div>
      )}
      <QuoteForm
        key={formKey}
        {...props}
        initial={start}
        disabled={props.disabled || !online}
        onChange={(values) => draft.save(values, initial)}
        onSubmit={(values) => props.onSubmit(values)}
      />
      {!online && (
        <p className="mt-2 text-center text-sm text-stone-500">
          Saving needs a connection — your draft is kept on this device.
        </p>
      )}
    </>
  )
}
