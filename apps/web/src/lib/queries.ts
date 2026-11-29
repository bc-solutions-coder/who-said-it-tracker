import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import {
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
  type UpdateQuoteInput,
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
        qc.invalidateQueries({ queryKey: ['tags'] }),
      ])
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
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['quotes', 'list'] }),
        qc.invalidateQueries({ queryKey: ['people'] }),
        qc.invalidateQueries({ queryKey: ['tags'] }),
      ])
    },
  })
}

export function useDeleteQuote(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api(`/quotes/${id}`, z.undefined(), { method: 'DELETE' }),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: quoteQuery(id).queryKey })
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['quotes'] }),
        qc.invalidateQueries({ queryKey: ['people'] }),
        qc.invalidateQueries({ queryKey: ['tags'] }),
      ])
    },
  })
}

export function useRestoreQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api(`/quotes/${id}/restore`, quoteSchema, { method: 'POST' }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['quotes'] }),
        qc.invalidateQueries({ queryKey: ['people'] }),
        qc.invalidateQueries({ queryKey: ['tags'] }),
      ])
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
