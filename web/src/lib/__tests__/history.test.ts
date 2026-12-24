import { describe, expect, it } from "vitest";
import { groupHistoryByDate, selectHistory, parseHistoryQuery, historySearch } from "../history";
import { buildShotLog } from "../shotLog";
import { normalizeShot } from "../shots";

const { entries } = buildShotLog([
  normalizeShot({ id: 1, bean_name: "Kenya", rating: 6 })!,
  normalizeShot({ id: 2, bean_name: "Peru", rating: 9, tasting_notes: "Cherry" })!,
  normalizeShot({
    id: 3,
    bean_name: "KENYA",
    rating: 8,
    grind_size: ".75",
    dose: 18,
    yield: 36,
    tasting_notes: "Cherry jam",
  })!,
  normalizeShot({ id: 4, bean_name: "Peru", rating: 8 })!,
  normalizeShot({ id: 5, bean_name: "Peru" })!,
]);

function results(options: Partial<Parameters<typeof selectHistory>[1]>) {
  return selectHistory(entries, {
    bean: null,
    search: "",
    filters: [],
    sort: "Newest",
    ...options,
  }).map(({ shot }) => shot.id);
}

describe("history", () => {
  it("combines normalized bean, text and score filters", () => {
    expect(results({ bean: " Kenya ", search: " CHERRY ", filters: ["8+ score"] })).toEqual([3]);
    expect(results({ search: ".75" })).toEqual([3]);
    expect(results({ filters: ["With notes"] })).toEqual([3, 2]);
    expect(results({ filters: ["8+ score"] })).toEqual([4, 3, 2]);
  });

  it("uses the original previous shot for improvement even when hidden", () => {
    expect(results({ filters: ["Improved", "8+ score"], sort: "Highest score" })).toEqual([3]);
  });

  it("round trips a query, ignoring invalid values independently", () => {
    const query = parseHistoryQuery(
      new URLSearchParams("bean=Kenya&q=Cherry&show=Improved&show=With+notes&sort=Lowest+score"),
    );
    expect(parseHistoryQuery(new URLSearchParams(historySearch(query)))).toEqual(query);
    const invalid = parseHistoryQuery(
      new URLSearchParams("bean=unknown&show=Not+scored&show=bad&sort=no"),
    );
    expect(invalid.sort).toBe("Newest");
    expect(results(invalid)).toEqual([5]);
  });
  it("keeps ties newest first, unscored last and the log unchanged", () => {
    expect(results({ sort: "Highest score" })).toEqual([2, 4, 3, 1, 5]);
    expect(results({ sort: "Lowest score" })).toEqual([1, 4, 3, 2, 5]);
    expect(results({ sort: "Oldest" })).toEqual([1, 2, 3, 4, 5]);
    expect(results({})).toEqual([5, 4, 3, 2, 1]);
  });
});

describe("groupHistoryByDate", () => {
  const dated = buildShotLog([
    normalizeShot({ id: 1, bean_name: "Kenya" })!,
    normalizeShot({ id: 2, bean_name: "Kenya", date: "2026-11-30" })!,
    normalizeShot({ id: 3, bean_name: "Kenya", date: "2026-12-07" })!,
    normalizeShot({ id: 4, bean_name: "Kenya", date: "2026-12-08" })!,
    normalizeShot({ id: 5, bean_name: "Kenya", date: "2026-12-12" })!,
    normalizeShot({ id: 6, bean_name: "Kenya", date: "2026-12-13" })!,
    normalizeShot({ id: 7, bean_name: "Kenya", date: "2026-12-14" })!,
    normalizeShot({ id: 8, bean_name: "Kenya", date: "2026-12-14" })!,
  ]).entries;

  function groups(entries: typeof dated, today: string | null) {
    return groupHistoryByDate(entries, today).map(({ label, entries: grouped }) => [
      label,
      grouped.map(({ shot }) => shot.id),
    ]);
  }

  it("labels today, yesterday, the rest of the week, older months and undated shots", () => {
    expect(groups(dated, "2026-12-14")).toEqual([
      ["Today", [8, 7]],
      ["Yesterday", [6]],
      ["This week", [5, 4]],
      ["Dec 2026", [3]],
      ["Nov 2026", [2]],
      ["Unknown date", [1]],
    ]);
  });

  it("uses only months when today is unknown", () => {
    expect(groups(dated, null)).toEqual([
      ["Dec 2026", [8, 7, 6, 5, 4, 3]],
      ["Nov 2026", [2]],
      ["Unknown date", [1]],
    ]);
  });

  it("keeps the given order, starting a new heading when the date bucket changes", () => {
    expect(groups([...dated].reverse(), "2026-12-14")).toEqual([
      ["Unknown date", [1]],
      ["Nov 2026", [2]],
      ["Dec 2026", [3]],
      ["This week", [4, 5]],
      ["Yesterday", [6]],
      ["Today", [7, 8]],
    ]);
    const backdated = [dated[0], dated[2], dated[1]];
    expect(groups(backdated, "2026-12-14")).toEqual([
      ["Today", [8]],
      ["Yesterday", [6]],
      ["Today", [7]],
    ]);
  });

  it("gives future dates their month", () => {
    const future = buildShotLog([
      normalizeShot({ id: 9, bean_name: "Kenya", date: "2027-01-02" })!,
    ]);
    expect(groups(future.entries, "2026-12-14")).toEqual([["Jan 2027", [9]]]);
  });
});
