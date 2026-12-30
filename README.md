# Meghadootam

Community-first social discovery on the Smart Meetup engine. The website is the browser app. The Flutter app is the icon you install on a phone.

## Open the website

Two terminals:

```bash
cd server
npm run dev
```

```bash
cd web
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

The API runs at [http://localhost:3001/health](http://localhost:3001/health). Port 3000 is left free because another local app already uses it.

Sign-in uses Clerk. Put `VITE_CLERK_PUBLISHABLE_KEY` in `web/.env` and `CLERK_SECRET_KEY` in `server/.env`, then restart both apps.

On a phone, open the same site from the computer’s network address. On a wide screen the navigation sits on the left, like a website. On a narrow screen it sits at the bottom, like the phone app.

## What is built

- Prompt 1: Node API, Prisma, PostgreSQL, `/health`, instance config, jobs worker
- Prompt 2: email sign-in, light and dark theme, five pages
- Prompt 3: onboarding, private profile, public handle-only profile
- Prompt 4: Cloud Notes, 3 men + 3 women join rules, tests
- Prompt 5: 24-hour Cloud Note dissolution, private dissolve notices, VideoProvider stub
- Prompt 6: group lounges, masked chat, mutual direct connections
- Prompt 7: Persona or sandbox verification, block, report, privacy toggles, admin reports
- Prompt 8: hosted events, profile and badge wall, in-app notifications
- Prompt 9: loading skeletons, empty states, 3+3 celebration, drifting cards, contrast and overflow fixes, API rate limits and privacy checks
- Prompt 10: 12-user seed, closed-beta end-to-end tests, Sentry hooks, privacy and terms drafts, store listings, and brand icon/splash assets
- Public website: Home, How it works, Community, Safety, Contact, Privacy, Terms, Sign in, Sign up

## Hosting

- GitHub holds this repository.
- Vercel hosts the website in `web`.
- Railway hosts PostgreSQL. The Node API should run next to that database, because Vercel only serves the website.

On Vercel, set:

- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_API_URL` to the public Railway API URL, with no trailing slash

On the API, set `DATABASE_URL` from Railway, `CLERK_SECRET_KEY`, and add the Vercel site URL to `CORS_ORIGIN`.

## Test Cloud Note dissolution

With the API database available:

```bash
cd server
npx prisma migrate deploy
npm run dissolve
```

The command prints a JSON summary. Run it a second time: already dissolved notes stay dissolved, and the second run reports `dissolved: 0` if nothing new expired.

On Railway, add the `/jobs` service as a cron with schedule `*/15 * * * *` and the same `DATABASE_URL`.

## Persona verification

1. Create a Persona account and open the sandbox environment.
2. Create an inquiry template that collects government ID and city.
3. Copy the API key, template ID, and webhook secret into Railway: `PERSONA_API_KEY`, `PERSONA_TEMPLATE_ID`, `PERSONA_WEBHOOK_SECRET`.
4. Add a webhook to `https://meghadootam-production.up.railway.app/webhooks/persona` for inquiry approved, declined, failed, and expired events.
5. Until those keys are set, signed-in members can use sandbox verification on the Safety page.

Set `ADMIN_HANDLES` to the display handles that should see reports and suspend members. Turn `DEV_BYPASS_VERIFICATION` off in production when you want Cloud Notes to require a Verified Member badge. The API ignores that bypass flag when `NODE_ENV=production`.

## Prompt 9 security notes

Public responses still use handle-only DTOs. Lounge and connection lookups now return 404 to non-members. Chat bodies are capped at 1000 characters on REST and sockets. The API rate-limits sign-in, contact, and write requests.

`npm audit` on the API still reports high findings in Prisma 7 tooling and Zod 3. Those fixes currently need Prisma 8 or Zod 4, which are breaking upgrades, so they are left for a planned migration. The website audit is clean.

## Prompt 10: seed, tests, and store prep

Seed a **local or staging** database only. The seed script refuses hosted Railway URLs unless `ALLOW_SEED=true`.

```bash
cd server
npx prisma migrate deploy
npm run seed
```

The seed creates 12 verified test members, 6 women and 6 men, across Mumbai, Pune, Bengaluru, and Delhi NCR, plus sample Cloud Notes. Local seed password: `CloudNote1`.

Run the closed-beta journey against a local database:

```bash
cd server
npm test
npm run test:e2e
```

The end-to-end test signs up 6 members, uses sandbox verification, drops a note, fills 3+3, opens a lounge, sends chat, and dissolves an unfinished note. It skips when `DATABASE_URL` is missing, unreachable, or points at a hosted database.

Sentry stays off until you set `SENTRY_DSN` on the API and `VITE_SENTRY_DSN` on the website.

Draft legal pages: `/privacy` and `/terms`. Store copy, beta checklist, Railway notes, and submission steps are in `docs/`. Brand icon, splash, and screenshots are in `store/`.
