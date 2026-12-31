# Railway staging, production, and backups

Hobby plan notes for the Meghadootam API and PostgreSQL database.

## Environments

Keep two Railway environments:

1. **Staging** — a copy of the API and a separate Postgres database. Use this for beta testers and seed data.
2. **Production** — the live API at `https://meghadootam-production.up.railway.app` and the live database.

Do not seed or run end-to-end tests against production.

## Production variables

On the production API service, set:

- `DATABASE_URL` from the production Postgres plugin
- `NODE_ENV=production`
- `AUTH_MODE=clerk`
- `CLERK_SECRET_KEY` matching the live Clerk instance
- `CORS_ORIGIN=https://meghadootam.vercel.app`
- `JWT_SECRET` only if a non-Clerk path is still enabled
- `DEV_BYPASS_VERIFICATION=false`
- `VIDEO_PROVIDER=stub` until the Zoom keys below are added
- `VIDEO_PROVIDER=zoom` after the Zoom keys are saved
- `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `ZOOM_HOST_USER_ID` from a Zoom Server-to-Server OAuth app
- `ZOOM_HOST_USER_ID` is the Zoom user email that will host the group meetings
- `ADMIN_HANDLES` for report reviewers
- `PERSONA_API_KEY`, `PERSONA_TEMPLATE_ID`, `PERSONA_WEBHOOK_SECRET` when Persona is ready
- `SENTRY_DSN` if you want API error tracking
- `SENTRY_ENVIRONMENT=production`

On Vercel, keep:

- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_API_URL=https://meghadootam-production.up.railway.app`
- `VITE_SENTRY_DSN` if you want website error tracking

## Jobs

Add a cron service from `/jobs` with schedule `*/15 * * * *` and the same `DATABASE_URL`. That job dissolves unfinished Cloud Notes after 24 hours.

## Backups

1. Open the Railway Postgres service.
2. Turn on automated backups if the Hobby plan shows that option.
3. Before a risky migration, create a manual snapshot or download a dump.
4. Keep staging data separate so a bad seed cannot touch production.

Example dump from a machine that can reach the database:

```bash
pg_dump "$DATABASE_URL" > meghadootam-backup.sql
```

Restore only into staging first.
