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
image to GitHub's container registry for `linux/amd64` and `linux/arm64`:

- `ghcr.io/bc-solutions-coder/quotable:latest`
- `ghcr.io/bc-solutions-coder/quotable:sha-<commit>` (to pin or roll back)

The image package is **public** so the host can pull it without a login or
build tooling. It contains only the built app: `.dockerignore` keeps `.env`
files, database files and `data/` folders out of the build, and CI builds
from a clean checkout. Quotes live only on the host's volume, and every
request still goes through Pangolin SSO. The repository itself stays private.

## First deploy (Dockhand)

1. **Create the stack** from this repo (git-backed: branch `main`, compose
   file `docker-compose.yml`; the private repo needs a git credential with a
   classic token scoped to `repo` only), or paste `docker-compose.yml` into a
   new stack.
2. **Deploy options:** Build **off**; "Always pull latest images" **on**.
3. **Set the stack's environment variables:**
   - `QUOTABLE_DOMAIN`: the hostname Pangolin will serve, e.g.
     `quotes.example.com`. Required; the stack won't start without it.
   - `ADMIN_REMOTE_USERS`: comma-separated `Remote-User` values for admins
     (usually their Pangolin email; letter case doesn't matter).
     If you don't know yours yet, leave it blank and see "Verify identity
     headers" below.
   - `QUOTABLE_SSO_ROLE`: the Pangolin role whose members may sign in
     (default `Member`). Put your friends in this role in Pangolin. Pangolin
     admins always get in.
   - `NEWT_NETWORK`: only if your Newt network isn't called `newt`.
   - `QUOTABLE_TAG`: optional, e.g. `sha-1a2b3c4` to pin a version.
4. **Deploy.** It should reach `healthy` within seconds.

Only the variables above reach the container. The Pangolin labels create the
resource with SSO enabled, pointing at port 3001 on the container, and allow
the `QUOTABLE_SSO_ROLE` role. Newt re-applies the labels on every redeploy,
so grant access through that role rather than by adding users to the
resource in the dashboard, which a redeploy can undo. Newt reads
those labels through the Docker socket, so it must run on the same host with
socket access enabled.

### Without Dockhand

Put `docker-compose.yml` in a folder on the host with a `.env` holding the
variables above, then `docker compose up -d`.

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
- **Updates:** push to `main`, wait for CI's `publish` job, then redeploy the
  stack (or `docker compose up -d`). A redeploy always pulls the newest image.
  Installed apps show "A new version is available — Refresh" within an hour,
  or on next launch.
- **Rollback:** set `QUOTABLE_TAG` to an earlier `sha-…` tag and redeploy. Migrations only
  move forward, so roll back only to a version from after the last schema
  change.
