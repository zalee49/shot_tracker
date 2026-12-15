import { brewRatio } from "./coaching";
import { parseGrindSize } from "./grind";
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
