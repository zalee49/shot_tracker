import { describe, expect, it } from "vitest";
import { selectHistory } from "../history";
import { buildShotLog } from "../shotLog";
import { normalizeShot } from "../shots";

const { entries } = buildShotLog([
  normalizeShot({ id: 1, bean_name: "Kenya", rating: 6 })!,
  normalizeShot({ id: 2, bean_name: "Peru", rating: 9, tasting_notes: "Cherry" })!,
  normalizeShot({
    id: 3, bean_name: "KENYA", rating: 8, grind_size: ".75",
    dose: 18, yield: 36, tasting_notes: "Cherry jam",
  })!,
  normalizeShot({ id: 4, bean_name: "Peru", rating: 8 })!,
  normalizeShot({ id: 5, bean_name: "Peru" })!,
]);

function results(options: Partial<Parameters<typeof selectHistory>[1]>) {
  return selectHistory(entries, {
    bean: null, search: "", filters: [], sort: "Last logged", targetRatio: 2, ...options,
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

  it("matches the selected target and excludes incomplete recipes", () => {
    expect(results({ filters: ["On target"] })).toEqual([3]);
    expect(results({ filters: ["On target"], targetRatio: 3 })).toEqual([]);
  });

  it("keeps ties newest first, unscored last and the log unchanged", () => {
    expect(results({ sort: "Highest score" })).toEqual([2, 4, 3, 1, 5]);
    expect(results({ sort: "Lowest score" })).toEqual([1, 4, 3, 2, 5]);
    expect(results({ sort: "Oldest logged" })).toEqual([1, 2, 3, 4, 5]);
    expect(results({})).toEqual([5, 4, 3, 2, 1]);
  });
});
