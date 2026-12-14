# Deploying Aureon Capital AI

This repo is a **single full-stack Next.js app** — the UI and the API routes
(`/api/*`, including auth) are served by the **same** server on the **same**
domain. There is no separate backend service.

## ⚠️ About the two containers (platform.* and api.*)

Auth uses **same-origin cookies**. The whole app — pages **and** `/api/*` — must
be served from **one** domain. So:

- **`platform.aureoncapitalai.com`** → deploy this repo here. This is the app.
- **`api.aureoncapitalai.com`** → **not needed** by this codebase. There is no
  standalone API to run there. Leave it unused, or repurpose it later if you
  split out a dedicated backend. **Do not** try to serve the UI from one domain
  and the API from the other — that breaks login (cookies won't match).

Set `AUTH_URL` to the domain the app is actually served from
(`https://platform.aureoncapitalai.com`).

## Build

A `Dockerfile` is included. The container build:

1. `npm ci`
2. `prisma generate`
3. `npm run build` (Next.js production build)

On **start**, the container runs `prisma migrate deploy` (applies pending DB
migrations) and then `next start` on port `3000`.

No database connection is needed at build time — only at runtime.

## Required environment variables

Set these in the container's environment (Coolify → the app service → Environment):

| Variable          | Value                                                                 | Notes                                                        |
| ----------------- | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| `DATABASE_URL`    | `postgresql://USER:PASSWORD@HOST:5432/DBNAME?schema=public`           | Point at your Coolify Postgres service (use its internal host). |
| `AUTH_SECRET`     | a 32+ byte random string                                              | Generate: `openssl rand -hex 32`. **Keep secret.**           |
| `AUTH_URL`        | `https://platform.aureoncapitalai.com`                                | The public URL the app is served from.                       |
| `AUTH_TRUST_HOST` | `true`                                                                 | Required behind a reverse proxy (Coolify/Traefik).           |
| `PORT`            | `3000`                                                                 | Optional; defaults to 3000.                                  |

`.env` is **git-ignored** and is **not** in the repo — set the values above in
Coolify, not in a committed file.

## Community launch (Phase 1) — extra settings

**Google sign-in.** Create an OAuth client (type "Web application") in
Aureon's Google Cloud console and set on every container that serves the app:

| Variable             | Value                         |
| -------------------- | ----------------------------- |
| `AUTH_GOOGLE_ID`     | the OAuth client ID           |
| `AUTH_GOOGLE_SECRET` | the OAuth client secret       |

Authorized redirect URI:
`https://platform.aureoncapitalai.com/api/auth/callback/google`.
The "Continue with Google" button only appears once both are set.

**Email (password reset).** Any SMTP provider works: AWS SES (SMTP
credentials), Resend (`smtp.resend.com`), Google Workspace, etc.

| Variable    | Value                                                  |
| ----------- | ------------------------------------------------------ |
| `SMTP_HOST` | e.g. `email-smtp.eu-west-1.amazonaws.com`              |
| `SMTP_PORT` | `587` (default) or `465`                               |
| `SMTP_USER` | SMTP username                                          |
| `SMTP_PASS` | SMTP password                                          |
| `MAIL_FROM` | `Aureon Capital AI <no-reply@aureoncapitalai.com>`     |

Until `SMTP_HOST` and `MAIL_FROM` are set, reset emails are **not sent**; the
link is written to the server log instead. Admins can always issue a temporary
password from **Admin → Recent Users → Reset password**.

**Onboarding.** Every member, including existing accounts, goes through
`/welcome` once on their next sign-in (handle, spaces, guidelines). The
guidelines and disclaimer text live in `src/lib/community-guidelines.ts`
(marked DRAFT until approved).

Migrations 12–16 also tidy existing data: handles are lowercased, and handles
that are invalid or duplicated (the oldest account keeps it) are cleared so
those members pick a new one at `/welcome`. Posts filed under a community name
that isn't one of the spaces move to a new "General" space.

**Unfinished sections.** Billing, Markets, News Trading, Trading Journal,
Backtesting and the AI chat assistant show "Coming soon". Switch each one on in
`src/lib/launch.ts` when it is ready.

## Postgres on Coolify

1. In your Coolify project, add a **PostgreSQL** service (one click).
2. Copy its connection string into the app's `DATABASE_URL`. Use the
   **internal** hostname (service name) so the app talks to the DB over the
   private network, e.g. `postgresql://postgres:PASS@aureon-db:5432/postgres?schema=public`.
3. The app applies the schema automatically on first boot via
   `prisma migrate deploy` (see `prisma/migrations/`).

## Migrations with two containers (important)

Both containers build the **same image** and share **one database**, so only
**one** should apply migrations. Set on the container that should NOT migrate:

```
RUN_MIGRATIONS=false
```

Recommended: let the **API** container run migrations (leave `RUN_MIGRATIONS`
unset there) and set `RUN_MIGRATIONS=false` on the **frontend** container. Both
containers must build **this same repo at the same commit** so their
`prisma/migrations/` folders are identical — otherwise they conflict.

If a migration gets stuck in a failed state (`P3009`) and you have no data worth
keeping, reset the schema and redeploy:

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

## After deploy — create your first account

There is no seeded user. Visit `https://platform.aureoncapitalai.com/signup`,
create an account (password ≥ 8 chars), and you're in. All routes are protected;
signed-out visitors are redirected to `/login`.

To make a user an **admin**, set their `role` to `admin` in the DB:

```sql
UPDATE "User" SET role = 'admin' WHERE email = 'you@example.com';
```

## Two-container split (frontend + API) — extra vars

The **Watchlists** feature is a real DB-backed API that the browser can call on
the API container. To route data calls to `api.*` (rather than same-origin):

**Frontend image build arg** (NEXT_PUBLIC_* is baked in at build time):

```
--build-arg NEXT_PUBLIC_API_URL=https://api.aureoncapitalai.com
```

In Coolify, set `NEXT_PUBLIC_API_URL=https://api.aureoncapitalai.com` as a
**build-time** variable on the frontend service. Leave it empty to keep data
calls same-origin.

**API container runtime env** — allow the frontend origin through CORS:

| Variable         | Value                                      |
| ---------------- | ------------------------------------------ |
| `ALLOWED_ORIGIN` | `https://platform.aureoncapitalai.com`     |

Both containers still need the shared vars from the tables above (same
`AUTH_SECRET`, same `DATABASE_URL`, `AUTH_COOKIE_DOMAIN=.aureoncapitalai.com`).
The shared cookie + CORS let the logged-in session work on cross-origin calls to
`api.*`.

## Third container — AI Trading Coach (Trading Journal & Backtesting)

The **Trading Journal** and **Backtesting** tabs under AI Solutions are powered
by the Python service in [`aureon-ai-trading-coach-main/`](aureon-ai-trading-coach-main).
It runs as its **own container** and is **never exposed to the browser** — the
Next API proxies to it at `/api/coach/*`, injecting a shared secret and the
signed-in user's id so each user's trades live in a separate SQLite database.

**Create a third Coolify service** from this repo with:

- **Build context / Dockerfile:** `aureon-ai-trading-coach-main/Dockerfile`
- **Internal only:** do **not** give it a public domain. Let the API container
  reach it over Coolify's internal network (e.g. `http://coach:8000`). If you do
  expose it, the `COACH_SECRET` below is what protects it.
- **Persistent volume** mounted at `/data` (per-account databases live there).

**Coach container runtime env:**

| Variable       | Value                                  | Notes                                  |
| -------------- | -------------------------------------- | -------------------------------------- |
| `COACH_SECRET` | a long random string                   | Same value the API container sends     |
| `COACH_DB_DIR` | `/data`                                | Matches the mounted volume (default)   |

**API container — add these so it can reach the coach:**

| Variable       | Value                                  |
| -------------- | -------------------------------------- |
| `COACH_URL`    | `http://coach:8000` (internal address) |
| `COACH_SECRET` | the **same** random string as above    |

Generate the secret like `AUTH_SECRET` (e.g. `openssl rand -hex 32`). Until
`COACH_URL` is set, the Journal/Backtesting tabs stay in "coming soon" mode and
nothing breaks. Once it's set, users can upload MetaTrader 5 / Exness trade CSVs
and get live performance stats and an AI coach report.

## News-trading engine (AI Solutions → News Trading)

The News Trading tab detects market-moving news, alerts users instantly, and
runs each user's automated-trade rules. Orders are **simulated** until an MT5
execution bridge is connected — see the caveat at the bottom.

**Feeding it news.** External collectors post raw items to a secret-gated
webhook. Set one env var on the **API container**:

| Variable             | Value                | Notes                              |
| -------------------- | -------------------- | ---------------------------------- |
| `NEWS_INGEST_SECRET` | a long random string | Collectors send it as `X-Ingest-Secret` |

Post a signal like:

```
curl -X POST https://api.aureoncapitalai.com/api/news-signals/ingest \
  -H "Content-Type: application/json" \
  -H "X-Ingest-Secret: <your secret>" \
  -d '{"source":"x","author":"@realDonaldTrump","headline":"New 25% tariffs on all imports"}'
```

The engine classifies the instrument/direction/impact automatically (you can
also pass those fields to override). Wire this to an X/Twitter poller, a
financial-news API poller, or an AI curator. **Admins** can also push a test
signal straight from the News Trading tab with no external tooling.

**Auto-trade & the MT5 bridge (important).** Each user sets guardrails in the
tab (master kill-switch, max lot, min confidence, min impact, instrument
allowlist). When a signal clears a user's thresholds an order is created — but
because no MT5 execution path is connected, every order is recorded with status
`simulated`. Making orders **live** is a separate, deliberate step: connect a
bridge (a MetaTrader5 terminal via its Python package, or a broker/cloud API
such as MetaApi.cloud) and swap the simulated write in `src/lib/news-ingest.ts`
for the real order call. Nothing touches a real account until you do this.

## What's real vs. mock

- **Real (database-backed)**: auth (email/password and Google), onboarding,
  community spaces, posts, comments, votes, reports and moderation,
  notifications, watchlists, events, articles and comments, Academy, investor
  inquiries, AI service requests, admin user management.
- **Coming soon (hidden behind `src/lib/launch.ts`)**: billing, markets, news
  trading, trading journal, backtesting, AI chat assistant.
- **Still sample data (admin-only screens)**: the admin portal's Platform
  Overview, Recent Activity, Management Cards, Recent AI Projects, Analytics,
  System Status and Quick Actions panels.
