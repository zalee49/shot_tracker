import { describe, expect, it } from "vitest";

import type { Shot } from "../shots";

/** A complete shot: ratio 2, 30 seconds, score 6, grind 11. */
function shot(overrides: Partial<Shot>): Shot {
  return {
    id: 1,
    date: "2026-07-06",
    bean_name: "Kenya AA",
    roaster: "",
    origin: "",
    roast_level: "",
    process_method: "",
    roast_date: null,
    dose: 18,
    yield: 36,
    brew_time: 30,
    grind_size: "11",
    grind_direction: "",
    temperature: null,
    rating: 6,
    tasting_notes: "",
    ...overrides,
  };
}

import { beanConclusion, dimensionPoints, conclusionText } from "../insights";

describe("beanConclusion", () => {
  const ratios = [2.22, 2.33, 2.33, 2, 2.46, 2.67, 2.44, 2.5, 2.5];
  const shots = ratios.map((value, i) =>
    shot({ dose: 1, yield: value, rating: [5, 7, 6, 3, 6, 8, 6, 7, 6][i] }),
  );
  it("uses the strongest balanced split and keeps ratio on a tie", () => {
    const result = beanConclusion(shots.map((s) => ({ ...s, grind_size: String(s.yield) })));
    expect(result).toEqual({
      kind: "pattern",
      dimension: "ratio",
      better: "high",
      split: 2.44,
      high: { average: 6.6, count: 5 },
      low: { average: 5.25, count: 4 },
    });
    expect(conclusionText(result).title).toMatch(/so far$/);
    if (result.kind !== "pattern") throw new Error("expected a pattern");
    expect(conclusionText({ ...result, split: 44 / 18 }).detail).toContain("above 1:2.44 you");
  });
  it("requires six scores and three shots per side", () => {
    expect(beanConclusion([...shots.slice(0, 5), shot({ rating: null })])).toEqual({
      kind: "too-few",
      needed: 1,
    });
    expect(beanConclusion(shots.map((s, i) => ({ ...s, yield: i < 2 ? 20 : 30 })))).toEqual({
      kind: "no-pattern",
      scoredCount: 9,
    });
  });
  it("excludes missing values only from the relevant dimension", () => {
    const partial = [
      shot({ roast_date: "2026-07-01", date: null }),
      shot({ brew_time: null, grind_size: "", dose: null }),
      shot({ rating: null }),
    ];
    expect(dimensionPoints(partial, "roastAge")).toHaveLength(0);
    for (const d of ["grind", "time", "ratio"] as const)
      expect(dimensionPoints(partial, d)).toHaveLength(1);
  });
  it("uses an even median and accepts a lower side advantage", () => {
    expect(
      beanConclusion([1, 2, 3, 4, 5, 6].map((n) => shot({ brew_time: n, rating: 10 - n }))),
    ).toMatchObject({ dimension: "time", better: "low", split: 3.5 });
  });
});
