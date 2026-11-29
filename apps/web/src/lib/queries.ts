import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import {
  meSchema,
  personSchema,
  quotePageSchema,
  quoteSchema,
  type CreatePersonInput,
  type CreateQuoteInput,
} from '@wsi/shared'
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

export interface QuoteFilters {
  q?: string | undefined
  personId?: string | undefined
  tag?: string | undefined
}

export function quotesQuery(filters: QuoteFilters = {}) {
  return infiniteQueryOptions({
    queryKey: ['quotes', 'list', filters],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v)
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

export function useCreateQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateQuoteInput) =>
      api('/quotes', quoteSchema, { method: 'POST', json: input }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['quotes'] }),
        qc.invalidateQueries({ queryKey: ['people'] }),
      ])
    },
  })
}
