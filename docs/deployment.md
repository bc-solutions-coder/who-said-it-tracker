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

## First deploy

1. On the homelab host, clone the repo (or copy the `Dockerfile`,
   `docker-compose.yml`, `.dockerignore` and the source).
2. `cp .env.example .env`, then set:
   - `WSI_DOMAIN`: the hostname Pangolin will serve, e.g. `quotes.example.com`.
   - `ADMIN_REMOTE_USERS`: comma-separated `Remote-User` values for admins.
     If you don't know your value yet, see "Verify identity headers" below.
   - `NEWT_NETWORK`: if your Newt network isn't called `newt`.
   - **Comment out the `DEV_FAKE_*` lines.** The server refuses to start in
     production while `DEV_FAKE_USER` is set.
3. `docker compose up -d --build`
4. Watch it come up: `docker compose ps` (it should reach `healthy`) and
   `docker compose logs -f`.

The Pangolin labels create the resource with SSO enabled, pointing at port
3001 on the container.

## Verify identity headers (do this once)

Pangolin's docs differ between versions on which headers it forwards. The app
needs only `Remote-User`; email and name are nice to have.

1. Sign in through Pangolin and open `https://<WSI_DOMAIN>/api/me`.
2. You should see JSON like
   `{"id":"…","displayName":"Your Name","email":"you@…","isAdmin":false}`.
   - A response means `Remote-User` arrived. A `401` means it didn't: check
     that SSO is enabled on the resource.
   - `displayName` comes from `Remote-Name`. If it shows your username
     instead, `Remote-Name` isn't being forwarded.
   - `email` is `null` if `Remote-Email` isn't forwarded.
3. To find your `Remote-User` value for `ADMIN_REMOTE_USERS`, look in your
   Pangolin user details, or temporarily run
   `docker compose exec who-said-it node -e "const db=new (require('better-sqlite3'))('/data/who-said-it.db');console.log(db.prepare('select remote_user, display_name from users').all())"`.
   Set `ADMIN_REMOTE_USERS`, then run `docker compose up -d` again.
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

- **Data:** SQLite at `/data/who-said-it.db` on the `who-said-it-data`
  volume, in WAL mode. Keep a single replica; SQLite has one writer.
- **Migrations** run automatically when the container starts.
- **Backups:** take a consistent copy with SQLite's online backup, for example
  `docker compose exec who-said-it node -e "new (require('better-sqlite3'))('/data/who-said-it.db').backup('/data/backup.db').then(()=>console.log('ok'))"`,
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
- **Updates:** `git pull && docker compose up -d --build`. Installed apps
  show "A new version is available — Refresh" within an hour, or on next
  launch.
