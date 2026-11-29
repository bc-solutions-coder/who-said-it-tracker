# Deploying to the homelab

The app runs as one container behind Pangolin. Pangolin does all
authentication (SSO) and forwards the signed-in user's identity as headers;
the container publishes no ports and is reachable only through the Newt
tunnel.

## Network isolation is required

The server trusts the `Remote-User`, `Remote-Email` and `Remote-Name`
headers **without checking them**. That is safe only because nothing except
Pangolin can reach the container. If anything else can reach it, anyone can
send `Remote-User: <admin>` and act as that user.

- Never add a `ports:` mapping to `docker-compose.yml`.
- Attach the container only to the Newt network (plus networks nothing else
  can reach).
- Don't expose it through another reverse proxy.

Requests with no `Remote-User` get `401`. That is a fallback, not a defence
against forged headers.

## How the image gets built

Every push to `main` runs CI. Once formatting, lint, types, unit tests,
Playwright and the container smoke test pass, the `publish` job pushes the
image to GitHub's container registry for both `linux/amd64` and
`linux/arm64`:

- `ghcr.io/bc-solutions-coder/quotable:latest`
- `ghcr.io/bc-solutions-coder/quotable:sha-<commit>` (to pin or roll back)

The repository is private, so the image is private too. The homelab needs a
token to pull it (step 1 below).

## First deploy (Dockhand)

1. **Registry access.** On GitHub, create a classic personal access token
   with only the `read:packages` scope. In Dockhand, add a registry:
   `ghcr.io`, your GitHub username and that token.
2. **Create the stack.** Either point a git-backed stack at this repo (compose
   path `docker-compose.yml`, branch `main`), or paste
   `docker-compose.yml` into a new stack.
3. **Set the stack's environment variables:**
   - `QUOTABLE_DOMAIN`: the hostname Pangolin will serve, e.g.
     `quotes.example.com`. Required; the stack won't start without it.
   - `ADMIN_REMOTE_USERS`: comma-separated `Remote-User` values for admins.
     If you don't know yours yet, leave it blank and see "Verify identity
     headers" below.
   - `NEWT_NETWORK`: only if your Newt network isn't called `newt`.
   - `QUOTABLE_TAG`: optional, e.g. `sha-1a2b3c4` to pin a version. Defaults
     to `latest`.
4. **Deploy.** It should reach `healthy` within a few seconds. The logs show
   one JSON line per request.

Dockhand needs nothing else: there is no `.env` file to copy, and only the
variables above reach the container.

The Pangolin labels create the resource with SSO enabled, pointing at port
3001 on the container. Newt reads those labels through the
Docker socket, so it must run on the same host with socket access enabled.

### Without Dockhand

The same file works with plain compose. On the host, put
`docker-compose.yml` in a folder, create a `.env` next to it with the
variables above, run `docker login ghcr.io` once with the token, then
`docker compose up -d`.

## Verify identity headers (do this once)

Pangolin's docs differ between versions on which headers it forwards. The app
needs only `Remote-User`; email and name are nice to have.

1. Sign in through Pangolin and open `https://<QUOTABLE_DOMAIN>/api/me`.
2. You should see JSON like
   `{"id":"…","displayName":"Your Name","email":"you@…","isAdmin":false}`.
   - A response means `Remote-User` arrived. A `401` means it didn't: check
     that SSO is enabled on the resource.
   - `displayName` comes from `Remote-Name`. If it shows your username
     instead, `Remote-Name` isn't being forwarded.
   - `email` is `null` if `Remote-Email` isn't forwarded.
3. To find your `Remote-User` value for `ADMIN_REMOTE_USERS`, look in your
   Pangolin user details, or temporarily run
   this in the container's console (Dockhand) or via `docker exec -it quotable`:
   `node -e "const db=new (require('better-sqlite3'))('/data/quotable.db');console.log(db.prepare('select remote_user, display_name from users').all())"`.
   Set `ADMIN_REMOTE_USERS` and redeploy the stack.
   `/api/me` should now show `"isAdmin":true`.

## Pangolin resource settings

- **Session lifetime:** set a long session duration on the resource (weeks,
  if your Pangolin version allows it). When a session lapses, the installed
  app shows "Session expired — tap to sign in"; a longer session means that
  happens less often.
- **iOS install (optional):** the manifest is requested with credentials
  (`crossorigin="use-credentials"`), which normally works. If iOS "Add to
  Home Screen" shows a blank icon or the wrong name, let the manifest and
  icons bypass SSO by uncommenting the `rules[…]` labels in
  `docker-compose.yml`. They match only `/manifest.webmanifest` and `/*.png`,
  which contain no quote data.

## Operations

- **Data:** SQLite at `/data/quotable.db` on the `quotable-data`
  volume, in WAL mode. Keep a single replica; SQLite has one writer.
- **Migrations** run automatically when the container starts.
- **Backups:** take a consistent copy with SQLite's online backup, for example
  `docker exec quotable node -e "new (require('better-sqlite3'))('/data/quotable.db').backup('/data/backup.db').then(()=>console.log('ok'))"`,
  then copy `backup.db` off the volume. Don't copy the live `.db` file on its
  own while the app runs, because the `-wal` file holds recent writes.
- **Logs** go to stdout as JSON, one line per request:
  `requestId`, `method`, `path` (no query string), `status`, `durationMs`
  and `userId`. Request bodies are never logged, so quote text never appears.
  Healthy `/health` checks aren't logged. Requests carry an `X-Request-Id`
  (taken from the proxy if it sends one, generated otherwise), which is
  echoed in the response.
- **Health:** `GET /health` returns `{"ok":true}`; the Docker healthcheck
  uses it.
- **Updates:** push to `main` and wait for CI's `publish` job, then redeploy
  the stack in Dockhand (or `docker compose up -d`). The stack uses
  `pull_policy: always`, so a redeploy always fetches the newest image.
  Installed apps show "A new version is available — Refresh" within an hour,
  or on next launch.
- **Rollback:** set `QUOTABLE_TAG` to an earlier `sha-…` tag and redeploy.
  Migrations only move forward, so roll back only to a version from after
  the last schema change.
