import { describe, expect, it } from "vitest";
import { allBeanSummaries, beanInsights } from "../insights";
import { buildShotLog } from "../shotLog";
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

const values = (points: { value: number }[]) => points.map((point) => point.value);

const context = { dose: 18, yield: 36, brewTime: 30, grindSize: "11", tastingNotes: "" };

describe("beanInsights", () => {
  it("returns no averages and no points for no shots", () => {
    expect(beanInsights([])).toEqual({
      shotCount: 0,
      scoredCount: 0,
      latest: null,
      bestEarlier: null,
      averageScore: null,
      averageRatio: null,
      trends: { ratio: [], brewTime: [], score: [], grind: [] },
      ratioVsScore: [],
      hasTrends: false,
    });
  });

  it("puts a complete shot in every average and chart", () => {
    const dateMs = new Date(2026, 6, 6).getTime();
    expect(beanInsights([shot({})])).toEqual({
      shotCount: 1,
      scoredCount: 1,
      latest: shot({}),
      bestEarlier: null,
      averageScore: 6,
      averageRatio: 2,
      trends: {
        ratio: [{ dateMs, value: 2, context }],
        brewTime: [{ dateMs, value: 30, context }],
        score: [{ dateMs, value: 6, context }],
        grind: [{ dateMs, value: 11, context }],
      },
      ratioVsScore: [{ dateMs, ratio: 2, rating: 6, context }],
      hasTrends: true,
    });
  });

  it("counts and averages a shot without a date but leaves it off every chart", () => {
    const insights = beanInsights([shot({ date: null })]);
    expect(insights).toMatchObject({ shotCount: 1, averageScore: 6, averageRatio: 2 });
    expect(insights.trends).toEqual({ ratio: [], brewTime: [], score: [], grind: [] });
    expect(insights.ratioVsScore).toEqual([]);
    expect(insights.hasTrends).toBe(false);
  });

  it.each([
    ["score", { rating: null }, { averageScore: 6, averageRatio: 2 }, [2, 2, 1, 2], 1],
    ["yield", { yield: null, rating: 8 }, { averageScore: 7, averageRatio: 2 }, [1, 2, 2, 2], 1],
    ["dose", { dose: null, rating: 8 }, { averageScore: 7, averageRatio: 2 }, [1, 2, 2, 2], 1],
    ["usable dose", { dose: 0, rating: 8 }, { averageScore: 7, averageRatio: 2 }, [1, 2, 2, 2], 1],
    ["brew time", { brew_time: null }, { averageScore: 6, averageRatio: 2 }, [2, 1, 2, 2], 2],
    ["readable grind", { grind_size: "coarse" }, { averageScore: 6, averageRatio: 2 }, [2, 2, 2, 1], 2],
  ])("leaves a shot without a %s out of that average or chart only", (_, missing, averages, counts, scatter) => {
    const insights = beanInsights([shot({ id: 2, ...missing }), shot({})]);
    const { ratio, brewTime, score, grind } = insights.trends;
    expect(insights).toMatchObject({ shotCount: 2, ...averages });
    expect([ratio, brewTime, score, grind].map((points) => points.length)).toEqual(counts);
    expect(insights.ratioVsScore).toHaveLength(scatter);
  });

  it("has trends when only one metric can be charted", () => {
    const onlyGrind = shot({ dose: null, brew_time: null, rating: null });
    expect(beanInsights([onlyGrind]).hasTrends).toBe(true);
  });
});

describe("order", () => {
  // Logged last but dated first, then two shots on one day.
  const backdated = shot({ id: 10, date: "2026-07-01", brew_time: 21 });
  const morning = shot({ id: 2, date: "2026-07-06", brew_time: 22 });
  const evening = shot({ id: 9, date: "2026-07-06", brew_time: 23 });
  const latest = shot({ id: 3, date: "2026-07-07", brew_time: 24 });

  it("sorts trends oldest first by date, then by id", () => {
    const { trends } = beanInsights([backdated, evening, latest, morning]);
    expect(values(trends.brewTime)).toEqual([21, 22, 23, 24]);
  });

  it("gives the same insights for shuffled input and leaves the input alone", () => {
    const shuffled = [evening, backdated, latest, morning];
    const original = [...shuffled];
    expect(beanInsights(shuffled)).toEqual(beanInsights([backdated, evening, latest, morning]));
    expect(shuffled).toEqual(original);
  });

  it("compares the latest dated shot to the most recent earlier high score", () => {
    const insights = beanInsights([
      latest, evening, shot({ id: 11, date: null, rating: 10 }), backdated, morning,
    ]);
    expect(insights.latest).toBe(latest);
    expect(insights.bestEarlier).toBe(evening);
    expect(insights.scoredCount).toBe(5);
  });

  it("keeps an unscored latest shot and skips unscored comparisons", () => {
    const unscored = shot({ id: 4, rating: null });
    const insights = beanInsights([unscored, shot({ id: 3, rating: 5 }), morning]);
    expect(insights.latest).toBe(unscored);
    expect(insights.bestEarlier).toBe(morning);
    expect(insights.scoredCount).toBe(2);
    expect(beanInsights([latest, unscored]).bestEarlier).toBeNull();
  });

  it("lists scatter points newest first", () => {
    const scored = [
      shot({ id: 1, rating: 4 }),
      shot({ id: 2, rating: 5 }),
      shot({ id: 3, date: "2026-07-07", rating: 6 }),
    ];
    expect(beanInsights(scored).ratioVsScore.map((point) => point.rating)).toEqual([6, 5, 4]);
  });
});

describe("rolling average", () => {
  const shots = [
    shot({ id: 1, yield: 18, rating: 3 }),
    shot({ id: 2, yield: 36, rating: 5 }),
    shot({ id: 3, yield: 54, rating: 7 }),
    shot({ id: 4, yield: 72, rating: 9 }),
  ];

  it("covers up to three shots, for ratio and score only", () => {
    const { trends } = beanInsights(shots);
    expect(trends.ratio.map((point) => point.rolling)).toEqual([1, 1.5, 2, 3]);
    expect(trends.score.map((point) => point.rolling)).toEqual([3, 4, 5, 7]);
    for (const point of [...trends.brewTime, ...trends.grind]) {
      expect(point).not.toHaveProperty("rolling");
    }
  });

  it("needs three points of that metric", () => {
    const { trends } = beanInsights([...shots.slice(0, 2), shot({ id: 3, rating: null })]);
    expect(trends.ratio[0]).toHaveProperty("rolling");
    expect(trends.score).toHaveLength(2);
    expect(trends.score[0]).not.toHaveProperty("rolling");
  });
});

describe("chart point context", () => {
  it("carries each point's own recipe and notes, through the rolling average", () => {
    const shots = [
      shot({ id: 1, grind_size: "10", tasting_notes: "sour" }),
      shot({ id: 2, grind_size: "11" }),
      shot({ id: 3, grind_size: "12", tasting_notes: "sweet, juicy" }),
    ];
    const { trends, ratioVsScore } = beanInsights(shots);
    expect(trends.ratio.map((point) => point.context?.grindSize)).toEqual(["10", "11", "12"]);
    expect(trends.score[2]).toMatchObject({ rolling: 6, context: { tastingNotes: "sweet, juicy" } });
    expect(ratioVsScore.map((point) => point.context?.tastingNotes)).toEqual(["sweet, juicy", "", "sour"]);
  });

  it("passes missing recipe values through as null or blank", () => {
    const sparse = shot({ dose: null, yield: null, brew_time: null, grind_size: "", rating: 7 });
    const { trends } = beanInsights([sparse]);
    expect(trends.score).toEqual([
      {
        dateMs: new Date(2026, 6, 6).getTime(),
        value: 7,
        context: { dose: null, yield: null, brewTime: null, grindSize: "", tastingNotes: "" },
      },
    ]);
  });
});

describe("allBeanSummaries", () => {
  const summaries = (shots: Shot[]) => allBeanSummaries(buildShotLog(shots).entries);
  const names = (shots: Shot[]) => summaries(shots).map((summary) => summary.name);

  it("returns nothing for no entries", () => {
    expect(allBeanSummaries([])).toEqual([]);
  });

  it("summarizes one bean's shots", () => {
    const best = shot({ id: 2, date: "2026-07-05", rating: 8 });
    expect(
      summaries([
        shot({ id: 1, date: "2026-07-04", roaster: "Tim Wendelboe", rating: 4 }),
        best,
        shot({ id: 3, date: "2026-07-06", yield: 63, rating: null }),
      ]),
    ).toEqual([
      {
        name: "Kenya AA",
        roaster: "Tim Wendelboe",
        shotCount: 3,
        scoredCount: 2,
        averageScore: 6,
        bestScore: 8,
        bestShot: best,
        averageRatio: 2.5,
        latestDate: "2026-07-06",
      },
    ]);
  });

  it("groups names that differ only in case or spacing, under the newest spelling", () => {
    const result = summaries([
      shot({ id: 1, bean_name: "kenya  aa" }),
      shot({ id: 2, bean_name: "KENYA AA" }),
      shot({ id: 3, bean_name: "Kenya AA" }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: "Kenya AA", shotCount: 3 });
  });

  it("skips shots without a bean name", () => {
    const result = summaries([shot({ id: 1, bean_name: "" }), shot({ id: 2 })]);
    expect(result.map((summary) => summary.shotCount)).toEqual([1]);
  });

  it("picks the highest score as the best shot, the newest on a tie", () => {
    const olderTen = shot({ id: 5, date: "2026-07-01", rating: 10 });
    const newerTen = shot({ id: 1, date: "2026-07-03", rating: 10 });
    const undatedTen = shot({ id: 9, date: null, rating: 10 });
    expect(summaries([olderTen, newerTen, undatedTen, shot({ id: 2, rating: 9 })])[0].bestShot).toBe(
      newerTen,
    );
    const sameDay = [shot({ id: 3, rating: 8 }), shot({ id: 4, rating: 8 })];
    expect(summaries(sameDay)[0].bestShot).toBe(sameDay[1]);
  });

  it("gives an unscored bean no scores or best shot", () => {
    const [summary] = summaries([shot({ rating: null })]);
    expect(summary).toMatchObject({ scoredCount: 0, averageScore: null, bestScore: null, bestShot: null });
  });

  it("leaves shots without a dose or yield out of the average ratio", () => {
    const [summary] = summaries([
      shot({ id: 1, dose: null }),
      shot({ id: 2, yield: null }),
      shot({ id: 3, yield: 54 }),
    ]);
    expect(summary.averageRatio).toBe(3);
    expect(summaries([shot({ dose: null })])[0].averageRatio).toBeNull();
  });

  it("takes the newest roaster and date that were filled in", () => {
    const [summary] = summaries([
      shot({ id: 1, date: "2026-07-02", roaster: "Old" }),
      shot({ id: 2, date: "2026-07-03", roaster: "New" }),
      shot({ id: 3, date: null, roaster: "" }),
    ]);
    expect(summary).toMatchObject({ roaster: "New", latestDate: "2026-07-03" });
    expect(summaries([shot({ date: null })])[0]).toMatchObject({ roaster: "", latestDate: null });
  });

  it("ranks by best score, then average score, then shot count, with unscored beans last", () => {
    expect(
      names([
        shot({ id: 1, bean_name: "Unscored", rating: null }),
        shot({ id: 2, bean_name: "Unscored", rating: null }),
        shot({ id: 3, bean_name: "Unscored", rating: null }),
        shot({ id: 4, bean_name: "Best 9", rating: 9 }),
        shot({ id: 5, bean_name: "Best 8 avg 8", rating: 8 }),
        shot({ id: 6, bean_name: "Best 8 avg 6", rating: 8 }),
        shot({ id: 7, bean_name: "Best 8 avg 6", rating: 4 }),
        shot({ id: 8, bean_name: "Best 8 avg 8 twice", rating: 8 }),
        shot({ id: 9, bean_name: "Best 8 avg 8 twice", rating: 8 }),
        shot({ id: 10, bean_name: "Best 1", rating: 1 }),
      ]),
    ).toEqual(["Best 9", "Best 8 avg 8 twice", "Best 8 avg 8", "Best 8 avg 6", "Best 1", "Unscored"]);
  });

  it("keeps the most recently used bean first when beans tie on every rank", () => {
    expect(
      names([
        shot({ id: 1, bean_name: "Older", rating: 7 }),
        shot({ id: 2, bean_name: "Newer", rating: 7 }),
        shot({ id: 3, bean_name: "Unscored old", rating: null }),
        shot({ id: 4, bean_name: "Unscored new", rating: null }),
      ]),
    ).toEqual(["Newer", "Older", "Unscored new", "Unscored old"]);
  });
});
