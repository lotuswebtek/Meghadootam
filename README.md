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

## Hosting

- GitHub holds this repository.
- Vercel hosts the website in `web`.
- Railway hosts PostgreSQL. The Node API should run next to that database, because Vercel only serves the website.

On Vercel, set:

- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_API_URL` to the public Railway API URL, with no trailing slash

On the API, set `DATABASE_URL` from Railway, `CLERK_SECRET_KEY`, and add the Vercel site URL to `CORS_ORIGIN`.
