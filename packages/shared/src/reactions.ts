import { z } from 'zod'

/** The fixed set of reactions, in display order. */
export const REACTION_EMOJI = ['😂', '💀', '🔥', '❤️', '😬', '🤔'] as const
export type ReactionEmoji = (typeof REACTION_EMOJI)[number]

export function isReactionEmoji(value: string): value is ReactionEmoji {
  return (REACTION_EMOJI as readonly string[]).includes(value)
}

export const reactionSummarySchema = z.object({
  emoji: z.string(),
  count: z.number(),
  /** Whether the viewer has reacted with this emoji. */
  reacted: z.boolean(),
  /** Who reacted; only included on the quote detail. */
  users: z
    .array(z.object({ id: z.string(), displayName: z.string() }))
    .optional(),
})
export type ReactionSummary = z.infer<typeof reactionSummarySchema>
