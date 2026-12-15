# Crema: Upgrade the daily dial-in, history, and insights experience

This plan upgrades the espresso tracker from a working form-and-list app into a fast, barista-friendly dial-in tool. It adds hands-on logging ergonomics beside the espresso machine, lets you edit or backdate any shot without deleting it, makes shot history and each bean's insights effortless to scan and cross-link, and turns on the dark theme already styled in the app. All database work stays on the existing database table with no schema changes.

> **Date:** 2026-12-14.
> **Status:** Proposed.
> **Goal:** Cut friction in the daily Log → Review → Dial-in loop with per-bean recipe context, hands-on mobile controls, in-place shot editing, richer single-bean insights, and dark mode.
> **Runtime boundary:** Local code only. Pushing and deploying are separate operator decisions.
> **Safety boundary:** No schema change and no modification of existing rows in `shots` during development or review. Treat `web/.env.local` as live data: no builder or reviewer creates, edits, or deletes a shot against live Supabase. Tests stub `fetch` or mock `@/lib/supabase`.

---

## How to read this plan

- **Each task is one agent's assignment**, start to commit. List the headings with `rg -n "^### " Roadmap/crema.md` and read your task to the next heading, this section, the decisions your task cites, the Non-goals appendix, and the **As built** of your `Depends on:` tasks. Nothing else.
- **Landing a task:** run only the test files your task names, then `npm run lint` and `npx tsc --noEmit`, all from `web/`. Flip each `- [ ]` to `- [x]` in the same diff, write **As built**, and commit before the next task. Format and rules: `.agents/skills/roadmap/SKILL.md`.
- **Commits land on `main`,** the only branch; `AGENTS.md` allows this without asking. Do not create a branch.
- **No self-review.** After the commit, stop. The operator chooses who reviews, and when.
- **Before writing Next.js code,** read the relevant guide in `web/node_modules/next/dist/docs/`, as `web/AGENTS.md` requires.
- **Phases are ordered by** daily user payoff and dependency chain: Phase 1 upgrades the morning Log Shot loop; Phase 2 adds shot editing, scannable History, and cross-page links; Phase 3 adds richer single-bean Insights charts; Phase 4 wires up dark mode and accurate loading skeletons.
- **Where numbers come from:** direct code audit of `web/src/` at commit `56222f8` on 2026-12-14.

---

## 0. Decisions this plan assumes

### CR-D1 — Allow editing and backdating shots without schema changes

- **Proposed:** Add in-place shot editing from History (`PATCH` on existing `shots` rows) and a shot date picker on the Log Shot form, keeping the database schema unchanged.
- **Evidence:** Today `LogShotForm.tsx` hardcodes `todayISO()` on submit and `ShotCard.tsx` only offers Delete, forcing a full delete-and-retype to fix a typo or add tasting notes later. `intake.ts` already centralizes shot validation.
- **Decision and rationale:** Accepted by the operator, 2026-12-14 (Option A). Reuses `checkShot` and mirrors `removeShot`'s single-row confirmation safety with zero migration risk.

### CR-D2 — Include the full barista toolkit on Log Shot

- **Proposed:** Add `−`/`+` steppers on recipe numbers, a built-in start/stop shot timer that fills brew time, tappable 1–10 score pills replacing the drag slider, and quick tasting-note chips alongside last-shot context, per-bean recipe prefill, and inline validation errors.
- **Evidence:** On mobile beside an espresso machine, raw `<input type="number">` fields and a `<Slider>` thumb are slow and error-prone, and switching beans currently retains the previous bean's grind and recipe.
- **Decision and rationale:** Accepted by the operator, 2026-12-14 (Option A). Removes the highest-frequency physical friction in daily logging.

### CR-D3 — Include dark mode and richer single-bean Insights

- **Proposed:** Wire up `next-themes` with a header theme toggle for the existing `.dark` CSS tokens, and add richer single-bean charts in Insights. A cross-bean overview ("All beans" leaderboard + best recipes) was also proposed.
- **Evidence:** `web/src/app/globals.css` already defines full `.dark` tokens and `web/src/components/ui/sonner.tsx` already calls `useTheme()`, while `layout.tsx` omits `ThemeProvider`. `InsightsView.tsx` only renders one bean at a time.
- **Decision and rationale:** Accepted by the operator, 2026-12-14 (Option A). Activates already-paid-for dark styles and makes each bean's charts more useful. Narrowed by the operator, 2026-12-14, after Phase 3 landed: no cross-bean comparison; Insights stays bean-specific (`web/AGENTS.md`).

---

## 1. Baseline evidence and targets

| Area | Current baseline (commit `56222f8`) | Target after Crema |
| :-- | :-- | :-- |
| Bean switch on `/` | `withBean` keeps previous bean's dose, yield, time, temp, and grind | Loads selected bean's latest recipe and shows a last-shot context strip |
| Roast age | `roast_date` stored, shown only inside collapsed History details | Computed as `Xd off roast` on Log Shot and `ShotCard` |
| Recipe & score entry | 4 raw number inputs, drag `<Slider>`, no timer, toast-only errors | `−`/`+` steppers, start/stop shot timer, tappable 1–10 pills, tasting chips, inline field errors |
| Fixing a logged shot | Delete only; shot date hardcoded to today | Edit modal on every shot + date picker on Log Shot |
| Cross-page flow | Local `useState` bean filter; target ratio editable only on `/` | `?bean=` URL sync, `/?from=<id>` recipe template, shared target-ratio popover on all 3 pages |
| Insights | Single-bean view; tooltips show date + 1 value; no target line on ratio trend | Recipe-rich tooltips, target line on ratio trend, shot counts in selector, `?bean=` sync |
| Theme & loading | `.dark` CSS tokens unused (`no ThemeProvider`); skeletons mismatch grids | Working Light / Dark / System toggle in header; layout-matched skeletons |

---

## Phase 1 — Dial-in context & barista logging ergonomics (`/`)

Medium effort. Highest daily payoff: switching beans loads its recipe and last-shot notes, and mobile logging becomes fast and error-tolerant.

### CR1.1 — Add per-bean recipe prefill, roast age, and field-keyed validation

- **Parallel:** nothing. **Depends on:** CR-D1, CR-D2.
- **Reachability:** via CR1.2.
- **Builds:** Shared intake and formatting helpers that prefill a bean's own recipe, compute days off roast, and name which form field failed validation.
- **What exists.**
  - `web/src/lib/intake.ts` exports `ShotDraft`, `CheckedShot`, `startDraft`, `withBean`, `nextDraft`, and `checkShot`. `withBean` currently only replaces bean metadata and preserves the prior bean's recipe. `CheckedShot` failure is `{ ok: false; error: string }` with no field identifier.
  - `web/src/lib/format.ts` exports `displayDate` and `scoreText`.
  - `web/src/lib/constants.ts` exports `ROAST_LEVELS`, `PROCESS_METHODS`, `ADJUSTMENT_OPTIONS`, `RECIPE_LIMITS`, `DEFAULT_TARGET_RATIO`.
- **Inputs.**
  - `bean` (`Shot | null`) in `withBean` and `draftFromShot` — stored row. Missing or out-of-range numeric field: falls back to `DEFAULT_RECIPE` (via `prefillNumber`); unknown roast level/process/roast date: blank `""` (never guessed); `grind_size`: `""` if missing.
  - `roastDate` and `referenceDate` in `roastAgeDays` — `string | null`. Either missing, malformed, or `roastDate` after `referenceDate`: returns `null` (fail closed, never negative days).
  - `draft` and `date` in `checkShot` — user input. Invalid field: returns `{ ok: false, error, field }` where `field` is the offending `keyof ShotDraft | "date"` (or omitted when the root payload shape itself is invalid).
- **What to build.**
  - [x] In `web/src/lib/constants.ts`, export `TASTING_NOTE_CHIPS = ["Sweet", "Balanced", "Juicy", "Chocolatey", "Nutty", "Floral", "Sour", "Bitter", "Syrupy", "Thin"] as const`.
  - [x] In `web/src/lib/intake.ts`, update `CheckedShot` and add `draftFromShot` + recipe-aware `withBean` with this exact interface:

    ```ts
    export type ShotField = keyof ShotDraft | "date";
    export type CheckedShot =
      | { ok: true; row: NewShotRow }
      | { ok: false; error: string; field?: ShotField };

    export function withBean(draft: ShotDraft, bean: Shot | null): ShotDraft;
    export function draftFromShot(shot: Shot): ShotDraft;
    export function stepRecipeValue(
      current: string,
      field: "dose" | "yield" | "brew_time" | "temperature",
      deltaSteps: 1 | -1,
    ): string;
    ```

    `withBean(draft, bean)`: when `bean` is non-null, replaces bean metadata AND prefills `dose`, `yield`, `brew_time`, `temperature`, `grind_size` from `bean` (preserving `rating`, `tasting_notes`, `adjustments`); when `bean` is `null` (New bean), clears bean metadata and keeps current recipe numbers. `draftFromShot(shot)` converts a stored `Shot` into a full `ShotDraft` (parsing `grind_direction` back to valid `ADJUSTMENT_OPTIONS` items, preserving `rating` clamped to `RECIPE_LIMITS.rating` or default `6`, and `tasting_notes`). `stepRecipeValue` increments/decrements by `step`, clamped to `[min, max]`, formatting cleanly without float noise; if `current` is blank/invalid, starts from `DEFAULT_RECIPE[field]`.
  - [x] Update `checkShot` to populate `field` from `parsed.error.issues[0].path` (`path[0] === "date"` → `"date"`, `path[0] === "draft"` and string `path[1]` → `path[1] as keyof ShotDraft`).
  - [x] In `web/src/lib/format.ts`, export `roastAgeDays(roastDate: string | null, referenceDate: string | null): number | null` and `roastAgeLabel(roastDate: string | null, referenceDate: string | null): string | null` (returns `"0d off roast"` for same day, `"14d off roast"` for 14 days, or `null` when unavailable/negative).
- **Tests.** Extend `web/src/lib/__tests__/intake.test.ts` and `web/src/lib/__tests__/logic.test.ts` covering: `withBean` loading a saved bean's recipe vs keeping recipe on new bean, `draftFromShot` round-trip including invalid/unknown `grind_direction` entries, `stepRecipeValue` clamping and blank-input fallback, `checkShot` returning the exact `field` for each failure branch, and `roastAgeDays`/`roastAgeLabel` for valid, same-day, missing, malformed, and future roast dates. Run `npx vitest run src/lib/__tests__/intake.test.ts src/lib/__tests__/logic.test.ts` from `web/`.
- **Acceptance:** Focused tests, `npm run lint`, and `npx tsc --noEmit` pass from `web/`.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. `stepRecipeValue` on a blank or non-numeric value steps from the default (`+` on a blank dose gives `"18.1"`), and an out-of-range value is clamped to the limit. `draftFromShot` drops unknown and repeated adjustments and rounds and clamps a stored score. `checkShot` leaves out the `field` key, rather than setting it to `undefined`, when the draft itself is not an object. Because `withBean` now loads the saved bean's recipe, switching beans on `/` already does so before CR1.2. Checks: the two test files, lint, `tsc`.

### CR1.2 — Upgrade Log Shot with last-shot context, barista controls, shot date, and inline validation

- **Parallel:** nothing. **Depends on:** CR1.1; CR-D1, CR-D2.
- **Reachability:** ui — Log Shot page at `/` (main nav "Log Shot").
- **Builds:** A mobile-friendly Log Shot form showing the selected bean's previous shot and roast age, with recipe steppers, a built-in shot timer, tappable score pills, tasting chips, a shot date picker, and inline error feedback.
- **What exists.**
  - `web/src/components/log/LogShotForm.tsx` renders bean selection, collapsible bean details, 4 `NumberField` inputs, `RatioCoach`, grind input, `AdjustmentChips`, `<Slider>` score, `Textarea` notes, and submit button. It hardcodes `todayISO()` on submit, has no `noValidate`, and surfaces errors only via `toast.error`.
  - CR1.1 exports `ShotField`, `CheckedShot` (with `field`), recipe-aware `withBean`, `stepRecipeValue`, `TASTING_NOTE_CHIPS`, and `roastAgeLabel`.
- **Inputs.**
  - Shot date picker — user date input, defaults to `todayISO()`. Blank or invalid date: refused by `checkShot` with inline error on `date` field.
  - Recipe inputs & `−`/`+` steppers — user text/button taps. Out-of-range or blank on submit: refused by `checkShot` with inline error under that field and focus moved to it.
  - Shot timer — elapsed milliseconds from `performance.now()`. Stopped/applied: rounds to nearest whole second, clamped to `RECIPE_LIMITS.brew_time` (`1`–`120`), writes to `draft.brew_time`; if `< 1s`, clamps to `1`.
  - Bean selection — existing bean with missing fields: `LastShotBanner` renders `"—"` for missing values and omits roast age when `roastAgeLabel` returns `null`.
- **What to build.**
  - [x] Create `web/src/components/log/LastShotBanner.tsx`: compact strip shown when a saved bean is selected, displaying its `latestShot` date, `roastAgeLabel(shot.roast_date, shotDate)`, dose/yield/time/grind summary, score badge, and truncated tasting notes (if present).
  - [x] Create `web/src/components/log/ShotTimer.tsx`: compact inline stopwatch with Start/Stop toggle, Reset button, live `0.0s` tabular readout, and "Use time" action (also auto-fills `brew_time` when stopped if user hasn't edited it since starting, or via one-tap Apply; cleanly clears `setInterval` on unmount).
  - [x] Create `web/src/components/log/ScorePicker.tsx`: accessible `radiogroup` of tappable `1`–`10` buttons (min `40px` touch target, keyboard arrow navigation, active pill color-tiered: `8–10` success, `5–7` primary, `1–4` warning) replacing the `<Slider>` in `LogShotForm.tsx`.
  - [x] Update `web/src/components/log/LogShotForm.tsx`:
    - Add `noValidate` to `<form>`, track `fieldError: { field?: ShotField; message: string } | null`, clear it on any field change, render inline error text + `aria-invalid` on the matching control (expanding the collapsible bean details automatically if a bean detail field fails), and focus the invalid field.
    - Add `shotDate` state (default `todayISO()`) with a compact date input in the Shot recipe header/grid; pass `shotDate` to `checkShot` and `createShot`.
    - Add `−` and `+` stepper buttons flanking each `NumberField` using `stepRecipeValue`, and mount `ShotTimer` in the recipe card.
    - Mount `LastShotBanner` for the active saved bean and show `roastAgeLabel` beside the bean subtitle when available.
    - Add clickable `TASTING_NOTE_CHIPS` above/below `tasting_notes` that toggle/append comma-separated descriptors cleanly without duplicates.
    - On successful save, include a `"View in History"` action button on the `sonner` success toast that navigates to `/history?bean=<encoded bean name>`.
- **Tests.** Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `web/`. Manual verification in local dev (`npm run dev` at mobile ~390px and desktop ~1280px viewports — do NOT submit a live shot to Supabase): switch between two saved beans and verify recipe + last-shot banner update; run and stop timer; tap steppers, score pills, and tasting chips; clear dose and click Log Shot to verify inline error and focus without submitting.
- **Acceptance:** `npm run build`, `npm run lint`, and `npx tsc --noEmit` pass; all interactive controls work cleanly on mobile and desktop viewports with zero console errors.
- **As built:** Claude Opus 5.5, 2026-12-14. The shot date follows the browser's today (blank while server rendering, so hydration matches) until the user picks one, and a picked date is kept after a save. Start always times a new shot from zero; Stop fills brew time unless brew time changed while it ran. An error whose control is not on screen, such as a saved bean's name, shows above Log Shot instead of inline; server-side save errors still use a toast. Tasting chips match case-insensitively and rejoin the notes with ", ". Score pills sit in two rows of five. `/history` does not read `?bean=` yet; CR2.2 adds that. The steppers update from the latest draft, so quick repeated taps all count. Checks: lint, `tsc`, production build. Acceptance was checked in the local app at 1280px and 500px wide (the narrowest the browser allowed), without saving a shot: switching beans loads the recipe and the last-shot banner, and the timer, steppers, score pills and chips work. A blank dose shows its error inline and takes focus. No console errors.

### Phase 1 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 1 where one is available.
  - Reviewed 2026-12-14 by DeepSeek V4.1 Flash: grade A, no findings; open: none.

---

## Phase 2 — Edit shots, scannable history, and cross-page continuity (`/history`)

Medium effort. Eliminates delete-and-retype, makes History scannable at a glance, and connects History ↔ Log Shot ↔ Insights.

### CR2.1 [boundary] — Add `patchShot` and `updateShot` server boundary

- **Parallel:** CR2.2. **Depends on:** CR1.1; CR-D1.
- **Reachability:** via CR2.3.
- **Builds:** A validated, fail-closed server update path so any existing shot can be edited safely in Supabase.
- **What exists.**
  - `web/src/lib/supabase.ts` exports `fetchShots`, `insertShot`, and `removeShot`. `requestShots` currently accepts `method?: "GET" | "POST" | "DELETE"`. `removeShot` uses `prefer: "return=representation"` and verifies `Array.isArray(rows) && rows.length === 1 && rows[0]?.id === shotId`.
  - `web/src/actions/shots.ts` exports `createShot` and `deleteShot`, both returning `ActionResult` and calling `revalidateShotPages()`.
- **Inputs.**
  - `shotId` — client argument. Non-integer or `< 0`: refused before any network call (`"Could not update this shot because its ID is invalid."`).
  - `draft`, `date` — client arguments. Validated with `checkShot(draft, date)`; invalid input returns `{ ok: false, error, field }` before any network call.
  - Supabase HTTP response — `4xx`: returns refused error (`"Could not update the shot. Check the database connection and permissions."`); `5xx`/timeout/network: returns unanswered error (`"The database did not answer, so this shot may or may not have been updated. Reload History to check."`); `2xx` not confirming exact 1 row with matching `id`: returns `"The database did not confirm that exactly one shot was updated."`.
- **What to build.**
  - [x] In `web/src/lib/supabase.ts`, extend `DatabaseRequest.method` to include `"PATCH"` and export:

    ```ts
    export async function patchShot(
      shotId: number,
      row: NewShotRow,
    ): Promise<{ error: string | null }>;
    ```

    Calls `requestShots("patchShot", { query: "?id=eq." + shotId + "&select=id", method: "PATCH", prefer: "return=representation", body: JSON.stringify(row) })`, mirrors `removeShot`'s status handling and single-row confirmation, and logs only status/message on failure.
  - [x] In `web/src/actions/shots.ts`, extend `ActionResult` with optional `field?: ShotField` (also returned from `createShot` on validation failure) and export:

    ```ts
    export async function updateShot(
      shotId: number,
      draft: ShotDraft,
      date: string,
    ): Promise<ActionResult>;
    ```

    Validates `shotId` and `checkShot(draft, date)`, calls `patchShot`, and calls `revalidateShotPages()` only on success.
  - [x] Boundary self-probe: verify no schema change, `PATCH` is idempotent on retry with same payload, failure copy distinguishes refused vs unanswered, and no secrets/rows are logged.
- **Tests.** Extend `web/src/lib/__tests__/supabase.test.ts` (for `patchShot`: ok 1-row, 4xx refused, 5xx/network unanswered, 0-row/mismatched-id unconfirmed) and `web/src/actions/__tests__/shots.test.ts` (for `updateShot`: invalid ID, invalid draft returning `field`, db failure not revalidating, success revalidating all 3 routes). Run `npx vitest run src/lib/__tests__/supabase.test.ts src/actions/__tests__/shots.test.ts` from `web/`.
- **Acceptance:** Both test files, `npm run lint`, and `npx tsc --noEmit` pass from `web/`.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. `createShot` and `updateShot` return `checkShot`'s failure as is, so `field` is left out, not `undefined`, when no field is named; `createShot` failures now carry `field` too. `updateShot` refuses a bad ID before checking the draft. An edit rewrites every column of the row and the last save wins. An unknown or hidden ID gives "did not confirm", not "refused", the same as `removeShot`. Checks: the two test files, lint, `tsc`. Review fix F3 (2026-12-14): repo docs now say the server actions own delete and update validation.

### CR2.2 — Add shared target-ratio control, History date grouping, URL bean sync, and recipe templates

- **Parallel:** CR2.1. **Depends on:** CR1.2.
- **Reachability:** ui — History page at `/history` and Log Shot page at `/?from=<shotId>`.
- **Builds:** A History view with date-grouped sections, search clear button, inline target-ratio control, URL-synced bean filtering, and support for loading any past shot into the Log Shot form.
- **What exists.**
  - `web/src/components/log/LogShotForm.tsx` embeds the target-ratio `<Popover>` inline; `HistoryList.tsx` and `InsightsView.tsx` only display target ratio as static text.
  - `web/src/components/history/HistoryList.tsx` holds `beanFilter` in local `useState` and renders a flat list of `ShotCard`s with no clear button on search.
  - `web/src/app/page.tsx` and `web/src/app/history/page.tsx` ignore `searchParams`.
- **Inputs.**
  - `?bean=<name>` on `/history` — URL query param. Missing or not matching any known bean (via `findBean`): falls back cleanly to `"All beans"`.
  - `?from=<shotId>` on `/` — URL query param. Missing, non-integer, or not matching any loaded shot: ignored silently (form opens with normal default draft).
  - Target ratio popover input — user number. Clamped to `1`–`4` by `useTargetRatio`; non-numeric input ignored.
- **What to build.**
  - [x] Extract `web/src/components/TargetRatioPopover.tsx` (using `useTargetRatio`, accepting optional `triggerLabel` so `/` can show the icon button and `/history` + `/insights` can show a compact `"Target 2.00:1"` button). Replace the inline popover in `LogShotForm.tsx` with it.
  - [x] Update `web/src/app/page.tsx` to read `searchParams` (`from?: string`), find the matching `Shot` by integer `id`, and pass `templateShot?: Shot | null` to `LogShotForm`. In `LogShotForm.tsx`, when `templateShot` is provided, initialize the bean choice and draft via `draftFromShot(templateShot)` (resetting `rating` to default and clearing `tasting_notes`/`adjustments` so you're dialing a new shot from that recipe) and show a dismissible banner `"Loaded recipe from <bean> (<date>)"`.
  - [x] Update `web/src/app/history/page.tsx` to read `searchParams` (`bean?: string`) and pass `initialBean` to `HistoryList`.
  - [x] Update `web/src/components/history/HistoryList.tsx`:
    - Sync `beanFilter` with `?bean=` via `router.replace` (without scroll jump) and show a `"View Insights →"` link (`/insights?bean=...`) when a single bean is selected.
    - Add a clear (`×`) button inside the Search input when non-empty.
    - Replace the passive `Target 2.00:1` text with `TargetRatioPopover`.
    - When `sort` is `"Last logged"` or `"Oldest logged"`, group cards under date-bucket headings (`Today`, `Yesterday`, `This week`, or `Month Year` like `Dec 2026`); keep a flat list when sorted by score.
- **Tests.** Add a focused unit test in `web/src/lib/__tests__/history.test.ts` if extracting a pure date-grouping helper (e.g. `groupHistoryByDate` in `web/src/lib/history.ts`) covering Today, Yesterday, This week, older months, and undated shots. Run `npx vitest run src/lib/__tests__/history.test.ts`, `npm run lint`, and `npx tsc --noEmit` from `web/`.
- **Acceptance:** Tests, lint, and type check pass; `/history?bean=...` filters on load and syncs when changed, and `/?from=<id>` prefills the Log Shot form cleanly.
- **As built:** Claude Opus 5.5, 2026-12-14. Pure helper `groupHistoryByDate(entries, today: string | null)` in `web/src/lib/history.ts`. During server rendering `today` is `null`, so shots group by month, and after hydration the headings switch to Today, Yesterday and This week (2 to 6 days ago). Undated shots go under "Unknown date", and headings never reorder shots. Deviation: `/?from=` takes dose, yield, time, temperature and grind from the chosen shot, but bean details from that bean's latest shot, so an old bag's roast date isn't reused. Score, notes and adjustments start fresh. Choosing a bean calls `router.replace`, which re-reads the database on the server. A `?bean=` that is unknown or given twice shows all beans, and the filter follows `?bean=` when it changes, so the History tab clears it. `/insights?bean=` is linked but ignored until CR3.2. Checks: `history.test.ts`, lint, `tsc`. In the local app at 500px, without saving: `?bean=` filters on load and follows the dropdown, the History tab clears it, search clear and target popover work, `/?from=70` loads that recipe, no console errors. Review fix F2 (2026-12-14): the copied date helpers now live once in `format.ts` and `useToday.ts` and are shared by Log Shot, Edit shot and History.

### CR2.3 — Add in-place shot editing modal and visual hierarchy upgrades to `ShotCard`

- **Parallel:** nothing. **Depends on:** CR2.1, CR2.2.
- **Reachability:** ui — "Edit shot" and "Use recipe" controls inside any shot card on `/history`.
- **Builds:** An edit modal to fix any logged shot in place, one-tap recipe reuse from History, and scannable `ShotCard`s with color-tiered scores, roast age, and directional change highlights.
- **What exists.**
  - `web/src/components/history/ShotCard.tsx` renders a neutral score badge, 5-column metric grid, tasting notes, flat `Changes` text, and a collapsible Details section containing only `DeleteShotDialog`.
  - `web/src/components/ui/` has `alert-dialog.tsx` but no general `dialog.tsx` (Radix `Dialog` is already in `radix-ui`).
  - CR2.1 exports `updateShot(shotId, draft, date)`; CR1.1 exports `draftFromShot`, `checkShot`, `roastAgeLabel`; CR2.2 handles `/?from=<shotId>` on `/`.
- **Inputs.**
  - `shot` passed to `EditShotDialog` — stored `Shot` with non-null `id`. Missing/null fields: initialized via `draftFromShot(shot)` and `shot.date ?? todayISO()`; invalid edits refused inline by `checkShot` before calling `updateShot`.
  - `updateShot` failure — modal stays open (preserving user edits) and shows the server error message.
- **What to build.**
  - [x] Add `web/src/components/ui/dialog.tsx` (standard shadcn/Radix Dialog primitives matching `alert-dialog.tsx` styling).
  - [x] Create `web/src/components/history/EditShotDialog.tsx`: opens a scrollable modal prefilled from `draftFromShot(shot)` + `shot.date`, allowing edits to bean details, shot date, recipe, grind, adjustments, score (`ScorePicker`), and tasting notes; validates with `checkShot` showing inline errors, calls `updateShot`, toasts `"Shot updated."`, closes, and calls `router.refresh()`.
  - [x] Update `web/src/components/history/ShotCard.tsx`:
    - Color-tier the score badge: `>= 8` uses `bg-success-soft text-success`, `5–7` uses `bg-accent text-accent-foreground`, `<= 4` uses `bg-warning-soft text-warning`, `null` uses `bg-muted text-muted-foreground`.
    - Show `roastAgeLabel(shot.roast_date, shot.date)` in the card subtitle when available (e.g. `Dec 12, 2026 · Roaster · 14d off roast`).
    - Highlight the Ratio value with subtle status color (`text-success` on target, `text-warning` over/under) and color-accent the Score delta in the `Changes` line (`text-success` for `+`, `text-warning` for `−`).
    - In the expanded Details action bar (when `shot.id !== null`), render **Edit shot** (`EditShotDialog`), **Use recipe** (`<Link href={/?from=${shot.id}}>`), and **Delete shot** (`DeleteShotDialog`) side by side.
- **Tests.** Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `web/`. Manual verification in local dev (do NOT save edits to live Supabase): open `EditShotDialog` on a card, verify all fields prefill accurately, trigger an invalid dose to confirm inline error, cancel cleanly, and click "Use recipe" to verify `/` loads that shot's recipe.
- **Acceptance:** `npm run build`, `npm run lint`, and `npx tsc --noEmit` pass; `ShotCard` hierarchy, Edit modal, and "Use recipe" handoff work cleanly on mobile and desktop.
- **As built:** Claude Opus 5.5, 2026-12-14. Edit shot reuses Log Shot's bean-detail, recipe, adjustment, `ScorePicker` and tasting-chip controls, which `LogShotForm.tsx` now exports. Each opening starts from the saved shot and focuses the dialog rather than a field, and Cancel discards edits. All bean details, including the name, are always shown, so every error appears under its field; a server error that names no field shows above the buttons, and the dialog keeps the edits. Saving rewrites the whole row, so a missing number, a missing score or an unknown adjustment is saved as the form's default, and a shot with no roast level or process method needs one chosen first. A score of 0 counts as unscored. Checks: lint, `tsc`, production build, `npm test`. In the local app at 500px, without saving, the card colours and roast age show, the dialog prefills every field, a blank dose errors inline and takes focus, Cancel leaves the shot unchanged, and Use recipe loads `/?from=<id>`. There were no console errors. Desktop width was not tried, because the browser would not resize. Review fix F1 (2026-12-14): `draftFromShot` keeps stored recipe numbers that are off the form's step grid, so saving an edit no longer snaps them. Review fix F4 (2026-12-14): the access-model docs now list editing alongside browsing, logging and deleting.

### Phase 2 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 2 where one is available.
  - Reviewed 2026-12-14 by DeepSeek V4.1 Flash: grade B, F1–F4 fixed; open: none.

---

## Phase 3 — Richer single-bean Insights charts (`/insights`)

Medium effort. Makes each bean's Insights charts explain themselves: the recipe behind every point, the target ratio on the trend, and links to and from History.

### CR3.1 — Add recipe-enriched chart points

- **Parallel:** nothing. **Depends on:** CR-D3.
- **Reachability:** via CR3.2.
- **Builds:** Insights calculations that attach each shot's recipe and notes to every chart point.
- **What exists.**
  - `web/src/lib/insights.ts` exports `TrendPoint`, `ScatterPoint`, `BeanInsights`, and `beanInsights(shots)`. `TrendPoint` holds only `{ dateMs, value, rolling? }`, and `ScatterPoint` holds only `{ dateMs, ratio, rating }`.
- **Inputs.**
  - Individual `Shot` fields attached to `TrendPoint`/`ScatterPoint` — optional/nullable values pass through as `null` or `""` without throwing.
- **What to build.**
  - [x] In `web/src/lib/insights.ts`, add `ShotContext` and extend `TrendPoint` and `ScatterPoint`:

    ```ts
    export interface ShotContext {
      dose: number | null;
      yield: number | null;
      brewTime: number | null;
      grindSize: string;
      tastingNotes: string;
    }
    export interface TrendPoint {
      dateMs: number;
      value: number;
      rolling?: number;
      context?: ShotContext;
    }
    export interface ScatterPoint {
      dateMs: number;
      ratio: number;
      rating: number;
      context?: ShotContext;
    }
    ```

  - [x] Populate `context` on every `TrendPoint` and `ScatterPoint` emitted by `beanInsights`.
- **Tests.** Extend `web/src/lib/__tests__/insights.test.ts` covering `context` attachment on trend/scatter points. Run `npx vitest run src/lib/__tests__/insights.test.ts` from `web/`.
- **Acceptance:** Focused tests, `npm run lint`, and `npx tsc --noEmit` pass from `web/`.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. Every `TrendPoint` and `ScatterPoint` carries `context`, including after the rolling average. `BeanSummary` and `allBeanSummaries` were also built, then removed with their tests when the operator dropped cross-bean comparison (CR-D3). Checks: insights.test.ts, lint, `tsc`.

### CR3.2 — Add target-ratio chart line, recipe-rich tooltips, and bean links to Insights

- **Parallel:** nothing. **Depends on:** CR2.2, CR3.1; CR-D3.
- **Reachability:** ui — Insights page at `/insights` (main nav "Insights").
- **Builds:** An Insights page with shot counts in the bean selector, inline target-ratio control, recipe-aware chart tooltips, a target line on the ratio trend chart, and History deep-links.
- **What exists.**
  - `web/src/components/insights/InsightsView.tsx` renders a single-bean selector (no shot counts, local `useState`), 3 stat tiles, `RecipeComparison`, 4 `TrendChart`s, and `RatioScoreScatter`.
  - `web/src/components/insights/TrendChart.tsx` returns `null` when `points.length < 2` and has no reference line or recipe details in tooltips.
  - `web/src/components/insights/RatioScoreScatter.tsx` shows only ratio and score in tooltips.
  - CR2.2 exports `TargetRatioPopover`; CR3.1 exports `ShotContext` on chart points.
- **Inputs.**
  - `?bean=<name>` on `/insights` — URL query param. Missing, repeated or unknown: opens the most recently used bean.
  - Chart point `context` — optional/nullable fields. Missing dose/yield/time/grind/notes: omitted cleanly from tooltip footer.
- **What to build.**
  - [x] Update `web/src/app/insights/page.tsx` to read `searchParams` (`bean?: string`) and pass `initialBean` to `InsightsView`.
  - [x] Update `web/src/components/insights/InsightsView.tsx`:
    - Show shot count beside each bean option (`Name (12)`), sync selection with `?bean=` via `router.replace`, and mount `TargetRatioPopover` + `"View in History →"` link in the header control row.
    - Pass `referenceValue={targetRatio}` and `referenceLabel={`target ${formatRatio(targetRatio)}`}` to the Brew ratio `TrendChart`, and render a muted empty note inside the Grind size slot when `trends.grind.length < 2` instead of silently hiding it.
  - [x] Update `web/src/components/insights/TrendChart.tsx` and `RatioScoreScatter.tsx`:
    - Support optional `referenceValue` / `referenceLabel` `<ReferenceLine>` in `TrendChart`.
    - Display `point.context` recipe line (`18g → 36g · 28s · Grind 11`) and truncated tasting note inside `ChartTooltipCard` when present.
- **Tests.** Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `web/`. Manual verification in local dev: switch beans in the selector, adjust target ratio via popover and confirm both the ratio trend reference line and scatter line update live, hover/tap points to verify recipe tooltips, and click "View in History →".
- **Acceptance:** `npm run build`, `npm run lint`, and `npx tsc --noEmit` pass; all Insights views and cross-links work cleanly on mobile and desktop.
- **As built:** Claude Opus 5.5, 2026-12-14. `recipeSummary` lives in `chart-theme.tsx` and leaves out whatever a shot did not record. `TrendChart` gained `emptyNote` for the Grind size slot, and its target line extends the y-axis so it stays visible when every ratio is above or below it. Checks: lint, `tsc`, production build. In the local app at 1280px and in a 390px frame, without saving: the selector shows counts and syncs `?bean=`, the target popover moves both target lines live, trend and scatter tooltips show the recipe, the History link carries the bean, no console errors. No shot had tasting notes and no bean had fewer than two grind points, so the tooltip note and the grind empty note were not seen live.
  - Scope cut (2026-12-14, operator): the "All beans" leaderboard (`BeanOverview.tsx`) and selector option were built, then removed; a missing or unknown `?bean=` opens the most recently used bean again.
  - Review fix F1 (2026-12-14): The scatter target vanished outside the recorded ratios. Its axis now includes the target.
  - Review fix F2 (2026-12-14): A bean named `__all__` opened the overview. Insights and History now distinguish literal bean links from the overview. The Insights half (`__all__` / `literal=1`) was removed with the overview in the scope cut; History keeps the `" "` placeholder for All beans.

### Phase 3 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 3 where one is available.
  - Reviewed 2026-12-14 by GPT-6 Codex. Grade B, F1–F2 fixed, nothing open.

---

## Phase 4 — Dark mode & layout polish (global)

Low effort. Activates the dark theme already defined in CSS and eliminates navigation layout shift.

### CR4.1 — Wire up Light / Dark / System theme toggle

- **Parallel:** CR4.2. **Depends on:** CR-D3.
- **Reachability:** ui — theme toggle button in the top header bar on every page.
- **Builds:** Working Light, Dark, and System theme switching across every page, chart, and toast with verified dark-mode contrast.
- **What exists.**
  - `web/package.json` includes `next-themes` (`^0.4.6`).
  - `web/src/app/globals.css` defines a complete `.dark { ... }` variable block, plus hardcoded colors in `.bean-panel` (`#36251e`) and `AppHeader.tsx` (`bg-[#291e19]`).
  - `web/src/components/ui/sonner.tsx` already calls `useTheme()`.
  - `web/src/app/layout.tsx` does not wrap children in `ThemeProvider` and lacks `suppressHydrationWarning` on `<html>`.
- **Inputs.**
  - Stored theme preference (`localStorage`) & OS `prefers-color-scheme` — managed by `next-themes`. Before client hydration: `ThemeToggle` renders a neutral placeholder icon of identical size (`size-9`) so SSR and client markup never mismatch.
- **What to build.**
  - [x] Create `web/src/components/ThemeProvider.tsx` (`"use client"`) wrapping `NextThemesProvider` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`.
  - [x] Update `web/src/app/layout.tsx` to add `suppressHydrationWarning` on `<html>` and wrap body contents in `<ThemeProvider>`.
  - [x] Create `web/src/components/nav/ThemeToggle.tsx` (`"use client"`) cycling `system` → `light` → `dark` (or compact popover/button with `Sun` / `Moon` / `Monitor` icon and descriptive `aria-label` + `title`) and mount it in `web/src/components/nav/AppHeader.tsx` next to `NavLinks` (visible on both mobile and desktop).
  - [x] Check dark-mode rendering on `/`, `/history`, and `/insights` (including `EditShotDialog`, `RatioCoach`, `ShotCard` score tiers, and Recharts tooltips/axes) and fix any low-contrast hardcoded colors in `globals.css` or components.
- **Tests.** Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `web/`. Manual verification in local dev across Light, Dark, and System modes on `/`, `/history`, and `/insights` with zero React hydration warnings in the browser console.
- **Acceptance:** `npm run build`, `npm run lint`, and `npx tsc --noEmit` pass; theme persists across reload and all three pages are legible in both Light and Dark mode.
- **As built:** Claude Opus 5.5, 2026-12-14. `ThemeToggle` is one header button that cycles System → Light → Dark; its icon shows the current choice and its label names the next. Until hydration it renders an empty `size-9` placeholder. The header and bean panel stay dark brown in both themes by design. Dark `--chart-1` changed from blue (`#3987e5`) to coffee (`#d4915f`) to match the light charts; nothing else needed a contrast fix. Checks: lint, `tsc`, production build. In the local app at 500px, without saving, `/`, `/history` (shot cards, Edit shot dialog) and `/insights` (charts, tooltips) are legible in Dark and Light. The choice survives reload and navigation, and there are no hydration warnings or console errors. A toast was not seen in dark, since showing one needs a save.

### CR4.2 — Align loading skeletons with final page layouts

- **Parallel:** CR4.1. **Depends on:** CR1.2, CR2.2, CR3.2.
- **Reachability:** ui — displayed automatically during route transitions to `/`, `/history`, and `/insights`.
- **Builds:** Route loading skeletons that mirror the real responsive layout of each page to prevent jarring layout shift.
- **What exists.**
  - `web/src/app/loading.tsx` renders a single-column stack even though `/` is a 2-column desktop grid under a full-width bean hero.
  - `web/src/app/history/loading.tsx` omits the filter chip row and desktop 3-column search/select bar.
  - `web/src/app/insights/loading.tsx` places a tall card *above* the 3 stat tiles instead of below.
- **What to build.**
  - [x] Update `web/src/app/loading.tsx` to mirror the page title, full-width bean hero panel, and `md:grid-cols-[1.45fr_1fr]` recipe + tasting cards.
  - [x] Update `web/src/app/history/loading.tsx` to mirror the responsive search/bean/sort bar, filter chip strip, summary line, and 3 shot-card skeletons.
  - [x] Update `web/src/app/insights/loading.tsx` to mirror the bean selector + action row, 3 stat tiles, comparison card, and 2-column chart grid.
- **Tests.** Run `npm run lint` and `npx tsc --noEmit` from `web/`.
- **Acceptance:** `npm run lint` and `npx tsc --noEmit` pass; each skeleton matches its page's desktop and mobile grid structure.
- **As built:** Claude Opus 5.5, 2026-12-14. Each skeleton copies its page's container, grid and spacing classes, and draws cards as real bordered card shells with `Skeleton` bars inside, so outlines don't jump when the page arrives. The title bar follows `.page-title`'s height (`h-9`, `lg:h-11`), and the History subtitle takes two lines on mobile as the real text does. Log Shot assumes a saved bean is selected, so the hero includes the last-shot strip and the Edit bean details row. History shows one date heading above the three cards, and Insights assumes the trend grid and scatter both render. Heights were matched by reading the components; no skeleton was compared with its page in a browser. Checks: lint, `tsc`. Review fix F1 (2026-12-14): the Log Shot bean-select skeleton now matches the 44px trigger height instead of standing in at 32px.

### Phase 4 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 4 where one is available.
  - Reviewed 2026-12-14 by DeepSeek V4.1 Flash: grade A, F1 fixed; open: none.

---

## Appendix: Non-goals

- **No database schema changes or migrations.** Do not add columns, tables, or triggers to Supabase (no persisted flavor-tag arrays, per-bean DB target ratios, or photo uploads).
- **No authentication or login flow.** The app remains URL-private as documented in `AGENTS.md`.
- **No changes to `coffee_app.py`.** The legacy Streamlit app is untouched.
- **No cross-bean comparison in Insights.** Insights stays bean-specific (operator, 2026-12-14; see CR-D3 and `web/AGENTS.md`).
- **No bulk edit, CSV export, or undo-delete.** Keep History actions scoped to single-shot edit, template reuse, and delete.
- **No automatic deployment or git push.** Pushing and deploying remain explicit operator decisions.
