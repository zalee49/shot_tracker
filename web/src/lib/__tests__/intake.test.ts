import { describe, expect, it } from "vitest";
import { RECIPE_LIMITS } from "../constants";
import { checkShot, nextDraft, startDraft, withBean, type ShotDraft } from "../intake";
import type { Shot } from "../shots";

const storedShot: Shot = {
  id: 7,
  date: "2026-07-07",
  bean_name: "Kenya AA",
  roaster: "Test Roaster",
  origin: "Kenya",
  roast_level: "Medium",
  process_method: "Natural",
  roast_date: "2026-07-01",
  dose: 18.2,
  yield: 40,
  brew_time: 31,
  grind_size: "11",
  grind_direction: "Same",
  temperature: 92.5,
  rating: 8,
  tasting_notes: "Berry",
};

const validDraft: ShotDraft = {
  bean_name: "  Kenya   AA ",
  roaster: "Test Roaster",
  origin: "Kenya",
  roast_level: "Light",
  process_method: "Washed",
  roast_date: "2026-07-01",
  dose: "18.5",
  yield: "36",
  brew_time: "28",
  temperature: "93",
  grind_size: "2.5  turns",
  adjustments: ["Finer", "More Yield"],
  rating: 6,
  tasting_notes: "Sweet\nlong finish",
};

const DATE = "2026-07-07";
const INVALID_FIELDS = "Some fields are invalid. Check the form and try again.";

function errorFor(overrides: Record<string, unknown>, date: unknown = DATE): string | null {
  const checked = checkShot({ ...validDraft, ...overrides }, date);
  return checked.ok ? null : checked.error;
}

describe("startDraft", () => {
  it("prefills the recipe from the last shot and the bean from the saved bean", () => {
    expect(startDraft(storedShot, storedShot)).toEqual({
      bean_name: "Kenya AA",
      roaster: "Test Roaster",
      origin: "Kenya",
      roast_level: "Medium",
      process_method: "Natural",
      roast_date: "2026-07-01",
      dose: "18.2",
      yield: "40",
      brew_time: "31",
      temperature: "92.5",
      grind_size: "11",
      adjustments: [],
      rating: 6,
      tasting_notes: "",
    });
  });

  it("uses defaults and a blank roast date with no last shot and a new bean", () => {
    expect(startDraft(null, null)).toMatchObject({
      bean_name: "",
      roaster: "",
      origin: "",
      roast_level: "Light",
      process_method: "Washed",
      roast_date: "",
      dose: "18",
      yield: "36",
      brew_time: "28",
      temperature: "93",
      grind_size: "",
    });
  });

  it("shows the default for a missing or out-of-range number", () => {
    const lastShot = { ...storedShot, dose: 0, yield: 100.1, brew_time: null, temperature: 79 };
    expect(startDraft(lastShot, null)).toMatchObject({
      dose: "18",
      yield: "36",
      brew_time: "28",
      temperature: "93",
    });
  });

  it("snaps numbers to the field's step", () => {
    const lastShot = { ...storedShot, dose: 18.26, yield: 36.04, brew_time: 28.4, temperature: 92.7 };
    expect(startDraft(lastShot, null)).toMatchObject({
      dose: "18.3",
      yield: "36",
      brew_time: "28",
      temperature: "92.5",
    });
  });

  it("leaves unknown saved bean details blank", () => {
    const bean = { ...storedShot, roast_level: "Blonde", process_method: "", roast_date: null };
    expect(startDraft(storedShot, bean)).toMatchObject({
      bean_name: "Kenya AA",
      roast_level: "",
      process_method: "",
      roast_date: "",
    });
  });
});

describe("withBean and nextDraft", () => {
  it("replaces only the six bean fields", () => {
    expect(withBean(validDraft, storedShot)).toEqual({
      ...validDraft,
      bean_name: "Kenya AA",
      roaster: "Test Roaster",
      origin: "Kenya",
      roast_level: "Medium",
      process_method: "Natural",
      roast_date: "2026-07-01",
    });
  });

  it("clears only the adjustments, score and notes for the next shot", () => {
    expect(nextDraft({ ...validDraft, rating: 9 })).toEqual({
      ...validDraft,
      adjustments: [],
      rating: 6,
      tasting_notes: "",
    });
  });
});

describe("checkShot", () => {
  it("builds the full stored row", () => {
    expect(checkShot(validDraft, DATE)).toEqual({
      ok: true,
      row: {
        date: "2026-07-07",
        bean_name: "Kenya AA",
        roaster: "Test Roaster",
        origin: "Kenya",
        roast_level: "Light",
        process_method: "Washed",
        roast_date: "2026-07-01",
        dose: 18.5,
        yield: 36,
        brew_time: 28,
        grind_size: "2.5  turns",
        grind_direction: "Finer, More Yield",
        temperature: 93,
        rating: 6,
        tasting_notes: "Sweet\nlong finish",
      },
    });
  });

  it("saves a blank roast date as unknown", () => {
    expect(checkShot({ ...validDraft, roast_date: "" }, DATE)).toMatchObject({
      ok: true,
      row: { roast_date: null },
    });
  });

  it("names the bean field to fix", () => {
    expect(errorFor({ bean_name: "   " })).toBe("Add a bean name before logging this shot.");
    expect(errorFor({ roast_level: "" })).toBe("Choose a roast level for this bean.");
    expect(errorFor({ process_method: "Soaked" })).toBe("Choose a process method for this bean.");
    expect(errorFor({ roast_date: "2026-02-30" })).toBe("Roast date is not a valid date.");
  });

  it.each([
    ["dose", "Dose must be between 0.1 and 30 g.", ["0", "30.1"]],
    ["yield", "Yield must be between 0.1 and 100 g.", ["0", "100.1"]],
    [
      "brew_time",
      "Brew time must be a whole number of seconds from 1 to 120.",
      ["0", "121", "28.5"],
    ],
    ["temperature", "Temperature must be between 80 and 100 °C.", ["79.9", "100.1"]],
  ] as const)("limits %s", (field, message, refused) => {
    for (const value of ["", "abc", ...refused]) {
      expect(errorFor({ [field]: value }), value).toBe(message);
    }
    const { min, max } = RECIPE_LIMITS[field];
    expect(errorFor({ [field]: String(min) })).toBeNull();
    expect(errorFor({ [field]: String(max) })).toBeNull();
  });

  it("refuses values only an altered request can send", () => {
    expect(errorFor({ rating: 0 })).toBe(INVALID_FIELDS);
    expect(errorFor({ rating: 11 })).toBe(INVALID_FIELDS);
    expect(errorFor({ rating: 6.5 })).toBe(INVALID_FIELDS);
    expect(errorFor({ adjustments: ["Stronger"] })).toBe(INVALID_FIELDS);
    expect(errorFor({ dose: 18 })).toBe(INVALID_FIELDS);
    expect(errorFor({ roaster: undefined })).toBe(INVALID_FIELDS);
    expect(errorFor({}, "07/07/2026")).toBe(INVALID_FIELDS);
    expect(errorFor({}, null)).toBe(INVALID_FIELDS);
    expect(checkShot(null, DATE)).toEqual({ ok: false, error: INVALID_FIELDS });
  });

  it("reports the first problem in form order", () => {
    // Fixing each field in turn must reveal the next message.
    const broken: Record<string, unknown> = {
      rating: 0,
      temperature: "",
      brew_time: "",
      yield: "",
      dose: "",
      roast_date: "x",
      process_method: "",
      roast_level: "",
      bean_name: "",
    };
    const reported: (string | null)[] = [];
    for (const field of Object.keys(broken).reverse()) {
      reported.push(errorFor(broken));
      delete broken[field];
    }
    expect(reported).toEqual([
      "Add a bean name before logging this shot.",
      "Choose a roast level for this bean.",
      "Choose a process method for this bean.",
      "Roast date is not a valid date.",
      "Dose must be between 0.1 and 30 g.",
      "Yield must be between 0.1 and 100 g.",
      "Brew time must be a whole number of seconds from 1 to 120.",
      "Temperature must be between 80 and 100 °C.",
      INVALID_FIELDS,
    ]);
  });
});
