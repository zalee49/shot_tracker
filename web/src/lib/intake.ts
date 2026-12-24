import { z } from "zod";
import {
  ADJUSTMENT_OPTIONS,
  PROCESS_METHODS,
  RECIPE_LIMITS,
  ROAST_LEVELS,
} from "./constants";
import {
  coerceNumber,
  normalizeDate,
  normalizeText,
  type NewShotRow,
  type Shot,
} from "./shots";

/** The log form's values as typed; `checkShot` turns them into a storable row. */
export interface ShotDraft {
  bean_name: string;
  roaster: string;
  origin: string;
  roast_level: string;
  process_method: string;
  roast_date: string; // "" when unknown
  dose: string;
  yield: string;
  brew_time: string;
  temperature: string;
  grind_size: string;
  adjustments: string[];
  rating: number | null;
  tasting_notes: string;
}

export type ShotField = keyof ShotDraft | "date";

export type CheckedShot =
  | { ok: true; row: NewShotRow }
  | { ok: false; error: string; field?: ShotField; issues: { field?: ShotField; message: string }[] };

type RecipeField = "dose" | "yield" | "brew_time" | "temperature";

const DEFAULT_RECIPE: Record<RecipeField, number> = {
  dose: 18,
  yield: 36,
  brew_time: 28,
  temperature: 93,
};


const INVALID_FIELDS = "Some fields are invalid. Check the form and try again.";

function snapRecipeNumber(field: RecipeField, value: number): string {
  const { min, step } = RECIPE_LIMITS[field];
  // Browsers count steps from `min`, so snap from there; toFixed drops float noise.
  const snapped = min + Math.round((value - min) / step) * step;
  return String(Number(snapped.toFixed(2)));
}

function prefillNumber(field: RecipeField, lastShot: Shot | null): string {
  const { min, max } = RECIPE_LIMITS[field];
  const value =
    coerceNumber(lastShot?.[field], { minimum: min, maximum: max }) ?? DEFAULT_RECIPE[field];
  return snapRecipeNumber(field, value);
}

/** A stored recipe number as the form shows it; kept as saved when within limits. */
function storedNumber(field: RecipeField, shot: Shot | null): string {
  const { min, max } = RECIPE_LIMITS[field];
  const value =
    coerceNumber(shot?.[field], { minimum: min, maximum: max }) ?? "";
  return String(value);
}

function knownOption(options: readonly string[], value: string): string {
  return options.includes(value) ? value : "";
}

function beanFields(bean: Shot | null) {
  if (!bean) {
    return {
      bean_name: "",
      roaster: "",
      origin: "",
      roast_level: "Light",
      process_method: "Washed",
      roast_date: "",
    };
  }
  return {
    bean_name: bean.bean_name,
    roaster: bean.roaster,
    origin: bean.origin,
    roast_level: knownOption(ROAST_LEVELS, bean.roast_level),
    process_method: knownOption(PROCESS_METHODS, bean.process_method),
    roast_date: bean.roast_date ?? "",
  };
}

/** Prefill from the last shot's recipe and a saved bean (`null` for a new bean). */
export function startDraft(lastShot: Shot | null, bean: Shot | null): ShotDraft {
  return {
    ...beanFields(bean),
    dose: prefillNumber("dose", lastShot),
    yield: prefillNumber("yield", lastShot),
    brew_time: prefillNumber("brew_time", lastShot),
    temperature: prefillNumber("temperature", lastShot),
    grind_size: lastShot?.grind_size ?? "",
    adjustments: [],
    rating: null,
    tasting_notes: "",
  };
}

/** Switch to a saved bean and its last recipe, or to a new bean keeping the current recipe. */
export function withBean(draft: ShotDraft, bean: Shot | null): ShotDraft {
  if (!bean) return { ...draft, ...beanFields(null) };
  return {
    ...draft,
    ...beanFields(bean),
    dose: prefillNumber("dose", bean),
    yield: prefillNumber("yield", bean),
    brew_time: prefillNumber("brew_time", bean),
    temperature: prefillNumber("temperature", bean),
    grind_size: bean.grind_size,
  };
}

function knownAdjustments(grindDirection: string): string[] {
  const known = grindDirection
    .split(",")
    .map((item) => item.trim())
    .filter((item) => (ADJUSTMENT_OPTIONS as readonly string[]).includes(item));
  return [...new Set(known)];
}

function storedScore(rating: number | null): number | null {
  if (rating === null || !Number.isFinite(rating)) return null;
  const { min, max } = RECIPE_LIMITS.rating;
  return Math.min(max, Math.max(min, Math.round(rating)));
}

/** A stored shot as the log form would show it; unknown adjustments are dropped. */
export function draftFromShot(shot: Shot): ShotDraft {
  return {
    ...beanFields(shot),
    dose: storedNumber("dose", shot),
    yield: storedNumber("yield", shot),
    brew_time: storedNumber("brew_time", shot),
    temperature: storedNumber("temperature", shot),
    grind_size: shot.grind_size,
    adjustments: knownAdjustments(shot.grind_direction),
    rating: storedScore(shot.rating),
    tasting_notes: shot.tasting_notes,
  };
}

/** Move a recipe number one step up or down, kept within its limits; blank starts from the default. */
export function stepRecipeValue(
  current: string,
  field: RecipeField,
  deltaSteps: 1 | -1,
  blankStart?: number,
): string {
  const { min, max, step } = RECIPE_LIMITS[field];
  const value = coerceNumber(current.trim()) ?? DEFAULT_RECIPE[field];
  const next = !current.trim() && blankStart !== undefined
    ? blankStart
    : value + deltaSteps * (field === "yield" ? 1 : step);
  return String(Number(Math.min(max, Math.max(min, next)).toFixed(6)));
}

/** Keep the bean and recipe for the next shot; clear what belongs to one shot. */
export function nextDraft(draft: ShotDraft): ShotDraft {
  return { ...draft, adjustments: [], rating: null, tasting_notes: "" };
}

function rangeMessage(label: string, field: RecipeField, unit: string): string {
  const { min, max } = RECIPE_LIMITS[field];
  return `${label} must be between ${min} and ${max} ${unit}.`;
}

function recipeNumber(field: RecipeField, message: string, integer = false) {
  const { min, max } = RECIPE_LIMITS[field];
  return z
    .string(INVALID_FIELDS)
    .transform((text) => coerceNumber(text, { minimum: min, maximum: max, integer }))
    .pipe(z.number(message));
}

// Zod reports issues in key order and `checkShot` shows the first, so the order matters here.
const shotSchema = z.object({
  draft: z.object(
    {
      bean_name: z
        .string(INVALID_FIELDS)
        .transform(normalizeText)
        .pipe(z.string().min(1, "Add a bean name before logging this shot.")),
      roast_level: z
        .string(INVALID_FIELDS)
        .pipe(z.enum(ROAST_LEVELS, "Choose a roast level for this bean.")),
      process_method: z
        .string(INVALID_FIELDS)
        .pipe(z.enum(PROCESS_METHODS, "Choose a process method for this bean.")),
      roast_date: z
        .string(INVALID_FIELDS)
        .refine(
          (value) => value === "" || normalizeDate(value) === value,
          "Roast date is not a valid date.",
        )
        .transform((value) => value || null),
      dose: recipeNumber("dose", rangeMessage("Dose", "dose", "g")),
      yield: recipeNumber("yield", rangeMessage("Yield", "yield", "g")),
      brew_time: recipeNumber(
        "brew_time",
        `Brew time must be a whole number of seconds from ${RECIPE_LIMITS.brew_time.min} to ${RECIPE_LIMITS.brew_time.max}.`,
        true,
      ),
      temperature: recipeNumber("temperature", rangeMessage("Temperature", "temperature", "°C")),
      roaster: z.string(INVALID_FIELDS),
      origin: z.string(INVALID_FIELDS),
      grind_size: z.string(INVALID_FIELDS),
      adjustments: z.array(z.enum(ADJUSTMENT_OPTIONS, INVALID_FIELDS), INVALID_FIELDS),
      rating: z
        .number(INVALID_FIELDS)
        .int(INVALID_FIELDS)
        .min(RECIPE_LIMITS.rating.min, INVALID_FIELDS)
        .max(RECIPE_LIMITS.rating.max, INVALID_FIELDS).nullable(),
      tasting_notes: z.string(INVALID_FIELDS),
    },
    INVALID_FIELDS,
  ),
  date: z
    .string(INVALID_FIELDS)
    .refine((value) => normalizeDate(value) === value, INVALID_FIELDS),
});

function issueField(path: readonly PropertyKey[]): ShotField | undefined {
  if (path[0] === "date") return "date";
  if (path[0] === "draft" && typeof path[1] === "string") return path[1] as keyof ShotDraft;
  return undefined;
}

/** Check a draft and its shot date; returns the row to store or all issues, first one highlighted. */
export function checkShot(draft: unknown, date: unknown): CheckedShot {
  const parsed = shotSchema.safeParse({ draft, date });
  if (!parsed.success) {
    const issues = parsed.error.issues.map(({ message, path }) => ({
      message, field: issueField(path),
    }));
    return { ok: false, error: issues[0].message, ...(issues[0].field ? { field: issues[0].field } : {}), issues };
  }
  const { adjustments, ...shot } = parsed.data.draft;
  return {
    ok: true,
    row: { ...shot, date: parsed.data.date, grind_direction: adjustments.join(", ") },
  };
}
