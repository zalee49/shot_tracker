# AGENTS.md

Guidance for AI coding tools working in this repository.

## What this is

An espresso shot tracker ("Zach's Espresso Shot Tracker") backed by one Supabase Postgres table
named `shots`, accessed over Supabase's PostgREST HTTP API.

- **`web/`** — the production Next.js app (App Router + TypeScript + Tailwind + shadcn/ui +
  interactive bean charts). This is the primary app going forward; see `web/README.md` for setup, env vars,
  the URL-private/no-login access model, and Vercel deploy notes.
- **`coffee_app.py`** — the original single-file Streamlit app, kept as legacy reference only.

## Commands

Run primary app commands from `web/`:

```bash
npm run dev       # local app at http://localhost:3000
npm run dev:mock  # http://127.0.0.1:3100 with disposable practice shots
npm test          # Vitest unit tests
npx vitest run <file>   # one test file
npx tsc --noEmit        # type check only
npm run lint      # ESLint
npm run build     # production build and type check
```

The legacy Streamlit reference can still be launched manually if its Python dependencies are
installed:

```bash
streamlit run coffee_app.py
```

## Environment

The production web app reads server-only env vars from `web/.env.local`:

```bash
SUPABASE_URL="https://<project>.supabase.co"
SUPABASE_KEY="<supabase anon key>"
```

Use `web/.env.example` as the safe template. Do not add `NEXT_PUBLIC_` to these variables; all
Supabase requests should stay in server components, server actions, or `src/lib/supabase.ts`.

## Architecture

- **Web app** — `web/src/app` contains App Router pages for Log (/), History (/history and /history/[id]) and Beans (/beans).
  `web/src/components` contains the UI, and `web/src/lib` contains Supabase access, shot
  normalization, coaching, deltas, and insights helpers. LogFlow uses logSession.ts for Set up,
  Pull and Taste. Keep best.ts and insights.ts comparisons specific to a single bean.
  Use dev:mock for practice writes. The old /insights route redirects to /beans.
- **Data layer** — `web/src/lib/supabase.ts` is the server-only PostgREST boundary. It normalizes
  database rows with `normalizeShot`, keeps malformed rows visible through skipped-row banners,
  and returns friendly outage errors so writes can be disabled when reads fail.
- **Server actions** — `web/src/actions/shots.ts` enforces the shot creation rules owned by
  `web/src/lib/intake.ts`, owns delete and update validation, and revalidates `/`, `/history`, and
  `/beans` after successful writes.
- **Access model** — this is a personal URL-private app with no login. Anyone with the deployed URL
  can browse, log, edit, and delete shots, so do not document or assume an auth/write gate unless one
  is explicitly added.
- **Legacy Streamlit** — `coffee_app.py` remains useful for historical behavior comparisons, but new
  fixes should target `web/` unless the user asks otherwise.

## Planning and decisions

- Multi-step plans live in `Roadmap/` and follow the `roadmap` skill. Phase reviews use the
  `phase-review` skill.
- Decisions put to the operator use the `inquisition` skill format.
- Skills live in `.agents/skills/<name>/SKILL.md`; `.claude/skills/<name>` is a symlink to each.

## Standing rules

The machine-wide behavioral rules (conventions, concise, ask-first, version control) apply here and
are not restated. Only this project's additions live below.

1. **Config files needing explicit confirmation here** are `.streamlit/` and any secrets file.

2. **Committing on `main` is fine here** without asking each time. This overrides the global rule
   because `main` is the only branch and this is a one-person project. Everything else in the global
   version control rule still applies, including asking before any push.

3. **Explain code at the requested level** when asked to explain "at level 1/2/3":
   Level 1 = maximum depth, quoting each line and explaining every piece of syntax plus what the
   line accomplishes; never group lines or skip anything. Level 2 = function/block level: what each
   function/block does, its inputs, outputs, and why it exists — no syntax, no line-by-line.
   Level 3 = big picture in plain English: the goal, strategy, and outcome — no functions, no syntax.
