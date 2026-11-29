import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import {
  REACTION_EMOJI,
  reactionSummarySchema,
  type Quote,
  type QuotePage,
  type ReactionSummary,
} from '@quotable/shared'
import { z } from 'zod'
import { api } from './api'

/** The reaction list after the viewer toggles `emoji` on or off. */
export function toggleReaction(
  list: ReactionSummary[],
  emoji: string,
  on: boolean,
): ReactionSummary[] {
  const current = list.find((r) => r.emoji === emoji)
  if (Boolean(current?.reacted) === on) return list
  const count = (current?.count ?? 0) + (on ? 1 : -1)
  const others = list.filter((r) => r.emoji !== emoji)
  const next =
    count > 0 ? [...others, { ...current, emoji, count, reacted: on }] : others
  return next.sort(
    (a, b) =>
      REACTION_EMOJI.indexOf(a.emoji as never) -
      REACTION_EMOJI.indexOf(b.emoji as never),
  )
}

type CachedQuotes = Quote | QuotePage | InfiniteData<QuotePage> | undefined

/** Apply `fn` to quote `id` wherever it appears in a cached quotes query. */
function mapQuote(
  data: CachedQuotes,
  id: string,
  fn: (q: Quote) => Quote,
): CachedQuotes {
  if (!data) return data
  const mapPage = (page: QuotePage) => ({
    ...page,
    items: page.items.map((q) => (q.id === id ? fn(q) : q)),
  })
  if ('pages' in data) return { ...data, pages: data.pages.map(mapPage) }
  if ('items' in data) return mapPage(data)
  return data.id === id ? fn(data) : data
}

export function useReaction(quoteId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ emoji, on }: { emoji: string; on: boolean }) =>
      api(
        `/quotes/${quoteId}/reactions/${encodeURIComponent(emoji)}`,
        z.array(reactionSummarySchema),
        { method: on ? 'PUT' : 'DELETE' },
      ),
    onMutate: async ({ emoji, on }) => {
      await qc.cancelQueries({ queryKey: ['quotes'] })
      const snapshot = qc.getQueriesData<CachedQuotes>({ queryKey: ['quotes'] })
      qc.setQueriesData<CachedQuotes>({ queryKey: ['quotes'] }, (data) =>
        mapQuote(data, quoteId, (q) => ({
          ...q,
          reactions: toggleReaction(q.reactions, emoji, on),
        })),
      )
      return { snapshot }
    },
    onError: (_err, _vars, context) => {
      for (const [key, data] of context?.snapshot ?? []) {
        qc.setQueryData(key, data)
      }
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ['quotes', 'detail', quoteId] }),
  })
}
