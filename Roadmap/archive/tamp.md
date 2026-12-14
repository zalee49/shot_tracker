# Tamp: Put each of the app's rules in one place

The espresso tracker works, but its rules are scattered: what counts as a valid shot is written in several places that disagree, and most of the code that averages and charts shots has no tests. This plan gathers each set of rules into one tested place, so a change is made once and a rejected or failed save says plainly what went wrong. Apart from the clearer messages and no longer guessing missing bean details, the app should look and behave the same.

> **Date:** 2026-12-14.
> **Status:** Completed (2026-12-14). Phases 1–2 built and reviewed (grade A, A; decisions settled 2026-12-14). Phase 1's live check — the operator's next real shot appearing in History — was still open when archived. Not deployed.
> **Goal:** One module each for shot intake, Supabase access, the shot log and bean insights, with each module's rules tested through its interface.
> **Runtime boundary:** Local code only. Pushing and deploying are separate operator decisions.
> **Safety boundary:** No existing row in `shots` is changed and no schema change is made. Treat `web/.env.local` as live data: no builder or reviewer logs or deletes a shot through the running app or calls Supabase directly. Tests stub `fetch` or mock `@/lib/supabase`.

---

## How to read this plan

- **Each task is one agent's assignment**, start to commit. List the headings with `rg -n "^### " Roadmap/tamp.md` and read your task to the next heading, this section, the decisions your task cites, the Non-goals appendix, and the **As built** of your `Depends on:` tasks. Nothing else.
- **Landing a task:** run the test files your task names, then `npm run lint` and `npx tsc --noEmit`, all from `web/`. Flip each `- [ ]` to `- [x]` in the same diff, write **As built**, and commit before the next task. Format and rules: `.agents/skills/roadmap/SKILL.md`.
- **Commits land on `main`,** the only branch; `AGENTS.md` allows this without asking. Do not create a branch.
- **No self-review.** After the commit, stop. The operator chooses who reviews, and when.
- **Before writing Next.js code,** read the relevant guide in `web/node_modules/next/dist/docs/`, as `web/AGENTS.md` requires.
- **Phases are ordered by** risk and user payoff. Phase 1 is the write path, where a mistake reaches stored data and where the visible bug is. Phase 2 is the read path.
- **Tasks run strictly in order.** Each one edits a file the previous one changed. The shared file and the interface are written out in both tasks.
- **Where numbers come from:** reading `web/src` and running `npm test` at commit `14b4b3a` on 2026-12-14. The live database was only read, on 2026-12-14: 64 shots, none with a blank roast date.
- **Symbols, not line numbers.** The form was restyled while this was being written, and each task moves code the next one reads.

---

## 0. Decisions this plan assumes

### TP-D1 — What to save when the roast date is unknown

- **Proposed:** Leave the field blank when the date is not known, for a new bean or a saved one, and save it as unknown (`null`). Stop filling in today's date.
- **Evidence:** `beanFieldsFrom` in `LogShotForm.tsx` fills in today when a saved bean has no roast date, inside a collapsed section, so a made-up date is stored without being seen. If the field is cleared instead, the server refuses the shot with "Some fields are invalid". `Shot.roast_date` already allows `null` and `ShotCard` shows it as "—". How many stored shots carry a made-up date is unknown.
- **Decision and rationale:** Accepted by the operator, 2026-12-14. It stops made-up dates and the unexplained refusal without slowing down logging. The column accepts `NULL` (checked 2026-12-14).

### TP-D2 — Database error text stays on the server

- **Proposed:** The user sees fixed, plain copy. The database's own message goes to the server log.
- **Evidence:** A failed save currently shows the user raw text, including "SUPABASE_URL and SUPABASE_KEY must be set". A failed delete already shows plain copy.
- **Decision and rationale:** Author default, following the delete path. The operator can overrule it.

---

## 1. Baseline evidence and targets

**Recipe limits are written four times and disagree.**

| Field | Form prefill | Input attributes | Form submit check | Server action |
| :-- | :-- | :-- | :-- | :-- |
| Dose (g) | 0–30 | 0.1–30 | above 0, up to 30 | 0.1–30 |
| Yield (g) | 0–100 | 0.1–100 | above 0, up to 100 | 0.1–100 |
| Brew time (s) | 0–120 | 1–120 | 1–120 | 1–120 |
| Temperature (°C) | 80–100 | 80–100 | 80–100 | 80–100 |
| Roast date | today if missing | none | none | required |

**The three database operations fail in three ways.** `fetchShots` returns error text beside an empty list, `insertShot` throws, and `removeShot` returns `{ ok, error? }`.

**Callers must know facts about the shot list.** `savedBeans`, `previousShotsById`, `beanTrend` and `shots[0]` are correct only if shots arrive newest first. `HistoryList` repeats the bean matching that `shotsForBean` already does.

| Metric | Baseline | Target | Measurement method |
| :-- | :-- | :-- | :-- |
| Places that state recipe limits | 4 | 1 | `rg` for the limits in `web/src` |
| Failure styles in `supabase.ts` | 3 | 1 | Return types of its three functions |
| Functions that need newest-first input | 3, plus `shots[0]` | 0 | Tests that pass shuffled input |
| Tests of trend, average or scatter logic | 0 | Every rule in TP2.2 | `insights.test.ts` |

---

## Phase 1 — Write path

Medium effort. A refused shot names the field to fix, and a failed save says whether the shot was stored.

### TP1.1 [boundary] — Put every shot intake rule in one module

- **Parallel:** nothing. **Depends on:** TP-D1. The restyle of `LogShotForm.tsx` landed in `c8e8d1a`; if `git status --short` shows that file modified again, stop and say so.
- **Reachability:** ui — the Log Shot form at `/`.
- **Builds:** A log form that tells you which field to fix, with the form and the server following the same rules.
- **What exists.**
  - `web/src/components/log/LogShotForm.tsx` holds `beanFieldsFrom` and `defaultNumber` (prefill), `parseInput`, the checks in `handleSubmit`, and the `min`/`max`/`step` props on four `NumberField`s. Each field has its own `useState`. Its `beans` prop is `{ name: string; shot: Shot }[]`.
  - `web/src/actions/shots.ts` holds `shotInputSchema`, `ShotInput` and `createShot(input)`. A `"use server"` file can export only async functions at runtime, so the form cannot share rules that live there.
  - `web/src/lib/constants.ts` holds `ROAST_LEVELS`, `PROCESS_METHODS` and `ADJUSTMENT_OPTIONS`.
  - `web/src/lib/supabase.ts` exports `NewShotRow = Omit<Shot, "id">` and `insertShot(row): Promise<void>`, which throws on failure.
  - The form has no `noValidate`, so the browser checks `min`, `max` and `step` first and the app's own checks mostly see blank fields.
- **Inputs.**
  - Dose, yield, brew time, temperature — form text. Blank, not a number or out of range: refused with that field's message.
  - Bean name — form text. Blank after trimming: refused, "Add a bean name before logging this shot."
  - Roast date — form text. Blank: saved as `null` (TP-D1). Not a real date: refused, "Roast date is not a valid date."
  - Roast level, process method — form choice. Not in the list: refused, "Choose a roast level for this bean." or "Choose a process method for this bean."
  - Shot date, score, adjustments, or a value of the wrong type — only a broken or altered request can get these wrong. Refused, "Some fields are invalid. Check the form and try again."
  - Last shot, used for prefill — stored row. Number missing or out of range: the default is shown (18, 36, 28, 93).
  - Saved bean, used for prefill — stored row. Unknown roast level, process method or roast date: left blank, never guessed.
- **What to build.**
  - [x] Confirm that `shots.roast_date` accepts `NULL`. Checked in the Supabase dashboard on 2026-12-14: `text`, nullable, as is every column except `id`.
  - [x] In `constants.ts`, add `RECIPE_LIMITS` with `{ min, max, step }` for `dose` (0.1, 30, 0.1), `yield` (0.1, 100, 0.1), `brew_time` (1, 120, 1), `temperature` (80, 100, 0.5) and `rating` (1, 10, 1). Move `NewShotRow` to `lib/shots.ts`. `normalizeShot` takes its rating bounds from `RECIPE_LIMITS`; its other bounds stay loose on purpose, so old rows remain visible.
  - [x] Create `web/src/lib/intake.ts`, importable from client and server, with exactly this interface:

    ```ts
    export interface ShotDraft {
      bean_name: string;
      roaster: string;
      origin: string;
      roast_level: string;
      process_method: string;
      roast_date: string; // "" when unknown
      dose: string;
      yield: string;
      brew_time: string;
      temperature: string;
      grind_size: string;
      adjustments: string[];
      rating: number;
      tasting_notes: string;
    }
    export type CheckedShot =
      | { ok: true; row: NewShotRow }
      | { ok: false; error: string };

    export function startDraft(lastShot: Shot | null, bean: Shot | null): ShotDraft;
    export function withBean(draft: ShotDraft, bean: Shot | null): ShotDraft;
    export function nextDraft(draft: ShotDraft): ShotDraft;
    export function checkShot(draft: unknown, date: unknown): CheckedShot;
    ```

  - [x] `startDraft` snaps prefilled numbers to the field's `step`, so the browser never blocks a value the form filled in itself. With `bean` null (new bean), text fields and roast date are blank, roast level is "Light" and process method is "Washed". `withBean` replaces only the six bean fields. `nextDraft` clears adjustments and tasting notes and sets the score to 6.
  - [x] `checkShot` reports the first problem in this order: bean name, roast level, process method, roast date, dose, yield, brew time, temperature, then the rest. Range messages are built from `RECIPE_LIMITS`: "Dose must be between 0.1 and 30 g.", "Yield must be between 0.1 and 100 g.", "Brew time must be a whole number of seconds from 1 to 120.", "Temperature must be between 80 and 100 °C." It normalizes `bean_name`, joins adjustments with `", "` into `grind_direction`, and stores other text as typed, as today.
  - [x] `createShot(draft: ShotDraft, date: string): Promise<ActionResult>` calls `checkShot` and inserts `row`. Delete `shotInputSchema` and `ShotInput`. The server check stays even though the form runs the same one.
  - [x] The form keeps one `ShotDraft` in state, takes input attributes from `RECIPE_LIMITS`, calls `checkShot` before `createShot`, and works out the local date at submit, not at page load. The two selects show a "Choose" placeholder when blank. The success message uses `brewRatio` and `formatRatio` from `lib/coaching.ts`. Keep the restyled markup as it is.
  - [x] Update the `web/AGENTS.md` line that says `src/actions/shots.ts` owns create validation: `src/lib/intake.ts` owns the rules and the action enforces them.
  - [x] Boundary self-probe: the stored row has the same 15 columns and formats as before, apart from `roast_date` now being allowed to be `null`.
- **Tests.** New `web/src/lib/__tests__/intake.test.ts`; nothing covers prefill or field messages today. One case per distinct Inputs result, both ends of each range, step snapping, `withBean`, `nextDraft`, and one full valid row. In `web/src/actions/__tests__/shots.test.ts`, move the existing rejection case to the new signature and add one that a valid draft reaches `insertShot` as the expected row. Run `npx vitest run src/lib/__tests__/intake.test.ts src/actions/__tests__/shots.test.ts`.
- **Acceptance:** In the local app, blanking the dose and pressing Log Shot shows the dose message and sends no request. The operator's next real shot then appears correctly in History.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. Brew time with a decimal is now refused instead of rounded. Checks: the two test files, lint, `tsc`. Acceptance was checked in the local app against a fake local database: a blank dose showed its message and sent no request, and a valid shot stored all 15 columns. Still open: the operator's next real shot appearing in History. Review fix F1 (2026-12-14): the root `AGENTS.md` server-actions bullet now says `src/lib/intake.ts` owns the shot creation rules and `actions/shots.ts` enforces them.

### TP1.2 [boundary] — Make every database failure report the same way

- **Parallel:** nothing. **Depends on:** TP1.1; decision TP-D2.
- **Reachability:** ui — the messages shown after Log Shot at `/` and Delete shot at `/history`.
- **Builds:** A failed save or delete that says in plain words whether the change happened.
- **What exists.**
  - `web/src/lib/supabase.ts`: `fetchShots`, `insertShot` and `removeShot` each repeat the config, headers and 15-second timeout, and each fails differently (section 1). `fetchShots` also pre-checks rows that `normalizeShot` already rejects.
  - `web/src/actions/shots.ts`: after TP1.1, `createShot(draft: ShotDraft, date: string): Promise<ActionResult>` catches what `insertShot` throws and shows its text. `deleteShot` unwraps `removeShot`. Both repeat three `revalidatePath` calls. `ActionResult` is `{ ok: boolean; error?: string }` and is read by `LogShotForm` and `DeleteShotDialog`.
  - The three pages read `{ shots, error, skippedRows }` from `fetchShots`.
- **Inputs.**
  - Config — environment variables. Missing: the operation's "could not" message, and no request is sent.
  - Response — Supabase. 4xx: "could not" message, because nothing changed. 5xx, timeout or network failure on a save or delete: "may or may not" message, because the change could have gone through.
  - Shot list — Supabase. Any failed read: empty list plus an error. Body is not a list: "The database returned an unexpected response." Unreadable row: skipped and counted.
  - Delete confirmation — Supabase. Anything but exactly the requested id, including an unreadable body: "The database did not confirm that exactly one shot was deleted."
- **What to build.**
  - [x] One private request function in `supabase.ts` that owns config, headers and timeout. Keep the three exported names. None of them throws, and `error` is `null` on success:

    ```ts
    export function fetchShots(): Promise<{ shots: Shot[]; skippedRows: number; error: string | null }>;
    export function insertShot(row: NewShotRow): Promise<{ error: string | null }>;
    export function removeShot(shotId: number): Promise<{ error: string | null }>;
    ```

  - [x] Copy for a definite failure: "Could not load shots from the database.", "Could not log the shot. Check the database connection and permissions.", "Could not delete the shot. Check the database connection and permissions."
  - [x] Copy for an unknown outcome: "The database did not answer, so this shot may or may not have been saved. Check History before logging it again." and "The database did not answer, so this shot may or may not have been deleted. Reload History to check."
  - [x] On failure, `console.error` the operation, the status and the database's message. Never log the key, the headers or the shot.
  - [x] Remove the duplicate row check in `fetchShots`. Leave the pages as they are.
  - [x] In `actions/shots.ts`, drop the `try`/`catch` and share one private function for the three `revalidatePath` calls. `ActionResult` does not change.
  - [x] Boundary self-probe: no path retries a save, and the request bodies and query strings match the old ones.
- **Tests.** Extend `web/src/lib/__tests__/supabase.test.ts`, which covers only missing config, with a stubbed `fetch`: one case per distinct Inputs result, plus success for all three operations. Update the mocks in `web/src/actions/__tests__/shots.test.ts` to the new shapes. Run `npx vitest run src/lib/__tests__/supabase.test.ts src/actions/__tests__/shots.test.ts`.
- **Acceptance:** With a stubbed timeout, `createShot` returns the "may or may not have been saved" message. With stubbed 4xx database text, that text is absent from the returned error.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. A network failure logs only the error's name and code, because an invalid-header error quotes the key. A shot list whose body cannot be parsed now reports "unexpected response" instead of "could not load". Next.js's own build-time signal is passed on with `unstable_rethrow`, so a build does not log false database failures; a running page never sees it. Checks: the two test files, lint, `tsc`, production build. Acceptance was checked in the local app against a fake local database that refused, errored and timed out.

### Phase 1 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 1 where one is available.
  - Reviewed 2026-12-14 by DeepSeek V4.1 Flash: grade A, F1 fixed; open: operator's next real shot appearing in History.

---

## Phase 2 — Read path

Medium effort. The pages stop carrying rules of their own, and the averages and charts get their first real tests.

### TP2.1 — Give the pages one shot log to ask

- **Parallel:** nothing. **Depends on:** TP1.1, TP1.2.
- **Builds:** One shot log that knows shot order, which shots belong to the same bean, and which shot came before.
- **What exists.**
  - `web/src/lib/shots.ts` mixes row normalization with `beanKey`, `savedBeans`, `savedBeanName`, `shotsForBean` and `previousShotsById`.
  - `app/page.tsx`, `app/history/page.tsx` and `app/insights/page.tsx` each call `fetchShots()`, which returns `{ shots: Shot[]; skippedRows: number; error: string | null }`, and then assemble their own props.
  - `HistoryList.tsx` takes `shots`, `beanNames` and `previousById`, and repeats the bean matching inline. `InsightsView.tsx` takes `shots` and `beanNames`. `LogShotForm.tsx` takes `beans: { name: string; shot: Shot }[]` and `lastShot`.
  - All three are client code, so their props must be plain data.
- **Inputs.**
  - Shots — normalized rows, in any order. Empty list: no beans, no entries, `lastShot` is `null`.
  - Bean name — blank: the shot stays in the log with no previous shot and adds no bean. Different case or spacing: the same bean, shown under its newest spelling.
  - Shot id — `null`: sorted last.
- **What to build.**
  - [x] Create `web/src/lib/shotLog.ts` with exactly this interface, and keep the bean matching key private to it:

    ```ts
    export interface Bean { name: string; latestShot: Shot }
    export interface LogEntry { shot: Shot; previousShot: Shot | null } // previous shot of the same bean
    export interface ShotLog {
      lastShot: Shot | null;
      beans: Bean[];       // most recently used first
      entries: LogEntry[]; // newest first
    }
    export function buildShotLog(shots: Shot[]): ShotLog;
    export function findBean(beans: Bean[], name: string): Bean | null;
    export function entriesForBean(entries: LogEntry[], beanName: string): LogEntry[];
    ```

  - [x] `buildShotLog` sorts by id, highest first, and does not change the list it is given.
  - [x] Pages call `buildShotLog` and pass its parts. `HistoryList` takes `entries` and `beans`, `InsightsView` takes `entries` and `beans`, and `LogShotForm` takes `beans: Bean[]` and `lastShot`.
  - [x] A selected bean that disappears after a refresh still falls back as it does now: "All beans" in History, the first bean in Insights. Text search in History is unchanged.
  - [x] Delete the five old functions from `lib/shots.ts`.
- **Tests.** Move the saved-bean and previous-shot cases from `web/src/lib/__tests__/logic.test.ts` to a new `web/src/lib/__tests__/shotLog.test.ts`, rewritten against the new interface. Add the Inputs cases and one that shuffled input gives the same log. Run `npx vitest run src/lib/__tests__/shotLog.test.ts src/lib/__tests__/logic.test.ts`.
- **Acceptance:** `rg "beanKey|previousById|shots\[0\]" web/src/app web/src/components` finds nothing, and `/`, `/history` and `/insights` show the same beans, order and changes as before.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. Checks: the two test files, lint, `tsc`. Acceptance was checked against a fake local database: all three pages, with every bean choice and a History search, rendered the same markup as the old code.

### TP2.2 — Calculate a bean's insights in one call

- **Parallel:** nothing. **Depends on:** TP2.1.
- **Builds:** Averages and charts for a bean that come from one tested calculation.
- **What exists.**
  - `web/src/lib/insights.ts` exports `beanStats`, `beanTrend`, `ratioScorePoints`, `dateMs`, `formatChartDate`, `SCORE_DOMAIN` and `SERIES_COLORS`. `TrendPoint.bean` is never read. Trend order relies on newest-first input.
  - `web/src/components/insights/InsightsView.tsx` makes six calculations, chooses which metrics get a rolling average (ratio and score), and decides whether there is anything to chart. After TP2.1 it takes `entries: LogEntry[]` and `beans: Bean[]`, and calls `entriesForBean(entries: LogEntry[], beanName: string): LogEntry[]`, where `LogEntry` is `{ shot: Shot; previousShot: Shot | null }`.
  - `RatioScoreScatter.tsx`, `TrendChart.tsx` and `chart-theme.tsx` import from `lib/insights.ts`.
  - `brewRatio` and `formatRatio` are in `lib/coaching.ts`, `parseGrindSize` is in `lib/grind.ts`, and `RECIPE_LIMITS` is in `lib/constants.ts`.
  - The only insights test checks that `SCORE_DOMAIN` equals `[1, 10]`.
- **Inputs.**
  - Shots of one bean — normalized rows, in any order. Empty list: count 0, averages `null`, no points.
  - Date — missing: counted and averaged, but left off every chart.
  - Score, yield, dose, brew time or grind — missing or unreadable: left out of that average or chart only. A zero dose gives no ratio.
- **What to build.**
  - [x] Reduce `lib/insights.ts` to this interface:

    ```ts
    export interface TrendPoint { dateMs: number; value: number; rolling?: number }
    export interface ScatterPoint { dateMs: number; ratio: number; rating: number }
    export interface BeanInsights {
      shotCount: number;
      averageScore: number | null;
      averageRatio: number | null;
      trends: { ratio: TrendPoint[]; brewTime: TrendPoint[]; score: TrendPoint[]; grind: TrendPoint[] };
      ratioVsScore: ScatterPoint[];
      hasTrends: boolean;
    }
    export function beanInsights(shots: Shot[]): BeanInsights;
    ```

  - [x] Sort trend points oldest first by date, then by id. Today they follow id only, so this differs only if a shot was stored with an earlier date than the one before it.
  - [x] Keep the rolling rule: ratio and score only, once there are three points, with the first two points averaging what exists so far.
  - [x] Move `formatChartDate`, `SERIES_COLORS` and `SCORE_DOMAIN` to `components/insights/chart-theme.tsx`, with `SCORE_DOMAIN` taken from `RECIPE_LIMITS.rating`.
  - [x] `InsightsView` makes one `beanInsights` call and keeps only bean choice, colours, number formats and layout. The displayed text stays the same: "6.5 / 10", "2.00:1", and "—" when there is no average.
- **Tests.** New `web/src/lib/__tests__/insights.test.ts` covering each Inputs result, shuffled input, same-day ordering and the rolling rule. Remove the `SCORE_DOMAIN` case from `logic.test.ts`. Run `npx vitest run src/lib/__tests__/insights.test.ts src/lib/__tests__/logic.test.ts`.
- **Acceptance:** `/insights` shows the same three tiles and five charts for the same bean before and after the change.
- **As built:** Claude Opus 5.5, 2026-12-14. Interface as planned. `ratioVsScore` is newest first, unlike the trends, so overlapping dots stack as before. Checks: the two test files, lint, `tsc`, production build. Acceptance was checked against a fake local database: for every bean, `/insights` rendered the same tiles and chart markup as the code before Phase 2.

### Phase 2 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 2 where one is available.
  - Reviewed 2026-12-14 by DeepSeek V4.1 Flash: grade A, no findings; open: none.

---

## Appendix: Non-goals

- One shared reading of ratio and score text (candidate 5 of the architecture review). The copies agree today.
- Correcting roast dates already stored as a guess. They cannot be told apart from real ones.
- Schema changes, including a key that would stop a retried save from storing a shot twice.
- Loading more shots than Supabase returns in one response. Hosted projects usually cap this at 1,000 rows, so it matters only if the log gets that long.
- Visual changes, a login, cross-bean comparison, or any change to `coffee_app.py`.
