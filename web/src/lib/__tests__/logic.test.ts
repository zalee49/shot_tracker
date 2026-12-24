import { describe, expect, it } from "vitest";
import { brewRatio, ratioFlag } from "../coaching";
import { metricDeltas } from "../deltas";
import { roastAgeDays, roastAgeLabel } from "../format";
import { parseGrindSize } from "../grind";
import {
  coerceNumber,
  normalizeDate,
  normalizeShot,
  normalizeText,
  type Shot,
} from "../shots";

function shot(overrides: Partial<Shot>): Shot {
  return {
    id: null,
    date: null,
    bean_name: "",
    roaster: "",
    origin: "",
    roast_level: "",
    process_method: "",
    roast_date: null,
    dose: null,
    yield: null,
    brew_time: null,
    grind_size: "",
    grind_direction: "",
    temperature: null,
    rating: null,
    tasting_notes: "",
    ...overrides,
  };
}

describe("coaching (port of ratio_flag)", () => {
  it("computes the brew ratio", () => {
    expect(brewRatio(36, 18)).toBe(2);
    expect(brewRatio(36, 0)).toBeNull();
    expect(brewRatio(null, 18)).toBeNull();
  });

  it("flags on target within ±0.05", () => {
    expect(ratioFlag(36.9, 18, 2.0)?.message).toBe("On target");
    expect(ratioFlag(35.1, 18, 2.0)?.message).toBe("On target");
  });

  it("flags over and under with advice", () => {
    expect(ratioFlag(46, 17, 2.0)?.message).toBe(
      "Over by 0.71 — try less yield or more dose",
    );
    expect(ratioFlag(30, 18, 2.0)?.message).toBe(
      "Under by 0.33 — try more yield or less dose",
    );
  });
});

describe("normalization (port of normalize_shot)", () => {
  it("coerces numbers with bounds", () => {
    expect(coerceNumber("18.5")).toBe(18.5);
    expect(coerceNumber(true)).toBeNull();
    expect(coerceNumber(-1, { minimum: 0 })).toBeNull();
    expect(coerceNumber(11, { minimum: 1, maximum: 10 })).toBeNull();
    expect(coerceNumber(6.5, { integer: true })).toBeNull();
    expect(coerceNumber(Infinity)).toBeNull();
  });

  it("normalizes whitespace and dates", () => {
    expect(normalizeText("  Ethiopia   Yirgacheffe ")).toBe("Ethiopia Yirgacheffe");
    expect(normalizeDate("2026-07-06")).toBe("2026-07-06");
    expect(normalizeDate("2026-02-30")).toBeNull();
    expect(normalizeDate(12345)).toBeNull();
    expect(normalizeDate("")).toBeNull();
  });

  it("normalizes a full row and rejects non-objects", () => {
    const normalized = normalizeShot({
      id: 7,
      date: "2026-07-06",
      bean_name: " My  Bean ",
      rating: 11,
      dose: "18",
    });
    expect(normalized).toMatchObject({
      id: 7,
      date: "2026-07-06",
      bean_name: "My Bean",
      rating: null,
      dose: 18,
    });
    expect(normalizeShot("nope")).toBeNull();
    expect(normalizeShot(null)).toBeNull();
  });
});

describe("metric deltas (port of history_metric_grid)", () => {
  it("labels the first shot", () => {
    const deltas = metricDeltas(shot({ dose: 18 }), null);
    expect(deltas[0]).toMatchObject({ label: "Dose In", value: "18g", change: "First shot" });
  });

  it("computes signed changes and no-change", () => {
    const current = shot({ dose: 18, yield: 36, brew_time: 30, rating: 6 });
    const previous = shot({ dose: 17, yield: 46, brew_time: 30, rating: null });
    const [dose, yieldDelta, time, score] = metricDeltas(current, previous);
    expect(dose.change).toBe("+1g");
    expect(yieldDelta.change).toBe("−10g");
    expect(time.change).toBe("No change");
    expect(score.value).toBe("6/10");
    expect(score.change).toBe("No comparison");
  });
});

describe("grind parsing (port of parse_grind_size)", () => {
  it("extracts the first number from free text", () => {
    expect(parseGrindSize("11")).toBe(11);
    expect(parseGrindSize("2.5 turns")).toBe(2.5);
    expect(parseGrindSize(".75")).toBe(0.75);
    expect(parseGrindSize("-1.5")).toBe(-1.5);
    expect(parseGrindSize("coarse")).toBeNull();
    expect(parseGrindSize("")).toBeNull();
  });
});

describe("roast age", () => {
  it("counts whole days from roast to the reference date", () => {
    expect(roastAgeDays("2026-07-01", "2026-07-15")).toBe(14);
    expect(roastAgeDays("2026-02-20", "2026-03-10")).toBe(18);
    expect(roastAgeDays("2026-03-01", "2026-03-31")).toBe(30);
    expect(roastAgeLabel("2026-07-01", "2026-07-15")).toBe("14d off roast");
  });

  it("reads the same day as zero days", () => {
    expect(roastAgeDays("2026-07-07", "2026-07-07")).toBe(0);
    expect(roastAgeLabel("2026-07-07", "2026-07-07")).toBe("0d off roast");
  });

  it("returns null for a missing date", () => {
    expect(roastAgeDays(null, "2026-07-07")).toBeNull();
    expect(roastAgeDays("2026-07-01", null)).toBeNull();
    expect(roastAgeDays("", "2026-07-07")).toBeNull();
    expect(roastAgeLabel(null, "2026-07-07")).toBeNull();
  });

  it("returns null for a malformed date", () => {
    expect(roastAgeDays("2026-02-30", "2026-03-10")).toBeNull();
    expect(roastAgeDays("07/01/2026", "2026-07-07")).toBeNull();
    expect(roastAgeDays("2026-07-01", "soon")).toBeNull();
    expect(roastAgeLabel("not a date", "2026-07-07")).toBeNull();
  });

  it("returns null when the roast date is after the reference date", () => {
    expect(roastAgeDays("2026-07-08", "2026-07-07")).toBeNull();
    expect(roastAgeLabel("2026-07-08", "2026-07-07")).toBeNull();
  });
});

import { grindStep,stepGrind } from "../grind";
it("steps purely numeric grinds in their own style",()=>{
 expect(stepGrind(".7",grindStep([".73"]),1)).toBe(".71");
 expect(stepGrind(".79",.01,1)).toBe(".8");
 expect(stepGrind("11",grindStep([]),1)).toBe("12");
 expect(stepGrind("2.5 turns",1,1)).toBeNull();
 expect(stepGrind("0",1,-1)).toBe("0");
 expect(grindStep([...Array(20).fill("1"),".01"])).toBe(1);
});
