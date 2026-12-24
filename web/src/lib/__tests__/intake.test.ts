import { describe, expect, it } from "vitest";
import { RECIPE_LIMITS } from "../constants";
import {
  checkShot,
  draftFromShot,
  nextDraft,
  startDraft,
  stepRecipeValue,
  withBean,
  type ShotDraft,
} from "../intake";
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

function fieldFor(overrides: Record<string, unknown>, date: unknown = DATE) {
  const checked = checkShot({ ...validDraft, ...overrides }, date);
  return checked.ok ? null : checked.field;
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
      rating: null,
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
  it("loads a saved bean's details and last recipe, keeping this shot's score and notes", () => {
    expect(withBean(validDraft, storedShot)).toEqual({
      ...validDraft,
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
    });
  });

  it("uses the default for a saved bean's missing or out-of-range recipe number", () => {
    const bean = { ...storedShot, dose: null, yield: 0, brew_time: 121, temperature: null };
    expect(withBean(validDraft, bean)).toMatchObject({
      dose: "18",
      yield: "36",
      brew_time: "28",
      temperature: "93",
    });
  });

  it("clears the bean but keeps the current recipe for a new bean", () => {
    expect(withBean(validDraft, null)).toEqual({
      ...validDraft,
      bean_name: "",
      roaster: "",
      origin: "",
      roast_level: "Light",
      process_method: "Washed",
      roast_date: "",
    });
  });

  it("clears only the adjustments, score and notes for the next shot", () => {
    expect(nextDraft({ ...validDraft, rating: 9 })).toEqual({
      ...validDraft,
      adjustments: [],
      rating: null,
      tasting_notes: "",
    });
  });
});

describe("draftFromShot", () => {
  it("turns a stored shot into a full draft that checks back to the same row", () => {
    const draft = draftFromShot(storedShot);
    expect(draft).toEqual({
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
      adjustments: ["Same"],
      rating: 8,
      tasting_notes: "Berry",
    });
    // toEqual ignores the undefined id, so this is the stored shot without its id.
    expect(checkShot(draft, storedShot.date)).toEqual({
      ok: true,
      row: { ...storedShot, id: undefined },
    });
  });

  it("keeps stored recipe numbers that are off the form's step grid", () => {
    const shot = { ...storedShot, dose: 18.25, yield: 36.25, temperature: 92.8 };
    const draft = draftFromShot(shot);
    expect(draft).toMatchObject({ dose: "18.25", yield: "36.25", temperature: "92.8" });
    expect(checkShot(draft, shot.date)).toEqual({
      ok: true,
      row: { ...shot, id: undefined },
    });
  });

  it("keeps only known adjustments, once each", () => {
    const shot = { ...storedShot, grind_direction: "Finer,  Stronger, More Yield, Finer" };
    expect(draftFromShot(shot).adjustments).toEqual(["Finer", "More Yield"]);
    expect(draftFromShot({ ...storedShot, grind_direction: "" }).adjustments).toEqual([]);
  });

  it("leaves a missing score and keeps a stored score within limits", () => {
    expect(draftFromShot({ ...storedShot, rating: null }).rating).toBeNull();
    expect(draftFromShot({ ...storedShot, rating: 0 }).rating).toBe(RECIPE_LIMITS.rating.min);
    expect(draftFromShot({ ...storedShot, rating: 12 }).rating).toBe(RECIPE_LIMITS.rating.max);
  });

  it("leaves unknown bean details blank", () => {
    const shot = { ...storedShot, roast_level: "Blonde", process_method: "", roast_date: null };
    expect(draftFromShot(shot)).toMatchObject({
      roast_level: "",
      process_method: "",
      roast_date: "",
    });
  });
});

describe("stepRecipeValue", () => {
  it("moves one step without float noise", () => {
    expect(stepRecipeValue("18", "dose", 1)).toBe("18.1");
    expect(stepRecipeValue("18.3", "dose", -1)).toBe("18.2");
    expect(stepRecipeValue("36.2", "yield", 1)).toBe("37.2");
    expect(stepRecipeValue("28", "brew_time", -1)).toBe("27");
    expect(stepRecipeValue("92.5", "temperature", 1)).toBe("93");
  });

  it("stays within the field's limits", () => {
    expect(stepRecipeValue("30", "dose", 1)).toBe("30");
    expect(stepRecipeValue("0.1", "dose", -1)).toBe("0.1");
    expect(stepRecipeValue("120", "brew_time", 1)).toBe("120");
    expect(stepRecipeValue("80", "temperature", -1)).toBe("80");
    expect(stepRecipeValue("250", "yield", -1)).toBe("100");
  });

  it("starts from the default when the value is blank or not a number", () => {
    expect(stepRecipeValue("", "dose", 1)).toBe("18.1");
    expect(stepRecipeValue("  ", "brew_time", -1)).toBe("27");
    expect(stepRecipeValue("abc", "temperature", 1)).toBe("93.5");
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

  it("names the field that failed", () => {
    expect(fieldFor({ bean_name: "   " })).toBe("bean_name");
    expect(fieldFor({ roast_level: "" })).toBe("roast_level");
    expect(fieldFor({ process_method: "Soaked" })).toBe("process_method");
    expect(fieldFor({ roast_date: "2026-02-30" })).toBe("roast_date");
    expect(fieldFor({ dose: "" })).toBe("dose");
    expect(fieldFor({ yield: "abc" })).toBe("yield");
    expect(fieldFor({ brew_time: "28.5" })).toBe("brew_time");
    expect(fieldFor({ temperature: "101" })).toBe("temperature");
    expect(fieldFor({ roaster: undefined })).toBe("roaster");
    expect(fieldFor({ origin: 3 })).toBe("origin");
    expect(fieldFor({ grind_size: null })).toBe("grind_size");
    expect(fieldFor({ adjustments: ["Stronger"] })).toBe("adjustments");
    expect(fieldFor({ rating: 11 })).toBe("rating");
    expect(fieldFor({ tasting_notes: 5 })).toBe("tasting_notes");
    expect(fieldFor({}, "07/07/2026")).toBe("date");
    expect(fieldFor({}, null)).toBe("date");
  });

  it("names no field when the draft itself is missing", () => {
    expect(checkShot(null, DATE)).not.toHaveProperty("field");
    expect(checkShot("draft", DATE)).not.toHaveProperty("field");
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
    expect(checkShot(null, DATE)).toMatchObject({ ok: false, error: INVALID_FIELDS });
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

it("preserves missing measurements and reports all issues", () => {
  const draft = draftFromShot({ ...storedShot, dose:null, yield:null, brew_time:null, temperature:null, rating:null });
  expect(draft).toMatchObject({ dose:"", yield:"", brew_time:"", temperature:"", rating:null });
  const result = checkShot(draft, DATE);
  expect(!result.ok && result.issues.map(issue => issue.field)).toEqual(["dose","yield","brew_time","temperature"]);
  expect(checkShot({...validDraft,rating:null}, DATE)).toMatchObject({ok:true,row:{rating:null}});
});
it("steps from a typed yield or a blank target",()=>{
 expect(stepRecipeValue("37.8","yield",1)).toBe("38.8");
 expect(stepRecipeValue("","yield",-1,48)).toBe("48");
});
