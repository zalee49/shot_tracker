import { normalizeText, type Shot } from "./shots";

// Select requires a nonempty value. A normalized bean name can never be whitespace.
export const ALL_BEANS = " ";

export interface BeanQuery {
  bean?: string | string[];
}

/** The bean named once by `?bean=`; missing or repeated gives `undefined`. */
export function beanFromQuery({ bean }: BeanQuery): string | undefined {
  return typeof bean === "string" ? bean : undefined;
}

export function beanQuery(bean: string): string {
  if (bean === ALL_BEANS) return "";
  return `?bean=${encodeURIComponent(bean)}`;
}

export interface Bean {
  name: string;
  latestShot: Shot;
}

/** One logged shot and the previous shot of the same bean. */
export interface LogEntry {
  shot: Shot;
  previousShot: Shot | null;
}

export interface ShotLog {
  lastShot: Shot | null;
  /** Most recently used first, each under its newest spelling. */
  beans: Bean[];
  /** Newest by date then ID, undated last. */
  entries: LogEntry[];
}

/** Names that differ only in case or spacing are the same bean. Blank names match nothing. */
function beanKey(name: string): string {
  return normalizeText(name).toLowerCase();
}

export function newestFirst(a: Shot, b: Shot): number {
  return (b.date ?? "").localeCompare(a.date ?? "") || (b.id ?? -1) - (a.id ?? -1);
}

/** Build the log from shots in any order. */
export function buildShotLog(shots: Shot[]): ShotLog {
  const entries: LogEntry[] = [];
  const entryAwaitingPrevious = new Map<string, LogEntry>();
  const beans: Bean[] = [];

  for (const shot of [...shots].sort(newestFirst)) {
    const entry: LogEntry = { shot, previousShot: null };
    entries.push(entry);

    const key = beanKey(shot.bean_name);
    if (!key) continue;
    const newerEntry = entryAwaitingPrevious.get(key);
    if (newerEntry) {
      newerEntry.previousShot = shot;
    } else {
      beans.push({ name: normalizeText(shot.bean_name), latestShot: shot });
    }
    entryAwaitingPrevious.set(key, entry);
  }

  return { lastShot: entries[0]?.shot ?? null, beans, entries };
}

export function findBean(beans: Bean[], name: string): Bean | null {
  const key = beanKey(name);
  if (!key) return null;
  return beans.find((bean) => beanKey(bean.name) === key) ?? null;
}

export function entriesForBean(entries: LogEntry[], beanName: string): LogEntry[] {
  const key = beanKey(beanName);
  if (!key) return [];
  return entries.filter((entry) => beanKey(entry.shot.bean_name) === key);
}
