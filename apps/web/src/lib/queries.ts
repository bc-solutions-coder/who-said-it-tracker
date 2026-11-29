import { queryOptions } from '@tanstack/react-query'
import { meSchema } from '@wsi/shared'
import { api } from './api'

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: ({ signal }) => api('/me', meSchema, { signal }),
  staleTime: 5 * 60_000,
})
