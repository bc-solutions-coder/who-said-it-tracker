import { z } from 'zod'

export const apiErrorSchema = z.object({
  error: z.string(),
  details: z.unknown().optional(),
})
export type ApiError = z.infer<typeof apiErrorSchema>

export const meSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
})
export type Me = z.infer<typeof meSchema>
