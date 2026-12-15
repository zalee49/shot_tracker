import { normalizeDate } from "./shots";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function displayDate(value: unknown): string {
  const normalized = normalizeDate(value);
  if (!normalized) return "Unknown date";
  const [year, month, day] = normalized.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function scoreText(rating: number | null): string {
  if (!rating) return "Not scored";
  return `${Math.trunc(rating)}/10`;
}

/** Badge colours for a score: 8–10 success, 5–7 accent, 1–4 warning, unscored muted. */
export function scoreTier(rating: number | null): string {
  if (!rating) return "bg-muted text-muted-foreground";
  if (rating >= 8) return "bg-success-soft text-success";
  if (rating >= 5) return "bg-accent text-accent-foreground";
  return "bg-warning-soft text-warning";
}

/** Today's date in the browser's time zone, as YYYY-MM-DD. */
export function todayISO(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function dayNumber(value: string | null): number | null {
  const normalized = normalizeDate(value);
  if (!normalized) return null;
  const [year, month, day] = normalized.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/** Whole days from roast to the reference date; `null` if either is unknown or the roast is later. */
export function roastAgeDays(
  roastDate: string | null,
  referenceDate: string | null,
): number | null {
  const roasted = dayNumber(roastDate);
  const reference = dayNumber(referenceDate);
  if (roasted === null || reference === null || roasted > reference) return null;
  return reference - roasted;
}

export function roastAgeLabel(
  roastDate: string | null,
  referenceDate: string | null,
): string | null {
  const days = roastAgeDays(roastDate, referenceDate);
  return days === null ? null : `${days}d off roast`;
}
