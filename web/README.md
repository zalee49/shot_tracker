# Espresso Tracker (web)

Production web app for Zach's espresso shot tracker — Next.js App Router +
TypeScript + Tailwind + shadcn/ui, backed by the same Supabase
`shots` table as the original Streamlit app (`../coffee_app.py`).

## Run locally

```bash
npm install
npm run dev:mock  # http://127.0.0.1:3100 with disposable practice shots
```

The practice server uses invented data in memory. Restart to reset it or send
`POST /__reset` to `http://127.0.0.1:4999`. Use `POST /__mode/slow`, `/down`,
`/empty` or `/ok` under the same `/__mode` prefix to exercise loading and errors.
Run one dev server at a time. For a connected session, copy `.env.example` to
`.env.local`, fill in the variables and run `npm run dev` at http://localhost:3000.
Connected writes affect the configured database.

Other scripts: `npm run build`, `npm run lint`, `npm test` (Vitest unit tests
for the ported ratio/delta/grind/normalization logic).

## Pages

- **Log** at `/` uses Set up, Pull and Taste. Skip the timer to enter time yourself.
  The unfinished shot lives in `log_session` for up to 12 hours. A blank score saves as
  null. Recent unscored shots can be rated on Log. The database must accept null ratings.
- **History** at `/history` keeps filters in the URL. Open `/history/[id]` to edit
  or reuse a recipe. Undo cancels deletion for six seconds. Closing the page
  during the countdown keeps the shot.
- **Beans** at `/beans?bean=Sunrise` shows one bean at a time. Existing
  `/insights` links redirect with their query intact. `src/lib/best.ts` uses the
  highest-scoring usable recipe, newest on ties. `src/lib/insights.ts` compares
  scores within that bean. The charts and picker live in `src/components/beans`.

## Environment variables

| Var | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL (server-side only) |
| `SUPABASE_KEY` | Supabase anon key — never exposed to the browser |

Neither uses the `NEXT_PUBLIC_` prefix, so Next.js keeps them out of client
bundles. All Supabase requests happen in server components and server actions
(`src/lib/supabase.ts` is marked `server-only`).

## Access model

This is a personal, single-user tracker with no login: anyone with the URL
can browse, log, edit, and delete shots. Don't share the link anywhere you wouldn't
want random writes to your data.

## Deploying to Vercel

1. Import the repo, set **Root Directory** to `web`.
2. Add the two environment variables above.
3. Deploy — no other configuration needed.
