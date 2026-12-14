import { ratioFlag } from "./coaching";
import { entriesForBean, type LogEntry } from "./shotLog";
import { normalizeText } from "./shots";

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
