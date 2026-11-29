import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'
import { DeletedQuotesPage } from './routes/admin-deleted'
import { EditQuotePage } from './routes/edit-quote'
import { z } from 'zod'
import { labelColorSchema, sortLabelColors } from '@quotable/shared'
import { FeedPage } from './routes/feed'
import { NewQuotePage } from './routes/new-quote'
import { QuoteDetailPage } from './routes/quote-detail'
import { PeoplePage, PersonPage } from './routes/people'
import { RootLayout } from './routes/root'
import { TagPage, TagsPage } from './routes/tags'

export interface RouterContext {
  queryClient: QueryClient
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

const optionalText = z.string().trim().min(1).optional().catch(undefined)

export const feedSearchSchema = z.object({
  q: optionalText,
  personId: optionalText,
  tag: optionalText,
  // A list of colours. Also accepts a hand-typed "red,blue"; unknown
  // colours are dropped and an empty list means no label filter.
  labels: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.split(',') : v),
      z.array(z.unknown()),
    )
    .transform((v) =>
      v.flatMap((c) => {
        const color = labelColorSchema.safeParse(c)
        return color.success ? [color.data] : []
      }),
    )
    .transform((v) => (v.length ? sortLabelColors(v) : undefined))
    .optional()
    .catch(undefined),
})
export type FeedSearch = z.infer<typeof feedSearchSchema>

const feedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: feedSearchSchema,
  component: FeedPage,
})

const newQuoteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/quotes/new',
  component: NewQuotePage,
})

const quoteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/quotes/$quoteId',
  component: QuoteDetailPage,
})

const editQuoteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/quotes/$quoteId/edit',
  component: EditQuotePage,
})

const deletedQuotesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/deleted',
  component: DeletedQuotesPage,
})

const tagsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tags',
  component: TagsPage,
})

const tagRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tags/$tag',
  component: TagPage,
})

const peopleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/people',
  component: PeoplePage,
})

const personRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/people/$personId',
  component: PersonPage,
})

const routeTree = rootRoute.addChildren([
  peopleRoute,
  personRoute,
  tagsRoute,
  tagRoute,
  feedRoute,
  newQuoteRoute,
  quoteRoute,
  editQuoteRoute,
  deletedQuotesRoute,
])

export function createAppRouter(opts: {
  queryClient: QueryClient
  history?: RouterHistory
}) {
  return createRouter({
    routeTree,
    context: { queryClient: opts.queryClient },
    history: opts.history,
    defaultPreload: 'intent',
    scrollRestoration: true,
  })
}

export type AppRouter = ReturnType<typeof createAppRouter>

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}
