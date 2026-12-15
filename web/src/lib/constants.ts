export const ROAST_LEVELS = ["Light", "Medium", "Medium-Dark", "Dark"] as const;

export const PROCESS_METHODS = ["Washed", "Natural", "Honey", "Other"] as const;

export const ADJUSTMENT_OPTIONS = [
  "First shot with this grind",
  "Same",
  "Coarser",
  "Finer",
  "Higher Dose",
  "Lower Dose",
  "More Yield",
  "Less Yield",
] as const;

export const TASTING_NOTE_CHIPS = [
  "Sweet",
  "Balanced",
  "Juicy",
  "Chocolatey",
  "Nutty",
  "Floral",
  "Sour",
  "Bitter",
  "Syrupy",
  "Thin",
] as const;

/** The only place recipe and score limits are stated; `step` is the form input's increment. */
export const RECIPE_LIMITS = {
  dose: { min: 0.1, max: 30, step: 0.1 },
  yield: { min: 0.1, max: 100, step: 0.1 },
  brew_time: { min: 1, max: 120, step: 1 },
  temperature: { min: 80, max: 100, step: 0.5 },
  rating: { min: 1, max: 10, step: 1 },
} as const;

export const DEFAULT_TARGET_RATIO = 2.0;
