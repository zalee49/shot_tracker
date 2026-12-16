---
name: inquisition
description: >-
  The standard format for any decision the agent puts to the operator. Use
  whenever you are about to ask the operator to choose between approaches,
  settle a design or scope question, or approve one path over another while
  building in this repo -- and on "ask me properly", "give me the options",
  "what are my choices", "inquiry format". A short context, the question, the
  options with the case for each, and the agent's recommendation.
---

<!-- GENERATED FILE: do not edit here. Edit /Users/zlee/.claude/shared/skills/inquisition/SKILL.md
     and run: bash ~/.claude/shared/sync-roadmap-skill.sh -->

# Inquisition

Every decision put to the operator uses one shape, so they can read it in seconds and answer with a letter.

## When it applies

Whenever you stop to ask the operator to choose: an approach, a scope cut, a design trade-off, which reading of a request they meant. First check the question is really theirs. If the code, the roadmap, `AGENTS.md` or a sensible default answers it, act and say what you picked.

It does not cover a yes/no on an action the rules already gate (pushing, merging, deploying, deleting data, sending to an outside service). Those stay one-line confirmations.

## Format

```markdown
### Decision: <a few words naming it>

**Context.** <One to three plain sentences: what you are building and what needs a call. No paths, IDs or jargon unless the decision turns on them.>

**Question.** <One sentence, ending in a question mark.>

**Options**

- **A. <short name>.** <The best honest case for it: the situation it fits and what it buys. One to three sentences.>
- **B. <short name>.** <Same.>
- **C. <short name>.** <Same.>

**Recommendation: <letter>.** <One or two sentences naming what tips it over the others.>
```

If the runner has a structured question picker (Claude Code's `AskUserQuestion`), put the same content in it: context, question and any queued count in the question text; one option per letter in letter order, with the letter in its label and its case as the description; "(Recommended)" on the recommended option's label.

## Rules

1. **One question per message.** Ask the one that blocks the others, or the most consequential. End with how many are queued (`2 more decisions after this one.`) and wait. After the answer, drop or rewrite any queued question it settled or changed.
2. **Two to four options**, mutually exclusive, so one letter is a complete answer. If deferring or doing nothing is a real choice, list it.
3. **Argue for every option.** No strawmen set up to lose to the recommendation.
4. **Always recommend.** If you can't decide, name the fact that would decide it and recommend the option cheapest to undo.
5. **Fits on a phone screen.** Detail they might want goes in a linked file.
6. **Nothing after the block** but the queued-count line and, if useful, one line on what you'll do once they answer. Then stop.
7. **Their answer is final.** Don't re-ask it unless something new changes it, and say what changed.
