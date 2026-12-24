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

import { sessionAim, setupFor } from "../logSession";
import { normalizeShot } from "../shots";
it("uses the requested recipe without copying results, and scales only untouched aims", () => {
  const best = normalizeShot({
    id: 1,
    bean_name: "A",
    dose: 18,
    yield: 45,
    brew_time: 30,
    rating: 9,
    grind_size: ".7",
  })!;
  const latest = { ...best, id: 2, rating: 7, roaster: "Current" };
  const bean = { latestShot: latest, name: "A", color: "red" };
  const session = setupFor(bean, best);
  expect(session.draft).toMatchObject({
    yield: "",
    brew_time: "",
    rating: null,
    roaster: "Current",
    grind_size: ".7",
  });
  session.draft.dose = "20";
  expect(sessionAim(session, [latest, best])).toMatchObject({ grams: "45", showBest: true });
  expect(sessionAim({ ...session, aim: "" }, [best])).toMatchObject({
    grams: "50",
    showBest: false,
  });
  const fromBest = setupFor(bean, best, best);
  expect(sessionAim(fromBest, [latest, best]).grams).toBe("45");
  fromBest.draft.dose = "20";
  expect(sessionAim(fromBest, [latest, best]).grams).toBe("50");
  expect(setupFor(null).draft).toMatchObject({
    dose: "18",
    temperature: "93",
    grind_size: "",
    roast_level: "",
    process_method: "",
  });
});
