import { z } from 'zod'
import {
  LABEL_COLORS,
  LABEL_NAME_MAX,
  labelColorSchema,
  sortLabelColors,
} from './labels'
import { collapseWhitespace } from './normalize'
import { reactionSummarySchema } from './reactions'
import { normalizeTags, TAGS_PER_QUOTE_MAX } from './tags'

export const apiErrorSchema = z.object({
  error: z.string(),
  details: z.unknown().optional(),
})
export type ApiError = z.infer<typeof apiErrorSchema>

// ---- Users ----

export const meSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
})
export type Me = z.infer<typeof meSchema>

export const userRefSchema = z.object({
  id: z.string(),
  displayName: z.string(),
})
export type UserRef = z.infer<typeof userRefSchema>

// ---- People ----

export const PERSON_NAME_MAX = 80

const personName = z
  .string()
  .transform(collapseWhitespace)
  .pipe(
    z
      .string()
      .min(1, 'Name is required')
      .max(
        PERSON_NAME_MAX,
        `Name must be at most ${PERSON_NAME_MAX} characters`,
      ),
  )

export const createPersonInput = z.object({ name: personName })
export type CreatePersonInput = z.input<typeof createPersonInput>

export const updatePersonInput = z.object({
  name: personName.optional(),
  userId: z.string().min(1).nullable().optional(),
})
export type UpdatePersonInput = z.input<typeof updatePersonInput>

export const mergePersonInput = z.object({ intoId: z.string().min(1) })
export type MergePersonInput = z.input<typeof mergePersonInput>

export const personRefSchema = z.object({ id: z.string(), name: z.string() })
export type PersonRef = z.infer<typeof personRefSchema>

export const personSchema = personRefSchema.extend({
  quoteCount: z.number().int(),
  user: userRefSchema.nullable(),
})
export type Person = z.infer<typeof personSchema>

// ---- Quotes ----

export const QUOTE_TEXT_MAX = 2000
export const QUOTE_CONTEXT_MAX = 4000

const optionalText = (max: number, label: string) =>
  z
    .string()
    .max(max, `${label} must be at most ${max} characters`)
    .nullish()
    .transform((v) => (v?.trim() ? v.trim() : null))

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Invalid date')

export const quoteFieldsInput = z.object({
  text: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(1, 'Enter what they said')
        .max(
          QUOTE_TEXT_MAX,
          `Quote must be at most ${QUOTE_TEXT_MAX} characters`,
        ),
    ),
  context: optionalText(QUOTE_CONTEXT_MAX, 'Context'),
  saidAt: isoDateSchema.nullish().transform((v) => v ?? null),
})

export const tagsInput = z
  .array(z.string())
  .transform(normalizeTags)
  .refine((tags) => tags.length <= TAGS_PER_QUOTE_MAX, {
    message: `At most ${TAGS_PER_QUOTE_MAX} tags`,
  })

export const labelsInput = z
  .array(labelColorSchema, { error: 'Unknown label colour' })
  .max(LABEL_COLORS.length * 2)
  .transform(sortLabelColors)

const quoteInputFields = quoteFieldsInput.extend({
  personId: z.string().min(1, 'Pick who said it'),
  tags: tagsInput,
  labels: labelsInput,
})

export const createQuoteInput = quoteInputFields.extend({
  tags: tagsInput.default([]),
  labels: labelsInput.default([]),
})
export type CreateQuoteInput = z.input<typeof createQuoteInput>

/** Omitted fields are left unchanged; `tags` and `labels` replace the whole set. */
export const updateQuoteInput = quoteInputFields.partial()
export type UpdateQuoteInput = z.input<typeof updateQuoteInput>

export const labelRefSchema = z.object({
  color: labelColorSchema,
  name: z.string(),
})
export type LabelRef = z.infer<typeof labelRefSchema>

export const quoteSchema = z.object({
  id: z.string(),
  text: z.string(),
  context: z.string().nullable(),
  saidAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
  person: personRefSchema,
  createdBy: userRefSchema,
  tags: z.array(z.string()),
  /** In palette order. */
  labels: z.array(labelRefSchema),
  reactions: z.array(reactionSummarySchema),
  canEdit: z.boolean(),
})
export type Quote = z.infer<typeof quoteSchema>

export const tagSchema = z.object({ name: z.string(), quoteCount: z.number() })
export type Tag = z.infer<typeof tagSchema>

export const labelSchema = labelRefSchema.extend({ quoteCount: z.number() })
export type Label = z.infer<typeof labelSchema>

export const updateLabelInput = z.object({
  name: z
    .string()
    .transform(collapseWhitespace)
    .pipe(
      z
        .string()
        .min(1, 'Name is required')
        .max(
          LABEL_NAME_MAX,
          `Name must be at most ${LABEL_NAME_MAX} characters`,
        ),
    ),
})
export type UpdateLabelInput = z.input<typeof updateLabelInput>

export const tagListQuery = z.object({ prefix: z.string().optional() })

export const quotePageSchema = z.object({
  items: z.array(quoteSchema),
  nextCursor: z.string().nullable(),
})
export type QuotePage = z.infer<typeof quotePageSchema>

export const QUOTE_PAGE_MAX = 50

export const quoteListQuery = z.object({
  cursor: z.string().optional(),
  tag: z.string().optional(),
  /** Comma-separated colours; matches quotes with any of them. */
  labels: z
    .string()
    .transform((v) => v.split(',').filter(Boolean))
    .pipe(z.array(labelColorSchema))
    .optional(),
  q: z.string().max(200).optional(),
  personId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(QUOTE_PAGE_MAX).default(20),
})
