import { it, expect } from "vitest";
import { startDraft } from "../intake";
import { startPull, stopPull, cancelPull, parseSession, type LogSession } from "../logSession";

const fresh: LogSession = {
  version: 1,
  savedAt: 1,
  step: "setup",
  timerStartedAt: null,
  overran: false,
  beanName: null,
  shotDate: null,
  aim: "",
  draft: startDraft(null, null),
};
it("discards missing, broken, unknown and expired sessions", () => {
  for (const raw of [
    null,
    "{",
    "{}",
    JSON.stringify({ ...fresh, version: 2 }),
    JSON.stringify({ ...fresh, draft: {} }),
  ])
    expect(parseSession(raw, 10)).toBeNull();
  expect(parseSession(JSON.stringify(fresh), 43200002)).toBeNull();
});
it("keeps elapsed time across reload and detects clock jumps", () => {
  const running = startPull(fresh, 100);
  expect(running.draft.brew_time).toBe("");
  const raw = JSON.stringify(running);
  expect(stopPull(parseSession(raw, 5000)!, 28100).draft.brew_time).toBe("28");
  for (const now of [99, 120101])
    expect(parseSession(raw, now)).toMatchObject({
      step: "taste",
      overran: true,
      draft: { brew_time: "" },
    });
  expect(cancelPull(running)).toMatchObject({
    step: "setup",
    timerStartedAt: null,
    draft: { brew_time: "" },
  });
});
