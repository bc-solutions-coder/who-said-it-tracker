import {
  QUOTE_CONTEXT_MAX,
  QUOTE_TEXT_MAX,
  type LabelColor,
  type PersonRef,
} from '@quotable/shared'
import { useId, useState, type FormEvent } from 'react'
import type { FieldErrors } from '../lib/errors'
import { LabelSelect } from './Labels'
import { PersonPicker } from './PersonPicker'
import { TagInput } from './TagInput'
import { Button, FieldError, inputClass } from './ui'

export interface QuoteFormValues {
  person: PersonRef | null
  text: string
  context: string
  saidAt: string
  tags: string[]
  labels: LabelColor[]
}

export const emptyQuoteForm: QuoteFormValues = {
  person: null,
  text: '',
  context: '',
  saidAt: '',
  tags: [],
  labels: [],
}

export function QuoteForm(props: {
  initial?: QuoteFormValues
  submitLabel?: string
  submitting?: boolean
  disabled?: boolean
  errors?: FieldErrors
  formError?: string | undefined
  onChange?: (values: QuoteFormValues) => void
  onSubmit: (values: QuoteFormValues) => void
}) {
  const id = useId()
  const [values, setValues] = useState(props.initial ?? emptyQuoteForm)
  const errors = props.errors ?? {}

  function update(patch: Partial<QuoteFormValues>) {
    const next = { ...values, ...patch }
    setValues(next)
    props.onChange?.(next)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    props.onSubmit(values)
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <PersonPicker
        value={values.person}
        onChange={(person) => update({ person })}
        error={errors.personId}
      />

      <div>
        <label
          htmlFor={`${id}-text`}
          className="mb-1 block text-sm font-semibold"
        >
          What did they say?
        </label>
        <textarea
          id={`${id}-text`}
          rows={3}
          maxLength={QUOTE_TEXT_MAX}
          className={inputClass}
          aria-invalid={errors.text ? true : undefined}
          aria-describedby={errors.text ? `${id}-text-error` : undefined}
          value={values.text}
          onChange={(e) => update({ text: e.target.value })}
        />
        <FieldError id={`${id}-text-error`}>{errors.text}</FieldError>
      </div>

      <div>
        <label
          htmlFor={`${id}-context`}
          className="mb-1 block text-sm font-semibold"
        >
          Context <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <textarea
          id={`${id}-context`}
          rows={3}
          maxLength={QUOTE_CONTEXT_MAX}
          placeholder="Where were you? What prompted it?"
          className={inputClass}
          aria-invalid={errors.context ? true : undefined}
          value={values.context}
          onChange={(e) => update({ context: e.target.value })}
        />
        <FieldError id={`${id}-context-error`}>{errors.context}</FieldError>
      </div>

      <div>
        <label
          htmlFor={`${id}-said`}
          className="mb-1 block text-sm font-semibold"
        >
          When was it said?{' '}
          <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <input
          id={`${id}-said`}
          type="date"
          className={inputClass}
          aria-invalid={errors.saidAt ? true : undefined}
          value={values.saidAt}
          onChange={(e) => update({ saidAt: e.target.value })}
        />
        <FieldError id={`${id}-said-error`}>{errors.saidAt}</FieldError>
      </div>

      <LabelSelect
        label={
          <>
            Labels{' '}
            <span className="font-normal text-stone-500">(optional)</span>
          </>
        }
        placeholder="e.g. Savage, Iconic"
        value={values.labels}
        onChange={(labels) => update({ labels })}
      />

      <TagInput
        value={values.tags}
        onChange={(tags) => update({ tags })}
        error={errors.tags}
      />

      {props.formError && (
        <p role="alert" className="text-sm text-amber-600 dark:text-amber-400">
          {props.formError}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={props.submitting || props.disabled}
      >
        {props.submitting ? 'Saving…' : (props.submitLabel ?? 'Save quote')}
      </Button>
    </form>
  )
}
