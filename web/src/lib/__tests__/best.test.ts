import { expect, it } from "vitest";
import { aimFor, bestShot } from "../best";
import { normalizeShot } from "../shots";

const shot = normalizeShot({id:1, rating:8,dose:18,yield:48,date:"2026-01-02"})!;
it("breaks ties by date and ID and rescales the recipe", () => {
  const newer = {...shot,id:2,brew_time:32};
  expect(aimFor([shot,newer,{...shot,id:3,date:"2026-01-01"}],19)).toEqual({
    yield:50.7,time:32,best:{shot:newer,scoredCount:3}
  });
  expect(aimFor([shot],18).time).toBe(28);
});
it("needs both a score and a usable ratio", () => {
  expect(bestShot([{...shot,rating:null},{...shot,dose:0},{...shot,yield:0},{...shot,dose:null},{...shot,yield:null}])).toBeNull();
  expect(aimFor([],18)).toEqual({yield:36,time:28,best:null});
});
