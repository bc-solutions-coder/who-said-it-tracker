import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  PersistQueryClientProvider,
  type PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client'
import { RouterProvider } from '@tanstack/react-router'
import { SessionExpiredError } from './lib/api'
import type { AppRouter } from './router'

export { createAppRouter } from './router'

export function createAppQueryClient(
  overrides: { retry?: boolean | number; gcTime?: number } = {},
) {
  return new QueryClient({
    defaultOptions: {
      // Writes are never queued offline: a write either reaches the server now
      // or fails visibly (TanStack's default would pause and replay it later).
      mutations: { networkMode: 'always' },
      queries: {
        // Let requests reach the service worker even when offline, so its
        // cached API responses can answer.
        networkMode: 'offlineFirst',
        ...(overrides.gcTime !== undefined && { gcTime: overrides.gcTime }),
        refetchOnWindowFocus: true,
        retry: (count, error) =>
          !(error instanceof SessionExpiredError) &&
          (overrides.retry === undefined
            ? count < 2
            : typeof overrides.retry === 'number'
              ? count < overrides.retry
              : overrides.retry),
      },
    },
  })
}

export function App(props: {
  router: AppRouter
  queryClient: QueryClient
  persist?: Omit<PersistQueryClientOptions, 'queryClient'>
}) {
  if (props.persist) {
    return (
      <PersistQueryClientProvider
        client={props.queryClient}
        persistOptions={props.persist}
      >
        <RouterProvider router={props.router} />
      </PersistQueryClientProvider>
    )
  }
  return (
    <QueryClientProvider client={props.queryClient}>
      <RouterProvider router={props.router} />
    </QueryClientProvider>
  )
}
