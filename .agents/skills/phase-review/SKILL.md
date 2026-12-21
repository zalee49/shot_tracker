---
name: phase-review
description: >-
  Review a finished roadmap phase end to end -- content, wiring and bugs --
  knowing its tasks were likely built by several different agents and models,
  fix what the review finds, and reply with a letter grade and the list of
  bugs found and fixed. Fire on "review phase 2", "review <codename> phase 3",
  "phase review", "review the phase", "grade the phase", "how did phase N come
  out", "close out phase N", "landing review of <task ID>", "review <task ID>
  before the next task starts", or when a roadmap's `### Phase N review`
  checkbox is the next open item. Reads the roadmap as the contract, fixes
  local findings as `<task ID> fix (Fn)` commits, and never touches a
  deployment, a migration already applied, or stored production data without
  the operator's yes.
---

<!-- GENERATED FILE: do not edit here. Edit /Users/zlee/.claude/shared/skills/phase-review/SKILL.md
     and run: bash ~/.claude/shared/sync-roadmap-skill.sh -->

# Phase review

The roadmap is the contract, the phase's commits are under review, and the reply is a grade and a findings table. The `roadmap` skill (`.agents/skills/roadmap/SKILL.md`, Reviews) decides where reviews go; this skill runs them. Project commands (tests, lint, type check, deploy target) come from `AGENTS.md`.

Assume **several agents, often from different model families, built the phase, each seeing only its own task**. Most defects sit where one task hands something to another: a field one writes and another reads, a unit one assumes and the other doesn't, a helper two agents each wrote their own way. Look there first.

If you built any task under review, say so on the reply's first line; the operator may want another model to run it.

## 1. Which review

- **Phase review:** a `### Phase N review` box is open, or the operator names a phase. All four passes, graded.
- **Landing review:** one task, named by the operator or by a `Depends on: … after landing review (<reason>)` line. Sweep, Content and Bugs on that task, plus the interface it publishes checked against its **What to build** text. No grade, no phase checkbox.

A phase review still runs Wiring and Bugs on a landing-reviewed task, since a landing review can't see seams. It skips only Content, for commits the landing review saw.

**Second pass:** only when this pass found a Critical or three or more Major. Recommend one by another model family in the reply; do not start it.

**Older roadmaps** may lack `[boundary]` tags and **Inputs** blocks. Treat a task as `[boundary]` when it touches persisted state, schemas, identity keys or outside services. Where a task has no **Inputs** block, list its inputs from the code yourself before the Bugs pass.

## 2. Scope

1. **Roadmap and phase.** As the operator names them, or else the first unticked `### Phase N review` after a fully ticked phase, in the roadmap folder (`Roadmap/` unless `AGENTS.md` names another). Read each task's `Builds:`, **Inputs**, **What to build**, **Tests**, `Acceptance:` and **As built**, the decisions they cite, and the Non-goals appendix. Outside the phase, read only the **As built** of tasks named on a `Depends on:` line.
2. **Commits.** `git log --oneline --grep "<PREFIX>N\."` plus any `<ID> fix (Fn)` commits. Other work may be interleaved, so **don't review an `A..B` range**; build the file list from the phase's own commits (`git show --stat <sha>`).
3. **Builders,** from each task's **As built** or the commit's `Co-Authored-By` trailer; `unknown` where neither says.
4. **Seams.** Every task pair where one depends on the other, both touch one module, or one writes something (record field, column, API response, prop, function) the other reads. Include producers from earlier phases, and read their code, not their description.

**Verification.** Independently verify changed behavior, integration points, safety boundaries and acceptance criteria. Run each required review check once, selecting the relevant cases. Skip unrelated regressions already covered during implementation unless explicitly required. Combine overlapping task coverage across passes and reviewers working on this pass. Keep separate platform, configuration, acceptance and boundary checks. A required second pass verifies independently. Reuse a build only if it matches the reviewed inputs. Keep automated UI checks in the background. Run a full suite only on request or when an explicit gate requires it. Report blocked checks as unverified.

Over roughly 2,000 changed lines, you may split the passes across up to three read-only subagents that return findings with `file:line` and a reproduction. Verify each finding yourself, and run `git status --short` afterwards: a read-only probe can still change files.

## 3. Passes

Run them in order. The sweep is minutes of `rg` and catches whole classes before close reading.

### Sweep

- **Every ticked box has its evidence:** the named test exists and passes when run. An `Acceptance:` ticked before its observation is a finding.
- **Every `Reachability:` home exists:** the route or control (`ui`), route and caller (`api`), script and README line (`script`), schedule config (`scheduled`), trigger phrase in the skill's description (`skill`), `AGENTS.md` bullet or printed warning (`standing`).
- **Every Inputs failure result has a test,** and it fails closed the way the line says.
- **Text elsewhere still matches.** `rg` the phase's changed command, route, field and setting names across `.agents/skills/`, `AGENTS.md`, `docs/` and the README. A line describing the old behaviour is a finding.
- **Plumbing:** schema changes have committed migrations; new environment variables are in `.env.example` and documented; required version bumps are made.
- **As built names a builder** for every task.

### Content

- Each `Builds:` and `Acceptance:` holds in the code, not only in the **As built** prose.
- **As built matches the code.** A wrong note misleads every later task that reads it.
- Tests pin the task's contract. A test that asserts the implementation back at itself pins nothing.
- Nothing crept in beyond the task's scope or the Non-goals.

### Wiring

- **Producer against consumer** for every seam: names, types, units, local date or UTC instant, null and missing handling, ordering, client and server shapes. Read both sides; trust neither task's description of the other.
- **New code is on a live path.** Every new function, field, route or component has a production caller, not only a test caller. A value computed and never shown or saved is dead, and the box that promised it is unevidenced.
- **Duplicates.** Two agents solving one problem twice (two formatters, two schemas for one record, two constants for one threshold). Keep one.

### Bugs

Hunt for wrong results on reachable inputs in every task, landing-reviewed or not. Critical and Major findings in multi-agent builds usually hide here:

1. **Fail-open inputs:** a missing, partial, conflicting or malformed input that still reaches output or storage as a value (roadmap Planning rule 3). Check every **Inputs** line, then look for inputs nobody listed. Browser-only validation doesn't count.
2. **Time and dates:** local date against UTC instant, events near midnight, daylight saving, another time zone.
3. **Units and double counting:** a value in the wrong unit, a total against an average, a row counted twice across a join or merge.
4. **Dishonest counts:** a denominator or "n of m" that includes rows it shouldn't or hides exclusions; empty periods silently dropped from a chart.
5. **Old records under new rules:** data saved before this phase, read under a new schema or meaning.
6. **One bad row breaks the page:** a malformed record that throws out of a loop or render and hides every other row.
7. **Retries and concurrency:** a double-tap or retried request that saves twice; two edits where one silently overwrites the other.
8. **The boundary checklist** (roadmap Planning rule 5) for every `[boundary]` task.

**No finding without a reproduction:** a focused test, a probe script in the scratchpad, or a `file:line` trace. Anything you can't reproduce is reported as *plausible* and not fixed.

## 4. Severity

Severity follows where the wrong value can travel, not how alarming the bug looks.

- **Critical:** stored data lost or corrupted; a wrong value someone would act on with no way to notice; a validation, access or safety gate weakened.
- **Major:** a wrong result on a reachable input; a capability with no working home; a seam mismatch; a box or `Acceptance:` ticked without its evidence.
- **Minor:** an unlikely edge case, misleading output or note text, dead code, a duplicate helper.
- Nits (naming, formatting) are not findings and don't affect the grade.

## 5. Fix

Number findings from the phase's highest existing F-number plus one, landing reviews included. Never renumber; cite as `<task ID> Fn`.

**Fix it yourself** when the fix stays inside the owning task's scope. Reproduce with the smallest relevant case, extending the nearest test. After a fix, rerun that case first, then directly affected regressions. Use the smallest runnable file if case selection is unavailable. Before each task commit, rerun checks invalidated by the fixes and cover required lint and type checks once on the final inputs. Add one line to the task's **As built**: `Review fix Fn (YYYY-MM-DD): <what was wrong, what it does now>`. Commit once per task as `<task ID> fix (Fn, Fm): <plain summary>`, after `git status --short`, on the current branch; on the default branch, only with the operator's go-ahead. Cheap Minor findings get fixed too; the rest are listed as open.

**Report it as *needs you*, don't fix it,** when the fix would:

- deploy or change production, or write to stored production data;
- change an operator decision, a migration already applied, or a record format already persisted;
- need a redesign across tasks rather than a local change; or
- touch secrets, credentials or access control.

A dismissed finding gets one line saying why.

**Close the review** with the last fix commit, or on its own if nothing needed fixing:

- *Phase:* tick the review box and write one line under it: date, reviewer model, grade, F-range, anything open. Leave it unticked if a *needs you* finding is Critical or Major, or a second pass is due; the second pass ticks it.
- *Landing:* one line in the task's **As built**: `Landing review (YYYY-MM-DD, <model>): F-range, <all fixed | Fn open>`.

Nothing else goes in the roadmap; the reply and the commits carry the detail.

## 6. Grade

Phase reviews only. Grade the phase **as its builders delivered it**, before any fixes, counting every F-number it carries (landing reviews and earlier passes included).

| Grade | Delivered code |
| :-- | :-- |
| **A** | No Critical or Major. At most two Minor. Content complete, every home wired. |
| **B** | No Critical. One or two Major, each fixable locally, or several Minor. |
| **C** | Three or more Major; or one Major that needs a redesign or the operator; or a ticked box with no evidence behind it. |
| **D** | One Critical, or a whole task's deliverable missing or unreachable. |
| **F** | The phase doesn't do what its `Builds:` lines say, more than one Critical, or a safety boundary broken. |

Use `+` or `−` near a band's edge, and say which row decided the grade.

## 7. Reply

Use the shared `phase-review-format` skill (`~/.agents/skills/phase-review-format/SKILL.md`). If it is unavailable: grade and rubric reason, **Built by**, a findings table (`#`, `Task`, `Severity`, `Reproduced behavior`, `Resolution`), **Content and wiring**, **Checked**, **Closure** (fixes committed, box ticked or why not, any second pass due). No findings: omit the table. Landing review: the task ID as heading, no grade.
