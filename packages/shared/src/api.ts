import { z } from 'zod'
import { collapseWhitespace } from './normalize'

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

export const personRefSchema = z.object({ id: z.string(), name: z.string() })
export type PersonRef = z.infer<typeof personRefSchema>

export const personSchema = personRefSchema.extend({
  quoteCount: z.number().int(),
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

export const createQuoteInput = quoteFieldsInput.extend({
  personId: z.string().min(1, 'Pick who said it'),
})
export type CreateQuoteInput = z.input<typeof createQuoteInput>

export const updateQuoteInput = createQuoteInput.partial()
export type UpdateQuoteInput = z.input<typeof updateQuoteInput>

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
  canEdit: z.boolean(),
})
export type Quote = z.infer<typeof quoteSchema>

export const quotePageSchema = z.object({
  items: z.array(quoteSchema),
  nextCursor: z.string().nullable(),
})
export type QuotePage = z.infer<typeof quotePageSchema>

export const QUOTE_PAGE_MAX = 50

export const quoteListQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(QUOTE_PAGE_MAX).default(20),
})
