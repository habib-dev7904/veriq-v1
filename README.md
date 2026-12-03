# VERIQ — AI Agent Integration Testing

Test whether your AI agents complete tasks correctly. Connect an existing agent over HTTP, define a task and expected outcome, run it, and inspect exactly what happened.

## Run locally

Requires Node 20+ and Docker (or any PostgreSQL 14+).

```bash
npm install
cp server/.env.example server/.env
cp web/.env.example web/.env
npm run db:up
npm run db:deploy
npm run dev
```

If you are upgrading an existing local Veriq database that already has the original tables but has no Prisma migration history, back it up first, then run this once before `npm run db:deploy`:

```bash
npx prisma migrate resolve --applied 20261201000000_init --schema server/prisma/schema.prisma
```

Open http://localhost:5173 and create an account. The first account claims any projects that existed before authentication, preserving the previous shared workspace. Later accounts receive a new, private project.

For local development, `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` can be left empty; email/password authentication will work. To enable Google sign-in, create a Google OAuth **Web application** client ID, add `http://localhost:5173` to its Authorized JavaScript origins, and set the same client ID in both environment files.

## Production deployment

1. Set `DATABASE_URL` to your existing PostgreSQL database.
2. Set `JWT_SECRET` to a unique, random secret of at least 32 characters.
3. Set `CORS_ORIGIN` to the exact frontend origin(s), comma-separated if needed.
4. Set `GOOGLE_CLIENT_ID` on the API and `VITE_GOOGLE_CLIENT_ID` on the frontend to the same Google OAuth Web Client ID.
5. Set `VITE_API_URL` to the backend origin without `/api`, or configure the frontend host to proxy `/api` to the backend.
6. For a **new empty database**, run `npm run db:deploy`. For an existing database created by the old Veriq version (and with no Prisma migration history), back it up first, mark the baseline as already applied with `npx prisma migrate resolve --applied 20261201000000_init --schema server/prisma/schema.prisma`, then run `npm run db:deploy`. The auth migration adds nullable ownership and does not delete existing project data.
7. Set `BLOCK_PRIVATE_HOSTS=true` and `ENABLE_DEMO_AGENT=false` on the hosted API.

The browser sends the HTTP-only session cookie with API requests. The API is configured for credentialed CORS and cross-site secure cookies in production. For the most reliable browser support, proxy `/api` through the frontend's own origin (or use a shared custom site domain); browsers may restrict third-party cookies when the frontend and API are on unrelated hosting domains.

## Authentication and workspace isolation

- Email/password registration and login use bcrypt password hashes.
- Google sign-in verifies the ID token server-side against the configured OAuth client ID and requires a verified Google email.
- Sessions use signed JWTs in HTTP-only, secure production cookies.
- Every protected API route authenticates the user.
- Projects are owned by a user. Agent, test, dashboard, and run queries are scoped through the owning project.
- A request using another user's project, agent, test, or run ID returns not found.
- Existing projects have a nullable `userId` during the safe migration. The first account created claims those legacy projects once. After that, new accounts cannot see them.

## How it works

- **Agent connection**: URL, method, headers, a JSON body template containing `{{task}}`, a timeout, an *output path* (dot path to the final answer, `$` for plain text) and an optional *tool-calls path*. Tool calls may be flat (`{name, arguments, result}`) or OpenAI-style (`{function:{name, arguments}}`).
- **Evaluation** is deterministic. The expected outcome must appear in the response (case-insensitive), plus optional criteria: contains, not contains, equals, regex, tool called, tool not called, max duration. Every check reports why it passed or failed.
- **Run statuses**: `PASSED`, `FAILED` (a check failed), `ERROR` (timeout, network, non-2xx, bad mapping, blocked URL). Errors keep the raw response for debugging.
- **History**: every run is stored; re-run from the test or run page; compare any two runs, or a run with its predecessor.

## Safety notes

- The server only makes outbound HTTP requests; no user code is executed. Redirects are not followed; responses are size-capped.
- Header values that look like credentials are masked in API responses and never stored in run snapshots. They are stored in plaintext in the database; use encrypted storage or a secrets manager before offering this as a public production service.
- Keep `BLOCK_PRIVATE_HOSTS=true` on hosted deployments and restrict outbound network access at the infrastructure layer.

## Layout

```text
server/  Express + Prisma (routes/, services/runner.ts, lib/)
web/     React + Vite + Tailwind (pages/, components/)
```

## Known limitations

- Runs execute inside the request (bounded by the agent timeout); no queue. A crash mid-run can leave a `RUNNING` row.
- Team workspaces, invitations, password reset, email verification, and account deletion are not included yet.
- User-supplied regexes are length- and input-bounded but not sandboxed.
