import { brewRatio } from "./coaching";
import { parseGrindSize } from "./grind";
import { buildShotLog, entriesForBean, type LogEntry } from "./shotLog";
import type { Shot } from "./shots";

/** The recipe and notes of the shot behind a chart point. */
export interface ShotContext {
  dose: number | null;
  yield: number | null;
  brewTime: number | null;
  grindSize: string;
  tastingNotes: string;
}

export interface TrendPoint {
  dateMs: number;
  value: number;
  rolling?: number;
  context?: ShotContext;
}

export interface ScatterPoint {
  dateMs: number;
  ratio: number;
  rating: number;
  context?: ShotContext;
}

export interface BeanInsights {
  shotCount: number;
  scoredCount: number;
  latest: Shot | null;
  bestEarlier: Shot | null;
  averageScore: number | null;
  averageRatio: number | null;
  trends: {
    ratio: TrendPoint[];
    brewTime: TrendPoint[];
    score: TrendPoint[];
    grind: TrendPoint[];
  };
  ratioVsScore: ScatterPoint[];
  hasTrends: boolean;
}

export interface BeanSummary {
  name: string;
  roaster: string;
  shotCount: number;
  scoredCount: number;
  averageScore: number | null;
  bestScore: number | null;
  bestShot: Shot | null;
  averageRatio: number | null;
  latestDate: string | null;
}

interface DatedShot {
  dateMs: number;
  shot: Shot;
}

function dateMs(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).getTime();
}

/** Shots that have a date, oldest first; shots from the same day go in the order they were logged. */
function datedOldestFirst(shots: Shot[]): DatedShot[] {
  return shots
    .flatMap((shot) => (shot.date ? [{ dateMs: dateMs(shot.date), shot }] : []))
    .sort((a, b) => a.dateMs - b.dateMs || (a.shot.id ?? -1) - (b.shot.id ?? -1));
}

function shotRatio(shot: Shot): number | null {
  return brewRatio(shot.yield, shot.dose);
}

function average(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  if (known.length === 0) return null;
  return known.reduce((sum, value) => sum + value, 0) / known.length;
}

function shotContext(shot: Shot): ShotContext {
  return {
    dose: shot.dose,
    yield: shot.yield,
    brewTime: shot.brew_time,
    grindSize: shot.grind_size,
    tastingNotes: shot.tasting_notes,
  };
}

function trend(shots: DatedShot[], valueOf: (shot: Shot) => number | null): TrendPoint[] {
  return shots.flatMap(({ dateMs, shot }) => {
    const value = valueOf(shot);
    return value === null ? [] : [{ dateMs, value, context: shotContext(shot) }];
  });
}

/** Add a 3-shot rolling average once there are three points; the first two average what exists so far. */
function withRolling(points: TrendPoint[]): TrendPoint[] {
  if (points.length < 3) return points;
  return points.map((point, index) => {
    const window = points.slice(Math.max(0, index - 2), index + 1);
    const rolling = window.reduce((sum, p) => sum + p.value, 0) / window.length;
    return { ...point, rolling };
  });
}

/** Averages and chart points for one bean's shots, given in any order. */
export function beanInsights(shots: Shot[]): BeanInsights {
  const dated = datedOldestFirst(shots);
  const latest = dated.at(-1)?.shot ?? null;
  // A later shot wins a tie. Keep the latest out of its own comparison.
  let bestEarlier: Shot | null = null;
  for (const { shot } of dated.slice(0, -1)) {
    if (shot.rating !== null && shot.rating >= (bestEarlier?.rating ?? 0)) {
      bestEarlier = shot;
    }
  }

  const trends = {
    ratio: withRolling(trend(dated, shotRatio)),
    brewTime: trend(dated, (shot) => shot.brew_time),
    score: withRolling(trend(dated, (shot) => shot.rating)),
    grind: trend(dated, (shot) => parseGrindSize(shot.grind_size)),
  };

  const ratioVsScore = dated.flatMap(({ dateMs, shot }): ScatterPoint[] => {
    const ratio = shotRatio(shot);
    if (ratio === null || shot.rating === null) return [];
    return [{ dateMs, ratio, rating: shot.rating, context: shotContext(shot) }];
  });

  return {
    shotCount: shots.length,
    scoredCount: shots.filter((shot) => shot.rating !== null).length,
    latest,
    bestEarlier,
    averageScore: average(shots.map((shot) => shot.rating)),
    averageRatio: average(shots.map(shotRatio)),
    trends,
    // Newest first, so where dots overlap the oldest shot is drawn on top, as it always has been.
    ratioVsScore: ratioVsScore.reverse(),
    hasTrends: Object.values(trends).some((points) => points.length > 0),
  };
}

/** Latest date first, then highest id; a shot without a date goes last. */
function newestFirst(a: Shot, b: Shot): number {
  return (b.date ?? "").localeCompare(a.date ?? "") || (b.id ?? -1) - (a.id ?? -1);
}

function beanSummary(name: string, shots: Shot[]): BeanSummary {
  const newest = [...shots].sort(newestFirst);
  // Going newest first, only a higher score replaces the best, so the newer shot wins a tie.
  let bestShot: Shot | null = null;
  for (const shot of newest) {
    if (shot.rating !== null && shot.rating > (bestShot?.rating ?? -Infinity)) bestShot = shot;
  }

  return {
    name,
    roaster: newest.find((shot) => shot.roaster)?.roaster ?? "",
    shotCount: shots.length,
    scoredCount: shots.filter((shot) => shot.rating !== null).length,
    averageScore: average(shots.map((shot) => shot.rating)),
    bestScore: bestShot?.rating ?? null,
    bestShot,
    averageRatio: average(shots.map(shotRatio)),
    latestDate: newest.find((shot) => shot.date)?.date ?? null,
  };
}

/** Larger first; null last. */
function descending(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

/**
 * One summary per named bean, best first. Beans group and are named as in the shot log; beans
 * that tie on every rank keep its most-recently-used order.
 */
export function allBeanSummaries(entries: LogEntry[]): BeanSummary[] {
  const { beans } = buildShotLog(entries.map((entry) => entry.shot));
  return beans
    .map((bean) => {
      const shots = entriesForBean(entries, bean.name).map((entry) => entry.shot);
      return beanSummary(bean.name, shots);
    })
    .sort(
      (a, b) =>
        descending(a.bestScore, b.bestScore) ||
        descending(a.averageScore, b.averageScore) ||
        b.shotCount - a.shotCount,
    );
}
