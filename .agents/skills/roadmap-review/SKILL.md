---
name: roadmap-review
description: >-
  Fast, pre-build stress test of a roadmap or phase skeleton before any tasks
  are built, fixing the plan defects it finds. Use on "review this roadmap",
  "review the phase N plan", "check the skeleton", "stress-test the roadmap",
  or before starting a high-risk or multi-seam phase. Catches bad seams, hidden
  assumptions, missing decisions and ordering defects that phase-review would
  only find after code is written.
---

<!-- GENERATED FILE: do not edit here. Edit /Users/zlee/.claude/shared/skills/roadmap-review/SKILL.md
     and run: bash ~/.claude/shared/sync-roadmap-skill.sh -->

# Roadmap review

A short stress test of a roadmap **before** building starts. Read every task as the cold, cheaper agent that will build it, **seeing only its own task, never its siblings**. Plan defects are cheap to fix in Markdown and expensive after commits, so apply the unambiguous fixes yourself.

If you wrote the roadmap, say so on the reply's first line; the operator may want another model family to review it.

## When

Best on a **skeleton**, before task bodies are written. Also on a finished phase plan that adds core architecture, security, persistence or an outside-provider boundary, or has five or more tasks with cross-agent seams. Skip small phases (four or fewer tasks, obvious seams); `phase-review` covers those after building.

## What to read

1. The roadmap, against the `roadmap` skill's standard.
2. Any source document the plan cites (a vision or decisions file `AGENTS.md` names): only the cited decisions and the commitments assigned to this phase.
3. Files or symbols in **What exists** whose claim looks doubtful. No codebase tour.

## What to check

Always:

1. **Seams and sizing.** Coupled work split across tasks; a split without an explicit handoff contract; a landing review without a real "too late at phase review" reason, or missing where reverting a sibling would mean migrating or deleting stored data.
2. **Order.** A task that depends on a higher-numbered sibling, an unmade decision, or a long-lead or outside item that should start earlier.
3. **Assumptions and contract.** Any unverified technical, OS or provider assumption that could sink a task mid-build. Taken together, do the tasks meet the phase's exit gate and the commitments assigned to it?
4. **Cuttable scope.** A task that can be cut, merged or simplified without weakening the phase's goal.

Once task bodies exist:

5. **Cold-executor gaps.** What could an agent reading one task guess wrong and clash with a sibling over? Check that seam interfaces are written verbatim on both sides, **Inputs** fail closed, tasks meeting the roadmap skill's `[boundary]` definition carry the tag, user-facing work has a concrete `Reachability:` home, and **What exists** matches the code.

6. **Verification cost.** Check for overlapping runs, broad selectors and unjustified repeats. Check the total number of scenarios times repetitions. Narrow commands, consolidate shared checks and use unit tests for cases they can fully exercise. Preserve acceptance criteria, independent review and distinct boundary checks. Flag conflicts with agreed gates for the operator.

## Rules

- **Fix what is unambiguous** in the roadmap before replying, and report it. Never change an agreed decision or make an unmade product call; flag those under **Needs operator call** for `inquisition`.
- **Don't invent scope.** No new features or abstractions unless the exit gate, a cited decision or a commitment assigned to this phase requires them. A clean plan gets `Ready to build` with `None.` under Blocking.
- **No nitpicks.** Flag only what could make an agent build the wrong thing, clash with a sibling, miss the exit gate or waste substantial verification time.
- **Concrete fixes.** Each finding names the task or section, the build failure it would cause, and the exact fix ("Merge P1.2 into P1.1"; "Write the adapter error shape verbatim in P1.1 and P1.3").

## Reply

```markdown
### Verdict: Ready to build | Fixed, ready to build | Needs operator call | Re-scope

**Blocking (fixed)** (or `None.`; list blockers you could not fix separately)
1. **[<task or section>]** <Build failure it would have caused.> **Fixed:** <Exact change applied.>

**Trim / tighten (applied)** (omit if none)
- **[<task or section>]** <Simplification or clarification applied.>

**Needs operator call** (omit if none)
- <Open decision blocking the plan; run `inquisition`.>
```
