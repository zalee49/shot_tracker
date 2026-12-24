import { it, expect } from "vitest";
import { normalizeShot } from "../shots";
import { changesSince, resultText, unscored } from "../result";

const shot = normalizeShot({ bean_name: "A", id: 1, rating: 8, dose: 18, yield: 36 })!;
it("compares to the best score before logging", () => {
  expect(resultText(shot, [])).toBe("First A logged");
  expect(resultText(shot, [{ ...shot, rating: 7 }])).toBe("Your best A yet");
  expect(resultText(shot, [shot])).toBe("Ties your best");
  expect(resultText(shot, [{ ...shot, rating: 9 }])).toBe("One point below your best");
  expect(resultText({ ...shot, rating: null }, [shot])).toContain("later");
  expect(changesSince(shot, { ...shot, rating: null, yield: 35 })).toEqual(["Yield +1g"]);
});
it("includes today and the prior six dates only", () => {
  const shots = [null, "2026-12-01", "2026-12-02", "2026-12-08", "2026-12-09"].map((date) => ({
    ...shot,
    date,
    rating: null,
  }));
  expect(unscored(shots, "2026-12-08")).toEqual(shots.slice(2, 4));
});
