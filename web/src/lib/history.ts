import { ratioFlag } from "./coaching";
import { entriesForBean, type LogEntry } from "./shotLog";
import { normalizeDate, normalizeText } from "./shots";

export const historyFilters = ["8+ score", "Improved", "On target", "With notes"] as const;
export type HistoryFilter = (typeof historyFilters)[number];
export const historySorts = ["Last logged", "Highest score", "Lowest score", "Oldest logged"] as const;
export type HistorySort = (typeof historySorts)[number];

interface HistoryOptions {
  bean: string | null;
  search: string;
  filters: HistoryFilter[];
  sort: HistorySort;
  targetRatio: number;
}

/** Keep each shot paired with its actual predecessor even when that shot is filtered out. */
export function selectHistory(entries: LogEntry[], options: HistoryOptions) {
  const { bean, search, filters, sort, targetRatio } = options;
  const candidates = bean ? entriesForBean(entries, bean) : entries;
  const query = normalizeText(search).toLowerCase();
  const matches = candidates.filter(({ shot, previousShot }) => {
    const fields = [
      shot.bean_name, shot.roaster, shot.origin, shot.tasting_notes,
      shot.grind_size, shot.grind_direction, shot.roast_level, shot.process_method,
      shot.date ?? "",
    ];
    if (query && !fields.some((value) => value.toLowerCase().includes(query))) return false;

    return filters.every((filter) => {
      switch (filter) {
        case "8+ score":
          return shot.rating !== null && shot.rating >= 8;
        case "Improved":
          return shot.rating !== null && previousShot?.rating != null && shot.rating > previousShot.rating;
        case "On target":
          return ratioFlag(shot.yield, shot.dose, targetRatio)?.status === "on-target";
        case "With notes":
          return Boolean(shot.tasting_notes);
      }
    });
  });

  if (sort === "Oldest logged") matches.reverse();
  if (sort === "Highest score" || sort === "Lowest score") {
    matches.sort(({ shot: a }, { shot: b }) => {
      if (a.rating === null || b.rating === null) {
        return Number(a.rating === null) - Number(b.rating === null);
      }
      return sort === "Highest score" ? b.rating - a.rating : a.rating - b.rating;
    });
  }
  return matches;
}

export interface HistoryGroup {
  label: string;
  entries: LogEntry[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_LABEL = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function dayNumber(date: string | null): number | null {
  const normalized = normalizeDate(date);
  if (!normalized) return null;
  const [year, month, day] = normalized.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/** "Today", "Yesterday", "This week" (2 to 6 days ago) or the month, like "Dec 2026". */
function dateBucket(date: string | null, today: number | null): string {
  const day = dayNumber(date);
  if (day === null) return "Unknown date";
  const daysAgo = today === null ? null : today - day;
  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo !== null && daysAgo >= 2 && daysAgo <= 6) return "This week";
  return MONTH_LABEL.format(day * DAY_MS);
}

/**
 * Split entries, in their current order, into runs that share a date heading.
 * Without `today` every dated shot gets its month, so the result never depends on the clock.
 */
export function groupHistoryByDate(entries: LogEntry[], today: string | null): HistoryGroup[] {
  const todayNumber = dayNumber(today);
  const groups: HistoryGroup[] = [];
  for (const entry of entries) {
    const label = dateBucket(entry.shot.date, todayNumber);
    const last = groups.at(-1);
    if (last?.label === label) last.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  }
  return groups;
}
