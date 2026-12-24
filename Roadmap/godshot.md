# Godshot: Rebuild the tracker around your best shot of each bean

This plan rebuilds the look and flow of a personal espresso tracker. Logging becomes three quick steps that follow how a coffee is really made, every bean gets its own colour, and the app points you back to the best shot you have pulled with that bean. It also stops the app from saving scores and measurements nobody entered.

> **Date:** 2026-12-24.
>
> **Status:** All four phases built locally. Phase 1 reviewed separately. Independent reviews pending for Phases 2–4.
>
> **Goal:** Record only what the operator entered or timed, coach toward each bean's best shot, keep unfinished shots safe, and ship the bean-colour design on every screen.
>
> **Runtime boundary:** Local code only. Pushing and deploying are separate operator decisions.
>
> **Safety boundary:** No schema change, and no edit to existing rows. `web/.env.local` points at live data: builders and reviewers exercise saves, edits and deletes only through `npm run dev:mock` (GS1.1). The repository is public, so commit no exported shots.

---

## How to read this plan

- **Each task is one agent's assignment**, start to commit. List the headings with `rg -n "^### " Roadmap/godshot.md` and read your task to the next heading, this section, the decisions your task cites, the Non-goals appendix, and the **As built** of your `Depends on:` tasks. Nothing else.
- **Before building,** check **What exists** against the code. If it no longer matches, or your check still fails after two fix attempts, stop and report.
- **Landing a task:** iterate on affected cases, verify task checks once at landing, tick its box in the same diff, write **As built**, and commit before the next task. Every task also passes `npm run lint` and `npx tsc --noEmit` from `web/`. Rules: `.agents/skills/roadmap/SKILL.md`.
- **No self-review.** After the commit, stop. The operator chooses who reviews, and when.
- **Phases are ordered by** prerequisite, then daily payoff: honest data and the design system, then logging, History, and the bean pages.
- **UI tasks follow the mockup:** `Roadmap/assets/godshot-concept.png`, with exact sizes in `godshot-concept.html` beside it. Where they disagree, this plan wins. Known differences: controls have a visible outline (GS1.3), ratios read `1:2.67`, and yield starts blank (GS2.2).
- **UI checks** run against `npm run dev:mock` at 390×844 and 1280×800, in light and dark, with no console errors. Tap targets are at least 44×44px. Each UI task updates the `loading.tsx` of any page whose layout it changes.
- **Before writing Next.js code,** read the guide the task names under `web/node_modules/next/dist/docs/`.
- **Where numbers come from:** measured 2026-12-24 from a read-only snapshot of the 65 stored shots, and from driving a production build at commit `9f0559d` against a local mock.

---

## 0. Decisions this plan assumes

### GS-D1 — Give every bean its own colour

- **Proposed:** The mockup direction: neutral surfaces, one bold typeface, ink-coloured actions, and one colour per bean.
- **Evidence:** The current cream, serif and terracotta look is generic, and beans can only be told apart by reading their names.
- **Decision and rationale:** Accepted by the operator, 2026-12-24 (option A of three). The colour also makes the app easier to use.

### GS-D2 — Allow unscored shots

- **Proposed:** Score starts blank, a shot can be saved without one, and the Log page reminds you to score it.
- **Evidence:** 29 of 65 scores equal the form's default of 6, and 28 of those have no notes.
- **Decision and rationale:** Accepted by the operator, 2026-12-24 (option A). **Gate:** the database must accept an empty `rating`. The app's key cannot read the schema, so the operator checks it in the Supabase SQL editor before GS1.2 starts:

```sql
select column_name, is_nullable from information_schema.columns
where table_schema = 'public' and table_name = 'shots' and column_name = 'rating';
```

- **Gate result:** `YES`, checked by the operator in the Supabase SQL editor, 2026-12-24. `rating` accepts null, so GS1.2 is open.

### GS-D3 — Aim for the bean's best shot

- **Proposed:** Replace the single target ratio with the highest-scoring shot of each bean. The newest wins a tie. A bean with no scored shot starts at 1:2. The app says how many scored shots the advice rests on.
- **Evidence:** On 9 of 11 beans the best shot falls outside the current "on target" band.
- **Decision and rationale:** Accepted by the operator, 2026-12-24 (option A). It uses scores already being recorded.

### GS-D4 — Make the timer the main path, easy to skip

- **Proposed:** Set up leads to a large Start shot button, with "Log without the timer" below it.
- **Evidence:** On a 390×844 phone the timer sits behind the Log Shot button until the page is scrolled.
- **Decision and rationale:** Accepted by the operator, 2026-12-24 (option A).

### GS-D5 — Defaults chosen by the author

The operator can overrule any of these before the task that uses it.

- "Latest" and "previous" follow shot date, then ID, so a backdated shot no longer counts as the last one.
- Delete waits six seconds behind an Undo, replacing the confirmation dialog. Closing the page in that time keeps the shot.
- Adjustment chips go away. The app works out what changed from the numbers. Stored values are kept.
- Existing scores of 6 stay as they are and count as real scores.

---

## 1. Baseline evidence and targets

| Metric | Baseline | Target | Measurement method |
| :-- | :-- | :-- | :-- |
| Score chosen by the operator | Prefilled with 6 | Always blank until tapped | Log flow on the mock |
| Yield and time entered or timed | Prefilled; 14 of 54 repeat shots match the previous yield and time exactly | Blank until entered or timed | Log flow on the mock |
| Taps to save an untouched form | 1 | Not possible | Log flow on the mock |
| Advice matches the bean's best shot | Best shot is on target for 2 of 11 beans | Every bean with a scored shot | Unit tests on `aimFor` |
| Unfinished shot after a tab switch | Lost, and a running timer resets | Kept, also after a reload | Log flow on the mock |
| Shots visible per phone screen in History | Under 2 | At least 8 | 390×844 screenshot |
| Search and filters after leaving and returning | Lost | Kept | History on the mock |
| Edit form height on a phone | 1,448px inside a 609px window | Full screen, score and notes first | 390×844 screenshot |
| Control outline contrast | 1.54:1 light, 1.5:1 dark | At least 3:1 | Computed from the tokens |

---

## Phase 1 — Honest data and the new look

Medium effort. Stops made-up scores at once, and gives every later screen its colours, type and safe test setup.

### GS1.1 — Run the app against a local practice database

- **Parallel:** nothing. **Depends on:** nothing.
- **Reachability:** script — `npm run dev:mock`, listed in the Commands sections of `AGENTS.md` and `web/AGENTS.md`, and under Run locally in `web/README.md`.
- **Builds:** One command that runs the whole app on made-up shots, so saving and deleting can be tried without touching real ones.

**What exists.** `web/src/lib/supabase.ts` (`requestShots`) sends every request to `${SUPABASE_URL}/rest/v1/shots`: `GET ?order=id.desc`; `POST` with a row; `PATCH` and `DELETE` with `?id=eq.<id>&select=id`, which expect `[{ "id": <id> }]` back. Variables set in the shell override `web/.env.local`. Next.js refuses a second `next dev` in the same folder.

**What to build.**

- [x] `web/scripts/mock-db.mjs`, using only Node built-ins: an in-memory server on `127.0.0.1:4999` covering those four requests, which then starts `next dev -p 3100` with `SUPABASE_URL=http://127.0.0.1:4999` and `SUPABASE_KEY=mock` in its environment, which take precedence over `web/.env.local`. It stops both on exit. The script itself never reads `.env.local` (the child `next dev` still loads it for any other variables).
- [x] About 40 invented shots over 5 beans, dated relative to today. Include an unscored shot from today, an undated shot, a backdated shot with a high ID, missing temperature and brew time, a non-numeric grind ("2.5 turns"), one bean spelled in two cases, and one bean with a single shot.
- [x] Control routes: `POST /__mode/<ok|down|empty|slow>` and `POST /__reset`. `slow` delays each reply by 1.5s.
- [x] It prints `Practice database: nothing here reaches Supabase.` If port 4999, port 3100 or the Next.js lock is taken, it says which and exits without stopping the other process.
- [x] Add the script to `web/package.json`, the Commands sections of `AGENTS.md` and `web/AGENTS.md`, and the script list under Run locally in `web/README.md`.

**Tests.** Manual: log, edit and delete a shot, restart, and confirm the original data returns. Switch through each mode.

**Acceptance:** All three pages show only the invented beans, and the terminal shows their requests reaching `127.0.0.1:4999`. `web/.env.local` is not touched.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Exercised all pages, create, edit, delete, each mode and restart. Loopback requests confirmed. Next refreshed its generated guidance.

Review fix F1 (2026-12-24): an app listening on every address went unnoticed on port 3100 or 4999; the script now tests each port by connecting to it.
Review fix F2 (2026-12-24): a lock file left by a crash blocked every later start; only a lock held by a live process counts now.

### GS1.2 [boundary] — Save only what was entered, and find each bean's best shot

- **Parallel:** nothing. **Depends on:** GS1.1; GS-D2 gate result `YES`; GS-D3, GS-D5.
- **Reachability:** ui — the score picker on `/` and in Edit shot starts blank. The rest is used via GS2.2, GS2.4 and GS4.2.
- **Builds:** You can save a shot without a score, and the app knows which shot of each bean was the best.

**Gate.** This task starts only when the GS-D2 gate result in §0 is `YES` (the operator runs its SQL check first). If it is `NO`, stop and report without building.

**What exists.**

- `web/src/lib/intake.ts`: `ShotDraft.rating` is a `number`; `DEFAULT_SCORE = 6` fills it in `startDraft`, `nextDraft` and `storedScore`. `storedNumber` puts a default recipe value in place of a missing one when a stored shot is edited. `checkShot` returns only the first problem.
- `web/src/lib/shotLog.ts`: `newestFirst` sorts by ID alone. `buildShotLog` derives `lastShot`, `beans` and each `previousShot` from that order.
- `web/src/lib/supabase.ts` `patchShot(shotId, row: NewShotRow)`; `web/src/actions/shots.ts` `updateShot`, `revalidateShotPages`.
- `ScorePicker.tsx`, `LogShotForm.tsx` and `EditShotDialog.tsx` show the score. `scoreText(null)` already returns "Not scored".

**Inputs.**

- `rating` in a draft — tapped by the operator. Missing: saved as `null`. Outside 1–10 or not whole: refused.
- Stored shot being edited. Missing dose, yield, time or temperature: blank in the form, and refused on save until filled. Missing score: stays unscored.
- Shot date used for ordering — stored. Missing: sorted after every dated shot.
- Shots offered to `bestShot` — one bean's shots (the caller filters by bean; neither function does). Missing score, dose or yield, or a dose or yield of 0: not eligible.

**What to build.**

- [x] Make `ShotDraft.rating` a `number | null` that starts `null`, remove `DEFAULT_SCORE`, and make `checkShot` accept `null`. `draftFromShot` leaves missing numbers `""`; the `?from=` path in `LogShotForm` keeps its current prefill.
- [x] Add `issues: { field?: ShotField; message: string }[]` to the failure side of `CheckedShot`, holding every problem in field order. `error` and `field` stay and repeat the first.
- [x] Sort `newestFirst` by date descending, then ID descending, undated last. Correct the comment on `ShotLog.entries`.
- [x] Create `web/src/lib/best.ts`:

```ts
export interface BestShot {
  shot: Shot;
  /** Scored shots of this bean, including the best one. */
  scoredCount: number;
}
/** Highest score wins; the newest wins a tie. */
export function bestShot(shots: Shot[]): BestShot | null;

export interface Aim {
  yield: number; // dose × ratio, rounded to 0.1 g
  time: number; // seconds
  best: BestShot | null; // null: the 1:2, 28 s starting point
}
export function aimFor(shots: Shot[], dose: number): Aim;
```

Both functions take one bean's shots; neither filters by bean name. `aimFor` uses the best shot's ratio (its yield ÷ dose) and brew time, so a best shot with no brew time gives `time: 28`; with no best it returns 1:2 and 28 s.

- [x] Add the server action `rateShot(shotId: number, rating: number, tastingNotes: string): Promise<ActionResult>`. It validates the ID, a whole score of 1–10 and the notes, then patches only `rating` and `tasting_notes`, and calls `revalidateShotPages()` after a successful patch. Widen `patchShot` to `Partial<NewShotRow>`.
- [x] `ScorePicker` accepts `number | null`: with no score nothing is selected and `1` takes keyboard focus. Both forms show "Not scored" in place of "6/10".

**Tests.** Extend `intake.test.ts`, `shotLog.test.ts`, `supabase.test.ts` and `actions/__tests__/shots.test.ts`; add `best.test.ts`. Cover each **Inputs** line, several issues at once, a backdated shot with the highest ID, tied best scores, and a `rateShot` request body holding exactly two keys. Run those five files.

**Acceptance:** On the practice database, an untouched score saves as unscored, shows "Not scored" in History, and stays unscored after an unrelated edit.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Five focused suites passed. Confirmed a null score in History after creation and a notes-only edit. Probed invalid inputs and two-key PATCH payloads.

### GS1.3 — Apply the new colours, type, navigation and app icon

- **Parallel:** nothing. **Depends on:** GS1.2 (both change `shotLog.ts`); GS-D1.
- **Reachability:** ui — every page, plus the browser tab and the phone's home screen.
- **Builds:** The app has its new look, each bean keeps the same colour as shots are added or edited, and it can be added to a home screen with its own icon.

**What exists.** `web/src/app/globals.css` holds the shadcn colour variables, an unused `--sidebar-*` block, the `--chart-*` tokens (only `--chart-1` is used, by the Insights charts), `.page-title` and `.bean-panel`. `layout.tsx` loads Geist. `AppHeader.tsx`, `NavLinks.tsx` and `BottomNav.tsx` each hardcode colours, and the last two repeat the same tab list. `favicon.ico` is the Vercel default. There is no `not-found.tsx` or manifest. `StatusBanners.tsx` has no retry.

**What to build.**

- [x] Replace the colour variables, keeping the shadcn names so existing parts restyle themselves. Remove the sidebar tokens; keep any chart token until GS4.2 replaces its chart.

| Role | Light | Dark |
| :-- | :-- | :-- |
| Page background | `#eef0ef` | `#17191c` |
| Card, popover | `#ffffff` | `#23272b` |
| Text | `#17191c` | `#eef0ef` |
| Secondary text | `#5a6267` | `#a3abaf` |
| Primary button / its text | `#17191c` / `#ffffff` | `#eef0ef` / `#17191c` |
| Divider | `#d5dadb` | `#343a3f` |
| Control outline (`--input`) | `#7a8387` | `#767f84` |
| Delete and errors | `#b3261e` | `#ff8a80` |

- [x] Use Archivo with its `wdth` axis for all text (`docs/app/api-reference/components/font.md`). Large names and numbers use weight 700–750 at width 72–84%. Remove Geist, Geist Mono and the Georgia titles. Headings and labels use sentence case.
- [x] Add `color: string` to `Bean` in `shotLog.ts`, from `web/src/lib/beanColors.ts`. Beans take colours in order of their lowest shot ID, wrapping after ten: `#f2a65a #5fb3a3 #9aa8ec #ee8fa6 #b7cc52 #72b7e6 #f0826a #c79be0 #d6b98c #f0cb45`. A shot with a blank bean name uses `#c9cfd1`. Text on a bean colour is always `#17191c`, in both themes. Because the order comes from the lowest shot ID still stored, deleting a bean's earliest shot can move colours; adding or editing shots cannot.
- [x] Buttons, inputs and select triggers are at least 44px tall by default. The destructive button is solid.
- [x] Below 768px, hide the top bar, keep the bottom tabs, respect the safe areas, and put the theme control in a footer on History and Insights. From 768px, a neutral top bar holds the name, tabs and theme control. Share one tab list.
- [x] Add `not-found.tsx` with a link to Log, a Try again button on the database error banner (`router.refresh()`), and one shared empty state using `highlands.svg` with an action link.
- [x] Add `manifest.ts` and icons made from `BeanMark` on apricot (`docs/app/api-reference/file-conventions/metadata/`). Remove the Vercel favicon and the five unused starter SVGs in `web/public/`.

**Tests.** `beanColors.test.ts`: the same colours in any input order, spellings of one bean share a colour, the eleventh bean wraps, and logging or backdating a shot changes none.

**Acceptance:** Screenshots of all three pages, the 404, the empty state and the outage banner in both themes. The manifest and icons load without errors.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Color and ordering tests passed. Captured six views in both sizes and themes. Only deliberate 404 and outage diagnostics appeared. Icon and manifest requests returned 200. Outline contrast against page or card is at least 3.38 to 1.

Review fix F3 (2026-12-24): headings and labels in History, Edit shot and Insights were still in capitals; they use sentence case now.
Review fix F4 (2026-12-24): the empty-state picture had a dark block on its left edge, left over from the old brown panel; removed.
Review fix F5 (2026-12-24): the app name and "View in History" links were under 44px tall; both reach 44px now.

### Phase 1 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 1 where one is available.

  2026-12-24, Claude Opus 5.6: **B** as delivered. F1–F5, all fixed. Nothing open.

---

## Phase 2 — Log a shot in three steps

Large effort, highest daily payoff. The page used every morning becomes Set up, Pull, Taste.

### GS2.1 — Remember an unfinished shot and its timer

- **Parallel:** nothing. **Depends on:** GS1.2.
- **Reachability:** via GS2.2.
- **Builds:** A half-entered shot, including a running timer, survives switching tabs, reloading and locking the phone.

**What exists.** `LogShotForm.tsx` keeps everything in `useState`, and `ShotTimer.tsx` counts from `performance.now()`; both reset when the page unmounts. `useTargetRatio.ts` shows the repo's `localStorage` pattern, and `useToday.ts` its way of avoiding hydration mismatches. `stepRecipeValue` in `intake.ts` steps by the validation step (yield 0.1 g). `grind.ts` only reads numbers.

**Inputs.**

- Saved session — `localStorage`. Missing, malformed, an unknown version, or older than 12 hours: discarded, and the form starts fresh. Storage blocked: kept in memory only.
- Timer start — wall-clock time, so it survives a reload. Over 120 seconds, or a clock that moved backwards: the pull ends with time left blank and `overran` set.
- Current grind text. Not purely a number ("2.5 turns"): no steps offered, typing still works.

**What to build.**

- [x] `web/src/lib/logSession.ts`, pure functions:

```ts
export type LogStep = "setup" | "pull" | "taste";
export interface LogSession {
  version: 1;
  savedAt: number; // epoch ms
  step: LogStep;
  beanName: string | null; // null: a new bean
  draft: ShotDraft;
  aim: string; // grams, as typed
  shotDate: string | null; // null follows today
  timerStartedAt: number | null; // epoch ms while running
  overran: boolean;
}
export function parseSession(raw: string | null, now: number): LogSession | null;
export function startPull(session: LogSession, now: number): LogSession; // clears brew_time
export function stopPull(session: LogSession, now: number): LogSession; // fills it, step "taste"
export function cancelPull(session: LogSession): LogSession; // back to "setup", no time
```

- [x] `web/src/lib/useLogSession.ts`: `useLogSession(): { session: LogSession | null; save(next: LogSession): void; clear(): void }`, stored under `log_session`. A session exists only after the operator changes something, so an existing session means a shot is in progress.
- [x] `stepRecipeValue(current: string, field: RecipeField, deltaSteps: 1 | -1, blankStart?: number): string` uses tap sizes of 0.1 g dose, 1 g yield, 1 s and 0.5 °C, keeps typed decimals (37.8 + 1 is 38.8), and `blankStart` sets what the first tap on a blank value fills.
- [x] In `grind.ts`, add `grindStep(recent: string[]): number`, one unit of the most decimal places (0–2) among up to 20 recent numeric grinds, or 1 with none; and `stepGrind(current: string, step: number, delta: 1 | -1): string | null`, never below 0, keeping a leading "." style, `null` when not numeric.

**Tests.** `logSession.test.ts` for each **Inputs** line, and a pull that continues across a reload. In `intake.test.ts` and `logic.test.ts`: yield keeping decimals, `blankStart`, `.7` stepping to `.71` when `.73` is recent, `.79` to `.8`, `11` to `12`, and "2.5 turns".

**Acceptance:** Those test files pass. The only visible change is the new tap sizes on the current steppers.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Session, intake and logic tests passed, including reload, expiration, clock jumps and grind precision.

### GS2.2 [boundary] — Replace the log form with Set up and Taste

- **Parallel:** nothing. **Depends on:** GS1.3, GS2.1; GS-D3, GS-D4, GS-D5.
- **Reachability:** ui — `/`, the Log tab.
- **Builds:** Logging starts with the bean, grind, dose and a suggested aim, and ends with what came out and how it tasted. Leaving halfway loses nothing.

**What exists.**

- `web/src/app/page.tsx` passes `beans`, `lastShot`, `templateShot` (from `?from=<id>`) and `disabled` to `LogShotForm`, which holds the whole form and also exports `BeanDetailInputs`, `FieldError`, `NumberField`, `TastingNoteChips`, `FIELD_IDS`, `invalidProps`, `ErrorFor` and `SetField`. `EditShotDialog.tsx` imports those.
- From GS2.1, GS1.2 and GS1.3, the interfaces below, repeated verbatim. `Bean.color` is `string` on `Bean` in `web/src/lib/shotLog.ts` (GS1.3).

```ts
// GS2.1 — web/src/lib/logSession.ts
export type LogStep = "setup" | "pull" | "taste";
export interface LogSession {
  version: 1;
  savedAt: number; // epoch ms
  step: LogStep;
  beanName: string | null; // null: a new bean
  draft: ShotDraft;
  aim: string; // grams, as typed
  shotDate: string | null; // null follows today
  timerStartedAt: number | null; // epoch ms while running
  overran: boolean;
}
export function parseSession(raw: string | null, now: number): LogSession | null;
export function startPull(session: LogSession, now: number): LogSession; // clears brew_time
export function stopPull(session: LogSession, now: number): LogSession; // fills it, step "taste"
export function cancelPull(session: LogSession): LogSession; // back to "setup", no time
// GS2.1 — web/src/lib/useLogSession.ts
export function useLogSession(): { session: LogSession | null; save(next: LogSession): void; clear(): void };
// GS2.1 — intake.ts and grind.ts
export function stepRecipeValue(current: string, field: RecipeField, deltaSteps: 1 | -1, blankStart?: number): string;
export function grindStep(recent: string[]): number;
export function stepGrind(current: string, step: number, delta: 1 | -1): string | null;
// GS1.2 — web/src/lib/best.ts (both take one bean's shots; neither filters by bean)
export interface BestShot {
  shot: Shot;
  /** Scored shots of this bean, including the best one. */
  scoredCount: number;
}
export function bestShot(shots: Shot[]): BestShot | null;
export interface Aim {
  yield: number; // dose × ratio, rounded to 0.1 g
  time: number; // seconds
  best: BestShot | null; // null: the 1:2, 28 s starting point
}
export function aimFor(shots: Shot[], dose: number): Aim;
// GS1.2 — CheckedShot failure side; also ShotDraft.rating: number | null
{ ok: false; error: string; field?: ShotField; issues: { field?: ShotField; message: string }[] }
```

**Inputs.**

- `?from=<id>` — a shot's recipe. Unknown ID: ignored. A pull is running: ignored. Otherwise it starts a new session, then leaves the URL so a reload does not repeat it.
- `?bean=<name>` — opens on that bean. Unknown, or a shot is in progress: ignored.
- Saved session naming a bean that no longer exists: kept as a new bean with its details filled in.
- Database unavailable: fields and the session keep working; saving is disabled with the reason.

**What to build.**

- [x] Move the shared field parts to `web/src/components/shot/fields.tsx` and update both users.
- [x] `LogFlow.tsx` replaces `LogShotForm` and renders one component per `LogStep`. Until GS2.3, Set up's main button is "Log without the timer" and moves straight to Taste (no timer yet); GS2.3 adds Start shot above it. At `pull` it shows Taste until GS2.3 lands. The Back button or gesture returns from Taste to Set up.
- [x] `StepperRow.tsx`: label, helper line, −, a tappable number, +. Holding a button repeats, faster after one second.
- [x] `BeanPicker.tsx` in `components/beans/`: a full-height sheet on phones and a popover from 768px. Each bean shows its colour, last used date, best score and days off roast. New bean comes first.
- [x] Set up: bean header; last shot line; a best-shot card ("8/10 at 48 g in 28 s, from 9 scored shots") with "Use that recipe"; rows for grind, dose and aim. Changing dose rescales an aim the operator has not touched (`aim: ""` means untouched, so the shown aim follows dose × ratio). Shot date, temperature and bean details sit under "More". The card is hidden when the last shot is the best one.
- [x] A new bean starts with no grind, roast level or process, which are chosen by tapping, and with 18 g, 93 °C and a 1:2 aim.
- [x] Taste: yield and time start blank with the aim as a hint; "Use 48 g" fills yield in one tap; then score, tasting chips and a note. Log shot is the main button, labelled "Log without a score" until a score is picked. That replaces the mockup's separate "Score it later".
- [x] Failed checks show every message beside its field, open the step holding the first one, and focus it. After saving, the session clears, the saved bean stays selected, the date returns to today, and a toast shows (GS2.4 replaces it).
- [x] Delete `LogShotForm`, `LastShotBanner`, `RatioCoach` and `ShotTimer`.

**Tests.** Pure rules (when aim rescales, the best-card condition, session from `?from=`) go in `logSession.ts` with unit tests. Manual on the practice database: tab switch and reload mid-shot, new bean, backdated shot, two errors at once, `?from=` followed by a reload, and database down.

**Acceptance:** An untouched form cannot be saved. A half-filled shot survives a tab switch and a reload. Set up fits a 390×844 screen without scrolling, with "More" closed.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Session tests and both viewport/theme pairs passed. Verified two errors, tab and reload recovery, Back, a new backdated bean, one-shot recipe link and disabled outage save. Closed setup fit 390×844.

Review fix F1 (2026-12-24): clearing the aim put the suggestion straight back, so typing 50 gave 4050; a cleared field now stays empty until you leave it.
Review fix F2 (2026-12-24): after "Use that recipe" the aim ignored a dose change; a best-shot recipe now counts as an untouched aim and follows the dose.
Review fix F3 (2026-12-24): the two-minute timer warning stayed on Taste after choosing "Log without the timer"; that choice clears it.
Review fix F4 (2026-12-24): removed `withBean` and `nextDraft`, unused since the old form went.

### GS2.3 — Fill the screen like a cup during the pull

- **Parallel:** nothing. **Depends on:** GS2.2; GS-D4.
- **Reachability:** ui — Start shot, on `/`.
- **Builds:** Starting a shot opens a full-screen timer that fills with the bean's colour and marks the time of your best shot.

**What exists.** `LogFlow` shows Taste at the `pull` step. From `web/src/lib/logSession.ts` (GS2.1): `LogSession` (fields used here: `beanName`, `draft.dose`, `step`, `timerStartedAt`, `overran`), `startPull(session: LogSession, now: number): LogSession`, `stopPull(session: LogSession, now: number): LogSession` and `cancelPull(session: LogSession): LogSession`. From `web/src/lib/best.ts` (GS1.2): `aimFor(shots: Shot[], dose: number): Aim`, where `Aim` is `{ yield: number; time: number; best: BestShot | null }` and `BestShot` is `{ shot: Shot; scoredCount: number }`.

**Inputs.**

- Screen wake lock — a browser feature. Unsupported, refused or lost: the timer carries on without a message. Asked for again when the page becomes visible.
- `overran` from GS2.1: Taste explains that the timer gave no usable time (it passed two minutes, or the clock moved backwards) and asks for the time.

**What to build.**

- [x] `PullStep.tsx`, covering navigation: bean, dose and aim at the top; the elapsed whole seconds, very large; a dashed line at 79% of the height reading "Best shot, 28 s", or "Starting point, 28 s" without a best; a Stop button at least 120px tall; and a small Cancel.
- [x] The fill reaches the dashed line at the target time, keeps rising after it, and stops at the top. It is drawn from the start time, so it is right after a reload or an unlock. With reduced motion it moves once a second.
- [x] Start shot becomes the main button, with "Log without the timer" below it.
- [x] Focus starts on Stop. Screen readers hear the start, the target time and the stop, not every second.

**Tests.** Manual on the practice database: reload mid-pull, pass the target, cancel, pass 120 seconds, and reduced motion.

**Acceptance:** Screenshots before and past the target line. After a reload mid-pull the count is within one second of a separate stopwatch.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Observed 2 seconds at 2.75 elapsed after reload. Captured both sides of the target at both widths and themes. Exercised Cancel, Stop, reduced motion and simulated 121 seconds.

### GS2.4 [boundary] — Show how the shot compares, and remind about unscored ones

- **Parallel:** nothing. **Depends on:** GS2.3.
- **Reachability:** ui — `/`, after Log shot, and a reminder at the top of Set up.
- **Builds:** After logging you see how the shot did against your last and best, and the Log page offers to score any recent shot you skipped.

**What exists.** `LogFlow` shows a toast after `createShot` (GS2.2). From GS1.2: `rateShot(shotId: number, rating: number, tastingNotes: string): Promise<ActionResult>`; `bestShot(shots: Shot[]): BestShot | null` (one bean's shots; returns `{ shot: Shot; scoredCount: number }`); and `ScorePicker` accepts `value: number | null` with the same `id`, `labelledBy` and `onChange` props. The tasting chips are in `components/shot/fields.tsx`.

**Inputs.**

- Previous and best shots, taken before saving. None: "First Sunrise logged". Previous unscored: compare the recipe only.
- Unscored shots — stored, dated within the last 7 days. More than one: the newest, with a count. Undated or older: no reminder.

**What to build.**

- [x] `ResultStep.tsx`, replacing the success toast: the score or "Not scored yet"; one sentence ("Your best Sunrise yet", "One point below your best", "Ties your best"); what changed since the last shot; "Pull another" and "View in History". It is not saved in the session.
- [x] Put the sentence and change rules in `web/src/lib/result.ts` as pure functions.
- [x] The reminder ("Sunrise from today isn't scored") opens a small sheet with score, chips and note, and saves with `rateShot`. If saving fails, the sheet stays open with what was entered.

**Tests.** `result.test.ts`: first shot, new best, tie, below best, unscored, unscored previous. Manual: the reminder disappears after scoring, and a failed save keeps the input.

**Acceptance:** On the practice database, log without a score, then score from the reminder. History shows the score, and nothing else on the shot changed.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Result tests passed. Captured both sizes and themes. Simulated a failed score patch, confirmed preserved input, retried and checked History and the complete stored row. Only score and notes changed.

### Phase 2 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 2 where one is available.

  2026-12-24, Claude Opus 5.6: **B** as delivered. F1–F4, all fixed. Nothing open.

---

## Phase 3 — A History you can scan

Medium effort. Four times as many shots on screen, and safe, obvious editing.

### GS3.1 [boundary] — Give each shot its own page, with safer editing and Undo

- **Parallel:** nothing. **Depends on:** GS2.2; GS-D5.
- **Reachability:** ui — `/history/<id>`, from "Open shot" on each History card.
- **Builds:** Tapping a shot opens everything about it. Editing warns before losing changes, and a deleted shot can be brought back for six seconds.

**What exists.** `ShotCard.tsx` hides details and actions in a collapsible. `EditShotDialog.tsx` is a centred dialog that puts bean details first and closes on Escape without warning. `DeleteShotDialog.tsx` confirms, then calls `deleteShot`. `metricDeltas` in `deltas.ts` computes changes. From GS2.2: the shared field parts live in `web/src/components/shot/fields.tsx`. From GS1.2: `CheckedShot`'s failure side is `{ ok: false; error: string; field?: ShotField; issues: { field?: ShotField; message: string }[] }`.

**Inputs.**

- `<id>` in the URL. Not a whole number, or no such shot: the not-found page.
- Pending delete — kept in memory. Page closed first: the shot is never deleted. Delete refused or unanswered: the shot reappears with the server's message.

**What to build.**

- [x] `web/src/app/history/[id]/page.tsx`: bean colour header, score, recipe, what changed since the previous shot, notes and details, then Edit, Use this recipe (`/?from=<id>`) and Delete. The Back control returns to History as it was left.
- [x] Editing is full screen on phones, ordered score, notes, recipe, bean details. Closing with changes asks "Discard changes?". It shows every issue at once. Adjustment chips go; the stored value is kept.
- [x] `web/src/lib/pendingDeletes.ts` and a component in the root layout: `deleteWithUndo(shotId, label)` hides the shot, shows an Undo toast, and calls `deleteShot` after 6 seconds, including when the operator has moved to another page. `usePendingDeletes(): ReadonlySet<number>` lets lists hide it.
- [x] Replace the card's collapsible with "Open shot". Delete `DeleteShotDialog` and `AdjustmentChips`.

**Tests.** `pendingDeletes.test.ts` with fake timers: undo stops the request, the timer sends exactly one, two shots stay independent, and a failure restores the shot. Manual: discard warning by Escape, Close and Back.

**Acceptance:** On the practice database, delete, undo, delete again, and change page within six seconds. The shot is gone only after the second delete.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Pending-delete and action tests passed. Reused the root Toaster with expanded Undo actions. Checked both sizes/themes, three discard paths, edit, Undo, then deletion while on Log. PATCH omits legacy adjustments.

Review fix F1 (2026-12-24): deleting a shot opened an unfiltered History; it now returns to the list as it was left.
Review fix F2 (2026-12-24): a deleted shot flashed back into the list for a moment when its delete finished; it stays hidden after success.

### GS3.2 — Turn History into a compact list that keeps its filters

- **Parallel:** nothing. **Depends on:** GS3.1.
- **Reachability:** ui — `/history`, the History tab.
- **Builds:** At least eight shots fit on a phone screen, and your search and filters are still there when you come back.

**What exists.** `HistoryList.tsx` keeps search, filters and sort in `useState`; only the bean is in the URL. `history.ts` has `selectHistory`, `groupHistoryByDate`, `historyFilters` and `historySorts`. "On target" depends on the global ratio that GS-D3 retires. From GS3.1: `usePendingDeletes(): ReadonlySet<number>` in `web/src/lib/pendingDeletes.ts`.

**Inputs.**

- `q`, `bean`, `show` (repeatable) and `sort` in the URL. Unknown bean, filter or sort: ignored, and the rest still apply.

**What to build.**

- [x] In `history.ts`, add `parseHistoryQuery(params: URLSearchParams): HistoryQuery` and `historySearch(query: HistoryQuery): string`, where `HistoryQuery` is `{ bean: string | null; search: string; filters: HistoryFilter[]; sort: HistorySort }`. Filters become "8+ score", "Improved", "With notes" and "Not scored". Sorts become "Newest", "Oldest", "Highest score" and "Lowest score". Drop `targetRatio` from `selectHistory`.
- [x] Remove the target-ratio control and its `useTargetRatio`, `TargetRatioPopover` and `ratioFlag` imports from History.
- [x] Write changes with `window.history.replaceState`, so typing does not refetch from the database (`docs/app/getting-started/linking-and-navigating.md`).
- [x] `ShotRow.tsx`, at least 64px, a link to the shot: colour strip, bean, one line ("18 → 36 g, 9 s, grind .8 (was .77)") and a large score, or a dash with "Not scored". From 768px, notes and days off roast get their own columns.
- [x] Sticky group headings with the shot count and best score. "Search and filter" opens the controls, and active filters stay visible as removable chips.
- [x] No matches: name the active filters and offer "Clear filters". Hide pending deletes. Delete `ShotCard`.

**Tests.** `history.test.ts`: the query survives a round trip, each unknown value is ignored, the new filter works, and group counts are right.

**Acceptance:** A 390×844 screenshot shows at least eight shots. Search, open a shot, go back: search, filters and scroll position are unchanged.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. History tests passed. Nine complete rows at 390×844 and eight at 1280×800 in both themes. Confirmed search and filter retention via tabs and detail Back, including the original 200 px scroll offset on Back.

### Phase 3 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 3 where one is available.

  2026-12-24, Claude Opus 5.6: **B+** as delivered. F1–F2, both fixed. Nothing open.

---

## Phase 4 — Bean pages that answer first

Medium effort. Replaces four charts with one conclusion and the evidence for it.

### GS4.1 — Work out what each bean responds to

- **Parallel:** nothing. **Depends on:** GS1.2.
- **Reachability:** via GS4.2.
- **Builds:** For each bean, the app can say in one sentence what has tasted better so far, or that it is too early to tell.

**What exists.** `insights.ts` exports `beanInsights`, which returns trends with rolling averages and `ratioVsScore`. `parseGrindSize` is in `grind.ts`, `roastAgeDays` in `format.ts`, `brewRatio` in `coaching.ts`.

**Inputs.**

- One bean's shots. A shot without a score, or without the value being compared: left out of that comparison only.

**What to build.**

- [x] Add to `insights.ts`:

```ts
export type Dimension = "ratio" | "time" | "grind" | "roastAge";
export interface DimensionPoint { shot: Shot; x: number; score: number }
export function dimensionPoints(shots: Shot[], dimension: Dimension): DimensionPoint[];

export interface Side { average: number; count: number }
export type Conclusion =
  | { kind: "too-few"; needed: number }
  | { kind: "no-pattern"; scoredCount: number }
  | { kind: "pattern"; dimension: Dimension; better: "high" | "low";
      split: number; high: Side; low: Side };
export function beanConclusion(shots: Shot[]): Conclusion;
```

- [x] Rule: with fewer than 6 scored shots, `too-few`. Otherwise a dimension uses only the shots that have both a score and its value; split it at its median (average of the two middle values when even; at or above the median is high; that median is `split`) and skip it if either side has fewer than 3 shots. Roast age is `roastAgeDays(shot.roast_date, shot.date)`, as `ShotCard` computes it, so a shot missing either date is left out. Report the dimension with the widest gap in average score if that gap is at least 0.75; on a tie, use the order above. These thresholds are judgement calls, not measured.
- [x] `conclusionText(conclusion): { title: string; detail: string }`. Every pattern title ends "so far", and the detail gives both averages and counts. Grind says "higher grind numbers", because the direction depends on the grinder.

**Tests.** `insights.test.ts`: every kind; a lopsided split; missing values; and nine shots with ratios `2.22 2.33 2.33 2 2.46 2.67 2.44 2.5 2.5` and scores `5 7 6 3 6 8 6 7 6`, which must give ratio, high better, 6.6 over 5 against 5.25 over 4.

**Acceptance:** The focused test file passes.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Insights suite passed including the nine-shot ratio example, 6.6 across five vs 5.25 across four, missing data, ties and lopsided samples.

Review fix F1 (2026-12-24): the conclusion could print a ratio with three decimals (1:2.444); it uses the same two-decimal format as everywhere else.

### GS4.2 — Build the bean page and retire the global target

- **Parallel:** nothing. **Depends on:** GS2.2, GS3.2, GS4.1; GS-D1, GS-D3.
- **Reachability:** ui — `/beans`, the Beans tab. `/insights` links still work.
- **Builds:** Each bean has a page that leads with what works, shows the recipe to beat, and lets you use it in one tap.

**What exists.** `/insights` renders `InsightsView`, `RecipeComparison`, `TrendChart`, `RatioScoreScatter` and `chart-theme.tsx`. `TargetRatioPopover`, `useTargetRatio`, `DEFAULT_TARGET_RATIO` and `ratioFlag` serve the global target. `formatRatio` prints `2.00:1`. From GS2.2: `web/src/components/beans/BeanPicker.tsx`. From GS3.1: `usePendingDeletes(): ReadonlySet<number>` in `web/src/lib/pendingDeletes.ts`. From GS1.2: `bestShot(shots: Shot[]): BestShot | null` (one bean's shots) and `BestShot` (`{ shot: Shot; scoredCount: number }`). From GS4.1, in `web/src/lib/insights.ts`, repeated verbatim:

```ts
export type Dimension = "ratio" | "time" | "grind" | "roastAge";
export interface DimensionPoint { shot: Shot; x: number; score: number }
export function dimensionPoints(shots: Shot[], dimension: Dimension): DimensionPoint[];

export interface Side { average: number; count: number }
export type Conclusion =
  | { kind: "too-few"; needed: number }
  | { kind: "no-pattern"; scoredCount: number }
  | { kind: "pattern"; dimension: Dimension; better: "high" | "low";
      split: number; high: Side; low: Side };
export function beanConclusion(shots: Shot[]): Conclusion;
export function conclusionText(conclusion: Conclusion): { title: string; detail: string };
```

**Inputs.**

- `?bean=` — unknown or missing: the most recently used bean.
- A bean with one shot, no scores or no dates: the page still shows its recipe and says what is needed for more.

**What to build.**

- [x] Move the route to `/beans`, rename the tab, and redirect `/insights` keeping its query (`docs/app/api-reference/config/next-config-js/redirects.md`).
- [x] In order: colour header with `BeanPicker`; the conclusion; "Recipe to beat" with "Use this recipe" (`/?from=<id>`); one scatter of score against ratio, time, grind or roast age, opening on the pattern's dimension (ratio when there is no pattern); then score bars, one per shot, with the best in ink.
- [x] Tapping a point or bar selects that shot in both charts and shows its details below them with a link, instead of a floating box. Arrow keys do the same. Labels never overlap, and score ticks are 1, 4, 7 and 10.
- [x] From 1024px, use two columns: conclusion and recipe beside the charts.
- [x] From this page, the Log tab opens `/?bean=<name>`. Hide pending deletes.
- [x] `formatRatio` prints `1:2.67`, `1:2.5` and `1:2` everywhere. Delete the global target (`useTargetRatio.ts`, `TargetRatioPopover.tsx`, `DEFAULT_TARGET_RATIO`), `ratioFlag`, `beanInsights` and its old tests, the old insights components and `chart-theme.tsx`, and any colour token left unused (`--chart-*` included).
- [x] Update `AGENTS.md`, `web/AGENTS.md` and `web/README.md` for the new routes, flow and files. Keep the bean-specific rule.

**Tests.** `logic.test.ts` for `formatRatio`. Manual: each `Conclusion` kind, an old `/insights?bean=` link, keyboard selection, both themes.

**Acceptance:** Screenshots of a bean with a pattern and one with a single shot, on phone and desktop. `rg "useTargetRatio|ratioFlag|TargetRatioPopover" web/src` finds nothing. `npm test` and `npm run build` pass from `web/`.

**As built:** GPT-6 Codex, 2026-12-24. Lint and TypeScript passed. Full suite and production build passed using mock settings. Verified the old query redirect, all conclusion kinds, all four axes, linked keyboard and pointer selection, missing dates and scores, recipe reuse and Log navigation. Captured phone and desktop in both themes. Retired target symbols absent.

Review fix F2 (2026-12-24): removed `beanFromQuery`, `ALL_BEANS` and a second copy of the ratio formatter, left over from the old pages.
Review finding F3 (2026-12-24), open: the `recharts` dependency and the `alert-dialog` and `collapsible` UI files are unused; removing them needs the operator's yes.

### Phase 4 review

- [x] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 4 where one is available.

  2026-12-24, Claude Opus 5.6: **B+** as delivered. F1–F2 fixed. F3 (Minor) open: unused `recharts` dependency and two UI files await the operator's yes.

---

## Appendix: Non-goals

- **No schema change or migration,** and no clean-up of existing rows, including old scores of 6.
- **No login.** The app stays URL-private, as `AGENTS.md` describes.
- **No comparison between beans.** The picker lists beans; it does not rank them.
- **No offline saving,** scale or machine connection, photos, sharing or export.
- **No stored aim.** What you aimed for lives only in the unfinished shot.
- **No changes to `coffee_app.py`.**
- **No push or deployment.** Both remain operator decisions.
