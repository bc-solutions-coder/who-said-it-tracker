import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import {
  DEFAULT_LABEL_NAMES,
  LABEL_COLORS,
  labelSchema,
  meSchema,
  personSchema,
  tagSchema,
  userRefSchema,
  type MergePersonInput,
  type UpdatePersonInput,
  quotePageSchema,
  quoteSchema,
  type CreatePersonInput,
  type CreateQuoteInput,
  type LabelColor,
  type UpdateLabelInput,
  type UpdateQuoteInput,
} from '@quotable/shared'
import { z } from 'zod'
import { api } from './api'

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: ({ signal }) => api('/me', meSchema, { signal }),
  staleTime: 5 * 60_000,
})

export const peopleQuery = queryOptions({
  queryKey: ['people'],
  queryFn: ({ signal }) => api('/people', z.array(personSchema), { signal }),
})

export const tagsQuery = (prefix = '') =>
  queryOptions({
    queryKey: ['tags', prefix],
    queryFn: ({ signal }) =>
      api(
        `/tags${prefix ? `?prefix=${encodeURIComponent(prefix)}` : ''}`,
        z.array(tagSchema),
        { signal },
      ),
  })

export const labelsQuery = queryOptions({
  queryKey: ['labels'],
  queryFn: ({ signal }) => api('/labels', z.array(labelSchema), { signal }),
  // Show the default names until the group's real ones arrive.
  placeholderData: LABEL_COLORS.map((color) => ({
    color,
    name: DEFAULT_LABEL_NAMES[color],
    quoteCount: 0,
  })),
})

export function useRenameLabel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      color,
      ...input
    }: UpdateLabelInput & { color: LabelColor }) =>
      api(`/labels/${color}`, labelSchema, { method: 'PATCH', json: input }),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['labels'] }),
        qc.invalidateQueries({ queryKey: ['quotes'] }),
      ]),
  })
}

export interface QuoteFilters {
  q?: string | undefined
  personId?: string | undefined
  tag?: string | undefined
  /** Matches quotes with any of these labels. */
  labels?: LabelColor[] | undefined
}

export function quotesQuery(filters: QuoteFilters = {}) {
  return infiniteQueryOptions({
    queryKey: ['quotes', 'list', filters],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(filters)) {
        const value = Array.isArray(v) ? v.join(',') : v
        if (value) params.set(k, value)
      }
      if (pageParam) params.set('cursor', pageParam)
      const qs = params.toString()
      return api(`/quotes${qs ? `?${qs}` : ''}`, quotePageSchema, { signal })
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  })
}

export const quoteQuery = (id: string) =>
  queryOptions({
    queryKey: ['quotes', 'detail', id],
    queryFn: ({ signal }) => api(`/quotes/${id}`, quoteSchema, { signal }),
  })

export function useCreatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePersonInput) =>
      api('/people', personSchema, { method: 'POST', json: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}

/**
 * Quote changes ripple into people, tags and labels (their quote counts), so
 * refresh them all. `quotesKey` narrows which quote queries are refetched.
 */
function invalidateQuoteViews(
  qc: QueryClient,
  quotesKey: readonly unknown[] = ['quotes'],
) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: quotesKey }),
    qc.invalidateQueries({ queryKey: ['people'] }),
    qc.invalidateQueries({ queryKey: ['tags'] }),
    qc.invalidateQueries({ queryKey: ['labels'] }),
  ])
}

export function useCreateQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateQuoteInput) =>
      api('/quotes', quoteSchema, { method: 'POST', json: input }),
    onSuccess: async () => {
      await invalidateQuoteViews(qc)
    },
  })
}

export const deletedQuotesQuery = queryOptions({
  queryKey: ['quotes', 'deleted'],
  queryFn: ({ signal }) => api('/quotes/deleted', quotePageSchema, { signal }),
})

export function useUpdateQuote(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateQuoteInput) =>
      api(`/quotes/${id}`, quoteSchema, { method: 'PATCH', json: input }),
    onSuccess: async (quote) => {
      qc.setQueryData(quoteQuery(id).queryKey, quote)
      await invalidateQuoteViews(qc, ['quotes', 'list'])
    },
  })
}

export function useDeleteQuote(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api(`/quotes/${id}`, z.undefined(), { method: 'DELETE' }),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: quoteQuery(id).queryKey })
      await invalidateQuoteViews(qc)
    },
  })
}

export function useRestoreQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api(`/quotes/${id}/restore`, quoteSchema, { method: 'POST' }),
    onSuccess: async () => {
      await invalidateQuoteViews(qc)
    },
  })
}

export const personQuery = (id: string) =>
  queryOptions({
    queryKey: ['people', 'detail', id],
    queryFn: ({ signal }) => api(`/people/${id}`, personSchema, { signal }),
  })

export const usersQuery = queryOptions({
  queryKey: ['users'],
  queryFn: ({ signal }) => api('/users', z.array(userRefSchema), { signal }),
})

export function useUpdatePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdatePersonInput) =>
      api(`/people/${id}`, personSchema, { method: 'PATCH', json: input }),
    onSuccess: async (person) => {
      qc.setQueryData(personQuery(id).queryKey, person)
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['people'] }),
        qc.invalidateQueries({ queryKey: ['quotes'] }),
      ])
    },
  })
}

export function useMergePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: MergePersonInput) =>
      api(`/people/${id}/merge`, personSchema, { method: 'POST', json: input }),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: personQuery(id).queryKey })
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['people'] }),
        qc.invalidateQueries({ queryKey: ['quotes'] }),
      ])
    },
  })
}
