---
name: roadmap
description: Author, structure, update, or audit roadmap and planning documents following the repository's execution-ready standard. Use whenever creating new roadmaps, breaking down complex initiatives into phased plans, sizing tasks so one agent can take each, or auditing roadmap task formats -- and on "write a roadmap", "plan this out", "break this into phases", "break this into milestones", "audit this roadmap".
---

<!-- GENERATED FILE: do not edit here. Edit /Users/zlee/.claude/shared/skills/roadmap/SKILL.md
     and run: bash ~/.claude/shared/sync-roadmap-skill.sh -->

# Roadmap Authoring Standard

An execution-ready plan: an agent builds it without guessing scope, order, verification or when to stop. Roadmaps live in `Roadmap/` unless `AGENTS.md` names another folder.

**Milestones and phases are different levels.** An overview splits a project into **milestones**, and each milestone gets its own roadmap. A roadmap splits its work into **phases**, which hold the tasks. Never call an overview's chunks phases, or put "phase" in a filename. Older roadmaps named `<codename>-phase<N>.md` keep their names.

**Filenames.** A milestone's roadmap is `<codename>-milestone<N>.md`, codename first (`passport-milestone4.md`, not `milestone-4-passport.md`). An overview, or a plan that isn't part of one, is `<codename>.md`.

**Every roadmap gets its own codename.** Pick one short, memorable word that hints at what the plan does. Don't use the project's name, and don't reuse a codename from another roadmap in the repo, archived ones included. An overview and each of its milestone roadmaps all have different codenames; the overview lists them. Choose the name yourself and tell the operator, who can change it.

The template at the end is the format; don't copy an older roadmap's shape.

Project specifics (stack, commands, test runner, deploy target) come from `AGENTS.md`; cite them, don't restate them. Roadmap rules `AGENTS.md` adds for its project extend this standard and win where they conflict.

## Who reads a roadmap

- **A cold, cheaper executor.** Each task goes to a fresh agent, often a smaller model from a different family than its siblings' builders, that has read nothing else in the plan. Do the thinking up front: exact paths and symbols, signatures, data shapes, edge cases, check commands.
- **The people who use what gets built.** Every capability needs a way to reach it (the `Reachability:` line). A feature nobody can find, or a script nobody knows to run, has not landed.

---

## Writing one

Work in this order. Early steps are cheap to redo; a finished document is not.

1. **Recon once.** One bounded pass over the code and docs the plan touches. Findings go in the baseline or a task's **What exists**, so no executor repeats them.
2. **Decisions before tasks.** List every operator decision the plan depends on and settle them before writing any task, one at a time with the `inquisition` skill, blocking ones first. Record each as `<PREFIX>-Dn`.
3. **Skeleton.** Phases, task IDs, each task's `Builds:` sentence and relationship lines, the seams (what one task writes that another reads), and any landing review with its reason. No task bodies yet. Run the audit on the skeleton, where a fix is one moved line.
4. **Bodies.** With the seams written down, bodies are independent. A plan of more than about ten tasks may be filled phase by phase by parallel subagents, each given the skeleton, the recon and this file.
5. **Audit again, then stop.** Writing a roadmap is not a go-ahead to build it.

### Audit checklist

For the skeleton check, the final check, and "audit this roadmap".

- The codename follows the naming rule at the top: its own word, not the project's name, not used by another roadmap in the repo. No new filename contains "phase".
- The synopsis is plain language, two or three sentences, and matches the current scope.
- Every task has `Parallel:`, `Depends on:`, `Builds:` and `Acceptance:`; anything a person must find or invoke has `Reachability:`.
- No task depends on a higher-numbered sibling; `Parallel:` names same-phase siblings only.
- Two tasks in one phase that touch the same module are merged, or the later one states the seam. "Shared module; build in ID order" alone is a sizing defect.
- Calendar-bound tasks sit as early as their dependencies allow, with a stated duration (rule 9) and an emitter trace (rule 10).
- Tasks that read outside or user-entered input have **Inputs**; tasks that meet the `[boundary]` definition (see Tasks) carry the tag.
- Every phase that lands code ends with a review block; a landing review appears only with its written reason.
- The size budgets hold and the Markdown is flat (see Task body).

---

## Document shape

In this order; omit what doesn't apply.

1. **Title, synopsis and metadata.** Under the title, two or three plain sentences on what the plan builds or finds out, and why, for someone who has never seen the repo. No codenames, IDs, paths or jargon. Rewrite it when scope changes. Then the metadata block: date, status, goal, runtime boundary, safety boundary.
2. **How to read this plan:** phase-order rationale, where the numbers come from, and anything this plan does differently from this standard. Beyond the template's executor lines, don't restate the standard.
3. **Decisions the plan assumes:** `<PREFIX>-Dn`, each with evidence and operator sign-off.
4. **Baseline and targets:** what happens today and why; then metric, baseline, target, how measured. Omit targets when nothing is measurable.
5. **Ordered phases**, each with an effort-and-payoff line and numbered tasks.
6. **Observation phase** for watches or evidence collection that span sessions.
7. **Appendices:** non-goals, scope bounds, files and systems in scope.

### Size budgets

Every executor, reviewer and update reads the roadmap. Keep it short enough to read.

- **Evidence once.** Measurements live in the baseline; tasks cite them, never repeat them.
- **A task spec is about 600 words.** Past roughly 1,000, split it along a seam, or its **What exists** is re-deriving the baseline.
- **As built is about five lines per task,** plus one per review or review fix: builder model and date, any change to the planned interface, the checks run, and acceptance evidence where `Acceptance:` asks for it. No test counts or narrative; the commit and the tests hold those.

---

## Tasks

Each task has a stable phase-scoped ID and an action-oriented heading. Tag it `[boundary]` if it writes persisted or shared state, changes a database schema, computes or checks an identity key, touches accounts, auth or payments, or calls an outside service that changes something. Reads alone don't earn the tag; **Inputs** covers them.

```markdown
### L1.3 — Show the project's saved versions on a timeline
### L1.4 [boundary] — Save a checkpoint before each AI change
```

### Sizing: one task, one agent

A task is what the operator dispatches: one agent takes it from first read to commit, with no handoff. Size by coupling, not by feature list.

- **Coupled work is one task.** Work that edits the same module, or where one part defines an interface (signature, schema, record field, API response) another consumes, is one task with a checkbox each. Split, the second agent builds against a guess, and the mismatch surfaces only at review, after more work sits on it.
- **Upper bound: one session.** One subsystem, about 3–8 checkboxes, a handful of source files plus tests. Bigger, split along a seam, never through an interface.
- **A split states the seam.** The earlier task's **What to build** writes the interface out in full (signature, fields, error cases). The later task's **What exists** repeats it verbatim and `Depends on:` the earlier one.
- **Lower bound: worth a fresh agent.** One small checkbox that shares a file with a sibling merges into it.
- **The body is the agent's recon.** **What exists** cites every file and symbol the agent needs, so it reads those and nothing else (the template's How to read this plan says exactly what an executor reads).

### Relationship lines

```markdown
- **Parallel:** L1.1, L1.2. **Depends on:** L0.3; operator decision L-D1.
- **Reachability:** ui — "History" tab in the main nav.
```

- **`Parallel:`** same-phase siblings that are logically independent, or `nothing`. Tasks that share a module are not parallel.
- **`Depends on:`** the decisions, tasks or evidence, from any phase, that must be complete first, or `nothing`. A conditional task states its gate here and in its first sentence.
- **`Reachability:`** where a person finds or invokes the deliverable. Exactly one home, stated concretely:
  - `ui`: the route, nav entry or button.
  - `api`: the route, and the existing client that calls it.
  - `script`: a `package.json` script (or the stack's equivalent) with a line in the README's commands section.
  - `scheduled`: a cron, scheduled function or CI job; name its config file and cadence.
  - `skill`: a trigger phrase in an `.agents/skills/*` description, in the operator's words.
  - `standing`: an `AGENTS.md` bullet, or a warning printed by a command the agent already runs.

  **No home, not landed:** the task stays unticked until the home exists. If a later same-phase task builds the home, write `Reachability: via <later ID>`; the task may then tick, and the later task carries the home. Omit the line only for a pure internal change.
- **Number tasks in dependency order** within a phase. If you swap IDs to get there, note it in How to read this plan.

### Task body

In this order:

- **Builds.** One plain sentence naming what exists when the task is done, as its user would say it: "After the AI makes a change, you can put the project back the way it was with one click." No paths, symbols or jargon. A watch task names the evidence it produces.
- **What exists.** The starting code or behaviour, with file paths and symbol names.
- **Inputs.** Required on a task that reads outside, user-entered or stored data to produce something a person relies on. One line per input: its source, and what the output does when it is missing, stale, malformed or conflicting. Default to fail closed: refuse it or label it clearly, never silently default it. One test per distinct failure result.
- **What to build** or **What to do.** Small checkboxes, each independently verifiable.
- **Tests.** Name the case or manual check, the risk it covers and the focused command. Extend the nearest suitable test. Cover edge cases in unit tests where they exercise the real behavior. Use end-to-end tests for representative workflows and risks that require integration. Select cases by name or location in shared files. Run once by default. For repetitions, state the risk, count and exact scenarios, and check how many cases the selector matches before repeating. Specify shared regressions once at the narrowest common scope. Prose and reversible cosmetic edits earn no test.
- **Acceptance.** The artifact, command output, screenshot or observation that proves the task done.
- **As built.** Written at landing, within budget. It must record any interface change a later task consumes, and the builder's model, so the operator can pick a reviewer from another family.

**Keep the Markdown flat** so it renders cleanly in Orca and GFM viewers: blank `>` lines between metadata fields; **What exists**, **Inputs**, **What to build**, **Tests** and **Acceptance** as bold paragraphs, not bullets, so checkboxes sit at column 0; code fences and tables at column 0 with a blank line above and below; sub-bullets instead of indented continuation paragraphs.

---

## Building a task

- **Check the task against the code first.** Read every file and symbol **What exists** cites. If one the task builds on is missing, renamed or behaves differently than described, stop and report the mismatch before writing code. Don't quietly adapt the plan; the operator decides whether to update it.
- **Verify in stages.** During development select the affected cases by name or location, falling back to the smallest runnable file. After a failure, rerun that case first, then directly affected regressions. Batch related edits. Rebuild only when build inputs changed or the artifact is missing or uncertain. Keep automated UI checks in the background.
- **Before committing,** cover each required task check once on the final inputs, including boundary probes and acceptance observations. Credit passing checks that still apply. For tasks built together, the lead runs applicable project-wide lint, type checks and shared regressions once on the integrated result before phase completion or handoff. For standalone work, run them before committing. Honor explicit earlier gates. Preserve distinct platforms and configurations. Run the full suite only on request or when an explicit gate requires it.
- **Two failed checks, then stop.** If the focused test or acceptance check still fails after two fix attempts, stop: leave the box unticked, don't commit, and report what failed, what you tried and the likely cause. Never widen scope or weaken the test to get a pass.
- **Checkboxes are the source of truth.** Tick `- [x]` in the same diff as the verified work, never before its evidence exists. A code edit without its test or observation is not evidence.
- **Commit after each task,** once verified and ticked. Check `git status --short` first and leave out what doesn't belong. Commit on the current branch; on the default branch only with the operator's go-ahead. One task per commit keeps the boxes and the history in step.
- **Then stop, or move to the next task if you were given several.** Don't run `phase-review` or any other reviewer on your own work, and don't fix findings nobody raised. The `[boundary]` self-probe (rule 5) is part of building and still runs. If a review is the next open item, say so in one line and name the models that built the work.

---

## Reviews

Per-task tests can't see the seams between tasks. The `phase-review` skill runs every review (passes, severity, fixes, grade, second-pass rule); the roadmap only places them. The operator dispatches each one.

- **Phase review: once per phase that lands code.** End the phase with the review block in the template. The next phase opens only after its box is ticked. A phase of decisions, watches or prose has none.
- **Landing review: only when the phase review would be too late.** That means a same-phase sibling will write persisted state or records on top of the task's interface, so a defect found at phase review would mean migrating or deleting what the sibling wrote. Put it on the dependent's line with the reason: `Depends on: L1.4 after landing review (<why the phase review is too late>)`. No reason, no landing review; a `[boundary]` tag alone is not one.
- **A review record is one line**, under the phase's review box or in the task's **As built**.

---

## Planning and safety rules

Other documents cite these by number. Do not renumber them.

1. **Ordering logic.** Order phases by a stated rationale: user payoff per line of code, risk reduction, prerequisite evidence.
2. **Boundary separation.** Operator decisions, implementation, deployment, operational acceptance and multi-session watches are separate; one does not imply the next. Scope it to real blast radius: deploying to production, migrating or deleting stored data, sending to users or outside services, payments, merges, pushes, PRs, history rewrites, overwriting a value that already differs on disk. Don't spend a turn separating an approval from the write it authorizes.
3. **Safety boundaries.** Preserve data integrity, validation, fail-closed behaviour, auth and permission checks, and environment separation (dev, staging, production). A speed or convenience target never justifies weakening a check or risking stored records. Respect any boundaries `AGENTS.md` sets.
4. **Data honesty.** Label numbers as measured, estimated or hypothesized. Name the source and how future work will verify it.
5. **Edge cases and the boundary checklist.** Failure behaviour and stop conditions for missing, stale, malformed, partial or conflicting inputs are written in **Inputs**. A `[boundary]` task's builder also self-probes before committing: paths and environments resolved at the boundary; schema changes are migrations, not hand edits; writes idempotent where a retry or double-tap can repeat them; identity keys exclude wall-clock metadata; write-once targets pre-flighted before the first write; point-in-time reads filter by that point; dedup identity is order-insensitive; failure messages say exactly what was and wasn't saved.
6. **Non-goals.** Keep them visible so parallel work does not expand a task's authority.
7. **Test discipline.** Follow the staged verification rules above and the focused commands in `AGENTS.md`. Keep routine testing instructions out of individual tasks.
8. **Executor clarity.** Fully specify interfaces, signatures, error branches and acceptance checks.
9. **Longest lead first.** Tasks bounded by calendar time or outside evidence (multi-session watches, real usage, a third party) go as early as their dependencies allow, with code work beside them rather than ahead. State the expected duration so the critical path is visible.
10. **Evidence must be producible.** Before planning to collect data the system must emit (records, events, samples), trace the code that emits it, confirm it can fire today, and record the trace in **What exists**. An observation task whose input can't be generated is blocked, not slow, and the roadmap says so.
11. **Usable on the day it lands.** Every capability has a `Reachability:` home and, for anything an agent runs, the exact command and the operator's trigger sentence.

---

## Template

```markdown
# <codename>: <Action-oriented plan title>

<Synopsis: two or three plain-language sentences on what this plan builds or finds out, and why.>

> **Date:** YYYY-MM-DD.
>
> **Status:** Proposed | In progress | Completed.
>
> **Goal:** <One or two sentences stating the measurable objective.>
>
> **Runtime boundary:** <Local only, preview deploy, staging, or production.>
>
> **Safety boundary:** <What must not break: stored data, validation, environments, operator authorization.>

---

## How to read this plan

- **Each task is one agent's assignment**, start to commit. List the headings with `rg -n "^### " Roadmap/<file>.md` and read your task to the next heading, this section, the decisions your task cites, the Non-goals appendix, and the **As built** of your `Depends on:` tasks. Nothing else.
- **Before building,** check **What exists** against the code. If it no longer matches, or your check still fails after two fix attempts, stop and report.
- **Landing a task:** iterate on affected cases, verify task checks once at landing, tick its box in the same diff, write **As built**, and commit before the next task. Rules: `.agents/skills/roadmap/SKILL.md`.
- **No self-review.** After the commit, stop. The operator chooses who reviews, and when.
- **Phases are ordered by** <payoff, risk, prerequisite chain>.
- **Where numbers come from:** <data files, timings, measurements>.
- **Differs from the standard:** <anything, or omit this line>.

---

## 0. Decisions this plan assumes

### <PREFIX>-D1 — <Decision title>

- **Proposed:** ...
- **Evidence:** ...
- **Decision and rationale:** ...

---

## 1. Baseline evidence and targets

<Summary table or timeline of current behaviour.>

| Metric | Baseline | Target | Measurement method |
| :-- | :-- | :-- | :-- |
| ... | ... | ... | ... |

---

## Phase 1 — <Phase name>

<One line: effort and payoff.>

### <PREFIX>1.1 [boundary] — <Action-oriented task name>

- **Parallel:** <same-phase IDs, or nothing>. **Depends on:** <IDs or decisions from any phase, or nothing>.
- **Reachability:** <ui | api | script | scheduled | skill | standing> — <the route, script, schedule, trigger sentence, or rule>.
- **Builds:** <One plain sentence: the thing that exists when this task is done.>

**What exists.** <Current state, with file paths and symbols.>

**Inputs.**

- <input> — <source>. Missing: <result>. Stale: <result>. Malformed: <result>.

**What to build.**

- [ ] <Small independently verifiable change.>
- [ ] <Failure handling for each Inputs line.>

**Tests.** <Case, risk and focused command. Name extra landing checks only where needed.>

**Acceptance:** <One concrete, observable completion condition.>

### Phase 1 review

- [ ] `phase-review` by a reviewer the operator chooses, from a model family that built none of Phase 1 where one is available.

---

## Appendix: Non-goals

- <Explicit out-of-scope items.>
```

Drop `[boundary]`, `Reachability:` and **Inputs** from a task they don't apply to.
