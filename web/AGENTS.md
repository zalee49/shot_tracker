<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Espresso Tracker Web App

This directory is the production app for Zach's Espresso Shot Tracker. The root `../AGENTS.md`
contains repository-wide guidance; this file adds the web-specific workflow.

## Commands

```bash
npm run dev       # http://localhost:3000
npm run dev:mock  # http://127.0.0.1:3100 with disposable practice shots
npm test          # Vitest unit tests
npm run lint      # ESLint
npm run build     # production build and type check
```

Use `npm test`, `npm run lint`, and `npm run build` as the default verification path after web app
changes. For UI/runtime changes, also smoke-check `/`, `/history`, `/history/[id]`, and `/beans`.
Use `npm run dev:mock` for writes. Check the `/insights` redirect with a bean query.

## Environment and Access

- Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL` and `SUPABASE_KEY`.
- Keep Supabase env vars server-only; do not rename them with `NEXT_PUBLIC_`.
- The app is URL-private/no-login: anyone with the deployed URL can browse, log, edit, and delete
  shots.
  Do not assume a write gate or auth layer unless one is explicitly implemented.

## Implementation Notes

- `src/lib/supabase.ts` is the server-only PostgREST boundary.
- `src/lib/intake.ts` owns the rules for logging a shot: form prefill, limits and messages.
  `src/actions/shots.ts` enforces them on the server, and owns delete and update validation and
  route revalidation.
- `components/log/LogFlow.tsx` uses `lib/logSession.ts` for Set up, Pull and Taste.
  Keep results separate from drafts. `lib/pendingDeletes.ts` owns the six-second Undo window.
- `components/beans/BeanView.tsx` filters shots before calling `lib/best.ts` and `lib/insights.ts`.
- Keep insights bean-specific unless the user explicitly asks for cross-bean comparison.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
