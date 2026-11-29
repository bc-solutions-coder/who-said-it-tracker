import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { SessionExpiredError } from './lib/api'
import type { AppRouter } from './router'

export { createAppRouter } from './router'

export function createAppQueryClient(
  overrides: { retry?: boolean | number } = {},
) {
  return new QueryClient({
    defaultOptions: {
      queries: {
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

export function App(props: { router: AppRouter; queryClient: QueryClient }) {
  return (
    <QueryClientProvider client={props.queryClient}>
      <RouterProvider router={props.router} />
    </QueryClientProvider>
  )
}
