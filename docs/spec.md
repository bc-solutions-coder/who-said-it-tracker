# Spec: Who Said It — friend-group quote tracker (v1)

## Problem Statement

Our friend group says memorable, ridiculous things constantly, and they get lost. Someone screenshots a group chat, someone else half-remembers a line from a road trip, and six months later nobody can recall who said it or why it was funny. The context — where we were, what prompted it — is what makes a quote land, and it is the first thing to disappear. There is no shared, private place where any of us can quickly capture a quote on our phone, attribute it to the right person, explain the context, and find it again later.

## Solution

A private, installable web app (PWA) for the friend group. Any member signs in through the group's existing Pangolin SSO, then can:

- Add a quote in a few taps: pick who said it, type what they said, optionally add context, when it was said, and tags.
- Browse a feed of quotes, filter by person or tag, and full-text search across quotes and their context.
- React to quotes with emoji.
- Install it to their phone's home screen, open it instantly, and browse previously loaded quotes even with no signal.

People who get quoted don't need an account — anyone can add a person by name. The app knows who is signed in (from Pangolin's forwarded identity), records who added each quote, and only lets the author or an admin edit or delete it.

## User Stories

### Access and identity

1. As a friend-group member, I want to sign in with the same Pangolin SSO I already use for our other homelab services, so that I don't need yet another password.
2. As a member, I want the app to recognise me automatically after Pangolin sign-in, so that I never fill in a registration form.
3. As a member, I want my display name taken from my SSO profile, so that quotes I add are attributed to me recognisably.
4. As a member, I want to see who is currently signed in, so that I know which identity my actions are recorded under.
5. As the admin, I want to designate admins by configuration, so that I can moderate content without relying on unverified proxy role headers.
6. As the admin, I want any request that did not come through Pangolin to be rejected, so that nobody can impersonate a member by forging identity headers.
7. As a developer, I want to run the app locally with a fake signed-in user, so that I can develop without running Pangolin.
8. As the admin, I want the server to refuse to start if the fake-user setting is enabled in production, so that a misconfiguration can't open the app to everyone.

### People

9. As a member, I want to add a new person by name, so that I can quote friends who never sign in to the app.
10. As a member, I want to be prevented from creating a duplicate person whose name differs only by case or surrounding whitespace, so that one friend's quotes aren't split across two entries.
11. As a member, I want to pick the speaker from a searchable list when adding a quote, so that attribution is fast on a phone.
12. As a member, I want to create a person inline from the speaker picker when they don't exist yet, so that I don't lose the quote while navigating elsewhere.
13. As a member, I want to see a list of everyone who has been quoted with their quote counts, so that I can see who the group's most quotable people are.
14. As a member, I want to open a person's page and see all of their quotes, so that I can relive their greatest hits.
15. As the admin, I want to rename a person, so that I can fix typos or update nicknames.
16. As the admin, I want to link a person to a signed-in user account, so that the app knows when a member is the subject of a quote.
17. As the admin, I want to merge two people into one, so that duplicates created before normalisation (or under nicknames) can be consolidated with their quotes intact.

### Quotes

18. As a member, I want to add a quote with the speaker and the exact words, so that the line is captured accurately.
19. As a member, I want to optionally add context explaining the situation, so that the quote still makes sense months later.
20. As a member, I want to optionally record the date the quote was said, separately from when I entered it, so that I can backfill old quotes.
21. As a member, I want my in-progress quote saved as a draft on my device, so that I don't lose it if saving fails or I get interrupted.
22. As a member, I want a clear error and my draft preserved when I try to save while offline, so that I can retry when I have signal.
23. As a member, I want to see a feed of quotes newest-first, so that I can catch up on what's been added.
24. As a member, I want the feed to load more quotes as I scroll, so that it stays fast as the collection grows.
25. As a member, I want to open a quote to see its full text, context, tags, reactions, who said it, who added it, and when, so that I get the whole story.
26. As a member, I want to edit a quote I added, so that I can fix mistakes or add context later.
27. As a member, I want to delete a quote I added, so that I can remove something posted by mistake.
28. As a member, I want to be unable to edit or delete quotes other people added, so that nobody's contribution gets changed behind their back.
29. As the admin, I want to edit or delete any quote, so that I can moderate the collection.
30. As the admin, I want deleted quotes kept (soft delete) and restorable, so that nothing is lost through accidents or disputes.
31. As the admin, I want to see a list of deleted quotes, so that I can find and restore them.
32. As a member, I want deleted quotes hidden from the feed, search, person pages, and tag pages, so that removed content actually disappears for everyone.

### Tags

33. As a member, I want to add freeform tags to a quote, so that I can group quotes by event or theme (e.g. roadtrip, wedding).
34. As a member, I want tags normalised (trimmed, lowercased, leading # removed), so that "#RoadTrip" and "roadtrip" are the same tag.
35. As a member, I want tag suggestions from existing tags while typing, so that we reuse tags instead of creating near-duplicates.
36. As a member, I want to tap a tag to see all quotes with it, so that I can browse a theme.
37. As a member, I want to see a list of all tags with counts, so that I can discover themes.
38. As a quote's author, I want to add or remove tags when editing, so that I can organise quotes after the fact.

### Search and filter

39. As a member, I want to full-text search across quote text and context, so that I can find a quote from a half-remembered phrase.
40. As a member, I want search to match word prefixes, so that typing part of a word still finds results.
41. As a member, I want to filter the feed by person, so that I can see only one friend's quotes.
42. As a member, I want to filter the feed by tag, so that I can see only one theme.
43. As a member, I want to combine search, person filter, and tag filter, so that I can narrow down precisely.
44. As a member, I want the current search and filters reflected in the URL, so that I can share or bookmark a filtered view with the group.
45. As a member, I want a friendly empty state when nothing matches, so that I know the search worked but found nothing.

### Reactions

46. As a member, I want to react to a quote with an emoji, so that I can show what I think without commenting.
47. As a member, I want tapping the same emoji again to remove my reaction, so that I can undo a reaction.
48. As a member, I want to see reaction counts per emoji on each quote, so that I can see what the group found funniest.
49. As a member, I want to see which emojis I've already reacted with, so that I know my own state.
50. As a member, I want to see who reacted with what, so that I know who appreciated it.
51. As a member, I want reactions limited to a fixed emoji set, so that the UI stays tidy and consistent.
52. As a member, I want a reaction to appear immediately when I tap it (optimistic update) and roll back if it fails, so that the app feels instant.

### PWA, offline, and sessions

53. As a member, I want to install the app to my phone's home screen, so that it feels like a native app.
54. As a member, I want the installed app to open instantly, even with no connection, so that I'm never staring at a blank screen.
55. As a member, I want quotes I've already loaded available to browse offline, so that I can show a quote to someone with no signal.
56. As a member, I want a visible indicator when I'm offline, so that I understand why saving is disabled.
57. As a member, I want a clear "session expired — tap to sign in" prompt when my Pangolin session lapses, so that the installed app never silently breaks.
58. As a member, I want tapping that prompt to take me through Pangolin sign-in and back into the app, so that recovery is one step.
59. As a member, I want to be told when a new version of the app is available and update with one tap, so that I'm not stuck on stale code.
60. As a member, I want the app to work well one-handed on a phone and also on desktop, so that I can use it anywhere.
61. As a member, I want data to refresh when I return to the app, so that I see quotes added while I was away.

### Operations

62. As the admin, I want to deploy the app as a single container on my homelab with Pangolin labels like my other services, so that it fits my existing setup.
63. As the admin, I want the container to expose no host ports, so that the only way in is through Pangolin.
64. As the admin, I want the database stored on a mounted volume, so that data survives container rebuilds.
65. As the admin, I want database schema changes applied automatically on startup, so that deploys are a single step.
66. As the admin, I want a health-check endpoint, so that Docker can tell whether the app is up.
67. As the admin, I want structured logs that include the acting user, so that I can trace what happened.
68. As a developer, I want one command to start the web and server in development, so that I can iterate quickly.
69. As a developer, I want the API contract defined once and shared by web and server, so that they can't drift apart.

## Implementation Decisions

### Architecture

- **pnpm workspace monorepo** (Node 24, pnpm 11) with tooling adopted from the owner's existing `bcordes` repo: oxlint (type-aware), oxfmt, husky + lint-staged, vitest, TypeScript strict.
- **Workspaces:**
  - **web app** — Vite + React 19 single-page app, TanStack Router (file-based) and TanStack Query, Tailwind CSS v4, `vite-plugin-pwa` (Workbox). A single-page app was chosen over SSR (e.g. TanStack Start) because an app-shell PWA caches and works offline far more reliably than server-rendered pages.
  - **server app** — Hono on Node, SQLite via better-sqlite3, Drizzle ORM and Drizzle migrations. In production it serves both `/api/*` and the built web assets, so the whole app is one origin (no CORS, one cookie domain under Pangolin).
  - **shared package** — Zod schemas and inferred TypeScript types forming the API contract (request bodies, query params, response shapes, the reaction emoji set, tag normalisation). Both web and server import from it.
  - **config package** — shared tsconfig base and lint/format configuration.
- **Deployment:** one Docker image (multi-stage build). docker-compose with Pangolin labels (`pangolin.proxy-resources.<name>.*`, `auth.sso-enabled=true`) matching the owner's existing homelab services, joined to the Newt network, **no published ports**, SQLite file on a mounted volume. Hosting moved from the earlier Cloudflare Workers + D1 idea because Pangolin SSO only protects traffic routed through Pangolin.

### Identity and authorization

- **Pangolin is the only authentication.** Wallow and in-app OIDC are not used. With SSO enabled, Pangolin forwards `Remote-User` (stable unique id), `Remote-Email`, and `Remote-Name` to the backend.
- An **identity middleware** on all `/api/*` routes:
  - Missing `Remote-User` → `401` JSON `{ error: "unauthenticated" }`.
  - Otherwise upserts the user keyed on `remote_user`, refreshing email/display name from headers and `last_seen_at`, and attaches the user to the request context.
- **Admins** come from the `ADMIN_REMOTE_USERS` env var (comma-separated `Remote-User` values). `Remote-Role` is deliberately not relied upon — Pangolin's documentation is inconsistent about it.
- **Dev mode:** `DEV_FAKE_USER` (with optional email/name) makes the middleware inject identity. The server refuses to start if it is set while `NODE_ENV=production`.
- **Header trust** relies on network isolation: the container is reachable only through the Newt tunnel. This is documented as a deployment requirement.
- **Authorization rules:** any signed-in user may read everything, create people, create quotes, and react. Editing or deleting a quote requires being its creator or an admin. Restoring deleted quotes, viewing the deleted list, renaming, linking, and merging people are admin-only. Violations return `403`.

### Data model (SQLite via Drizzle)

- **users** — id, remote_user (unique), email, display_name, created_at, last_seen_at. Admin status is not stored; it is derived from config on each request.
- **people** — id, name, name_key (normalised: trimmed, whitespace-collapsed, lowercased; unique), user_id (nullable link to users), created_by, created_at.
- **quotes** — id, person_id, text (required, non-empty, max 2,000 chars), context (optional, max 4,000 chars), said_at (optional date), created_by, created_at, updated_at, deleted_at (nullable; soft delete).
- **tags** — id, name (normalised, unique, max 40 chars, limited character set).
- **quote_tags** — (quote_id, tag_id) primary key.
- **reactions** — (quote_id, user_id, emoji) primary key, created_at. Emoji restricted to a fixed set defined in the shared package (initially 😂 💀 🔥 ❤️ 😬 🤔).
- **quotes_fts** — FTS5 external-content table over quote text and context, kept in sync by triggers. Search terms are tokenised and prefix-matched; user input is escaped so FTS syntax can't break queries.
- IDs are opaque strings (e.g. ULID-style), so the API never exposes sequential counts.

### API contract (JSON over HTTP, all under `/api`)

- `GET /me` → current user `{ id, displayName, email, isAdmin }`.
- `GET /people` → people with quote counts (excluding deleted quotes). `POST /people` `{ name }` → created person, or `409` with the existing person on a normalised-name collision.
- `PATCH /people/:id` (admin) — rename and/or link to a user. `POST /people/:id/merge` (admin) `{ intoId }` — moves quotes to the target and deletes the source.
- `GET /quotes?q=&personId=&tag=&cursor=&limit=` → `{ items, nextCursor }`, newest first, keyset-paginated cursor, deleted excluded. Each item includes person, creator, tags, reaction summary (emoji → count, whether the viewer reacted), and the viewer's `canEdit`.
- `GET /quotes/:id` → full quote including who reacted with what. Deleted → `404` (admin may see it).
- `POST /quotes` `{ personId, text, context?, saidAt?, tags[] }` → created quote. Tags are normalised and created on demand.
- `PATCH /quotes/:id` (author or admin) — partial update, including replacing tags.
- `DELETE /quotes/:id` (author or admin) — soft delete. `POST /quotes/:id/restore` (admin). `GET /quotes/deleted` (admin).
- `PUT /quotes/:id/reactions/:emoji` / `DELETE /quotes/:id/reactions/:emoji` — idempotent add/remove.
- `GET /tags?prefix=` → tags with counts, for browsing and autocomplete.
- `GET /health` (outside the identity middleware) → `200`.
- **Errors** use one shape: `{ error: string, details? }`. Validation failures are `400` with Zod issue details. Every request is validated against the shared schemas.

### Web app behaviour

- **Screens:** Feed (search box, person and tag filters, infinite scroll), Quote detail, Add/Edit quote (speaker combobox with inline create, tag input with autocomplete, optional context and date), People list, Person page, Tags list, Tag page, Admin "Deleted quotes" view.
- Search, person, and tag filters live in the URL search params (TanStack Router validated search).
- Reactions use optimistic TanStack Query mutations with rollback on error.
- Add/Edit forms persist a draft to local storage per form and clear it on successful save.

### PWA and offline

- `vite-plugin-pwa` generates the manifest (name, icons including maskable, `display: standalone`, theme colour) and a Workbox service worker.
- **App shell** (HTML/JS/CSS/icons) is precached. A navigation fallback serves the shell for client routes.
- **Read-only offline:** GET `/api/*` responses use network-first with a cache fallback. TanStack Query data is also persisted to IndexedDB so the last-seen feed renders offline. Mutations are **not** queued offline. Save buttons are disabled while offline, and drafts are kept.
- **Session expiry detection:** the API client treats as "session expired" any `/api/*` response that is a redirect, is a `401`, or whose content type isn't JSON (Pangolin's login page). It then shows a persistent banner. Tapping it does a full top-level navigation to the current URL so Pangolin can run its login flow.
- **Updates:** prompt-to-update. When a new service worker is waiting, show a "New version available — Refresh" toast.
- The manifest link uses `crossorigin="use-credentials"`. The deployment notes describe an optional Pangolin rule to bypass auth for the manifest and icons if iOS installation has trouble.

### Observability

- Structured JSON logs (request id, method, path, status, duration, acting user id). No quote text is logged.

## Testing Decisions

- **What makes a good test:** tests exercise external behaviour through public interfaces — HTTP requests and responses, or what a user sees and clicks — never internal functions, ORM calls, or component internals. A test should survive a refactor that preserves behaviour. Each test builds its own state through the public interface (or a minimal seed helper) against a fresh database.
- **Primary seam — the server's HTTP interface, called in-process.** The Hono app is built by a factory that takes its dependencies (database handle, config such as the admin list). Tests create it with a fresh in-memory SQLite database (migrations applied) and call `app.request()` with Pangolin identity headers set the way Pangolin would. This one seam covers identity and `401`s, user upsert, admin derivation, authorization (`403`s), people normalisation and merge, quote CRUD and soft delete/restore, tag normalisation, reactions idempotency, pagination, FTS search and filter combinations, validation errors, and the production guard on dev mode.
- **The same seam drives web tests.** Web tests render the full app (router + query client) with Testing Library and jsdom, with `fetch` routed straight into the in-process Hono app (`app.fetch`) backed by an in-memory database. UI tests therefore run against the real server and real data rules with no API mocks. Covered flows: add quote (including inline person creation and tags), edit/delete permissions shown correctly, search and filters reflected in the URL, reactions with optimistic update, draft persistence, and the session-expired banner (by routing a request to a non-JSON or redirect response).
- **Shared package:** exercised through the two seams above rather than tested in isolation, except pure normalisation rules (tag and person-name normalisation), which get small table-driven tests because they are a contract.
- **Playwright smoke suite (real browser, small):** service worker registers, manifest is valid and installable, the app shell loads offline after first visit, cached quotes render offline, the save button is disabled offline, and the session-expired banner appears when the API returns a login page.
- **Prior art:** the owner's `bcordes` repo — vitest workspace config, a shared test-utils package for setup and render helpers, Testing Library + jsdom, and a Playwright e2e suite in the web app. The same structure is adopted here.
- Lint, typecheck, and tests run in CI (GitHub Actions) on every push and PR.

## Out of Scope

- Offline creation/editing with a sync queue and conflict resolution (v1 is read-only offline).
- Random quote / quote of the day.
- Comments or threaded discussion on quotes.
- Push notifications (e.g. "new quote added").
- Real-time updates (SSE/WebSockets). Data refreshes on focus and on navigation instead.
- Media attachments (photos, audio, screenshots).
- Multiple groups / multi-tenancy. One deployment serves one friend group.
- Any authentication other than Pangolin SSO (Wallow, in-app OIDC, passwords, public share links).
- Importing quotes from chat exports.
- Automated database backups (the volume is backed up with existing homelab tooling; a backup sidecar may come later).
- Edit history / audit log of changes to quotes.

## Further Notes

- **Privacy:** the repository is private and must never contain real quote data — no seed files with real names or quotes, and no committed database files. Seed and test data use obviously fictional people.
- **Pangolin header list:** Pangolin's docs differ across versions on which identity headers are forwarded (`Remote-Role` in particular). Before deployment, verify on the live instance that `Remote-User`, `Remote-Email`, and `Remote-Name` arrive (a temporary debug endpoint or log line in a dev build is fine). The design relies only on `Remote-User`; email and name are optional enrichments.
- **Session lifetime:** set a long session duration on the Pangolin resource to minimise how often installed-app users see the session-expired banner.
- **SQLite** is appropriate for a friend group's write volume. Use WAL mode, and run the container as a single replica.
- Sources consulted for Pangolin behaviour: Pangolin docs "Forwarded Headers" and "Identity Providers" pages.
