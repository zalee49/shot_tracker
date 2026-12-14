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
  rating: number;
  tasting_notes: string;
}

export type CheckedShot =
  | { ok: true; row: NewShotRow }
  | { ok: false; error: string };

type RecipeField = "dose" | "yield" | "brew_time" | "temperature";

const DEFAULT_RECIPE: Record<RecipeField, number> = {
  dose: 18,
  yield: 36,
  brew_time: 28,
  temperature: 93,
};
const DEFAULT_SCORE = 6;

const INVALID_FIELDS = "Some fields are invalid. Check the form and try again.";

function prefillNumber(field: RecipeField, lastShot: Shot | null): string {
  const { min, max, step } = RECIPE_LIMITS[field];
  const value =
    coerceNumber(lastShot?.[field], { minimum: min, maximum: max }) ?? DEFAULT_RECIPE[field];
  // Browsers count steps from `min`, so snap from there; toFixed drops float noise.
  const snapped = min + Math.round((value - min) / step) * step;
  return String(Number(snapped.toFixed(2)));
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
    rating: DEFAULT_SCORE,
    tasting_notes: "",
  };
}

export function withBean(draft: ShotDraft, bean: Shot | null): ShotDraft {
  return { ...draft, ...beanFields(bean) };
}

/** Keep the bean and recipe for the next shot; clear what belongs to one shot. */
export function nextDraft(draft: ShotDraft): ShotDraft {
  return { ...draft, adjustments: [], rating: DEFAULT_SCORE, tasting_notes: "" };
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
        .max(RECIPE_LIMITS.rating.max, INVALID_FIELDS),
      tasting_notes: z.string(INVALID_FIELDS),
    },
    INVALID_FIELDS,
  ),
  date: z
    .string(INVALID_FIELDS)
    .refine((value) => normalizeDate(value) === value, INVALID_FIELDS),
});

/** Check a draft and its shot date; returns the row to store or the first problem found. */
export function checkShot(draft: unknown, date: unknown): CheckedShot {
  const parsed = shotSchema.safeParse({ draft, date });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { adjustments, ...shot } = parsed.data.draft;
  return {
    ok: true,
    row: { ...shot, date: parsed.data.date, grind_direction: adjustments.join(", ") },
  };
}
