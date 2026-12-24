import { roastAgeDays } from "./format";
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

export type Dimension = "ratio" | "time" | "grind" | "roastAge";
export interface DimensionPoint {
  shot: Shot;
  x: number;
  score: number;
}
export interface Side {
  average: number;
  count: number;
}
export type Conclusion =
  | { kind: "too-few"; needed: number }
  | { kind: "no-pattern"; scoredCount: number }
  | {
      kind: "pattern";
      dimension: Dimension;
      better: "high" | "low";
      split: number;
      high: Side;
      low: Side;
    };

const measures: Record<Dimension, (shot: Shot) => number | null> = {
  ratio: (shot) => brewRatio(shot.yield, shot.dose),
  time: (shot) => shot.brew_time,
  grind: (shot) => parseGrindSize(shot.grind_size),
  roastAge: (shot) => roastAgeDays(shot.roast_date, shot.date),
};
export function dimensionPoints(shots: Shot[], dimension: Dimension): DimensionPoint[] {
  return shots.flatMap((shot) => {
    const x = measures[dimension](shot);
    return shot.rating === null || x === null ? [] : [{ shot, x, score: shot.rating }];
  });
}

function side(points: DimensionPoint[]): Side {
  return {
    average: points.reduce((total, p) => total + p.score, 0) / points.length,
    count: points.length,
  };
}

export function beanConclusion(shots: Shot[]): Conclusion {
  const scoredCount = shots.filter((s) => s.rating !== null).length;
  if (scoredCount < 6) return { kind: "too-few", needed: 6 - scoredCount };
  let result: Conclusion = { kind: "no-pattern", scoredCount };
  let widest = 0;
  for (const dimension of Object.keys(measures) as Dimension[]) {
    const points = dimensionPoints(shots, dimension).sort((a, b) => a.x - b.x);
    if (points.length < 6) continue;
    const middle = Math.floor(points.length / 2);
    const split =
      points.length % 2 ? points[middle].x : (points[middle - 1].x + points[middle].x) / 2;
    const boundary = points.findIndex((p) => p.x >= split);
    if (boundary < 3 || points.length - boundary < 3) continue;
    const low = side(points.slice(0, boundary)),
      high = side(points.slice(boundary));
    const gap = Math.abs(high.average - low.average);
    if (gap >= 0.75 && gap > widest + 1e-12) {
      widest = gap;
      result = {
        kind: "pattern",
        dimension,
        split,
        high,
        low,
        better: high.average > low.average ? "high" : "low",
      };
    }
  }
  return result;
}

export function conclusionText(conclusion: Conclusion): { title: string; detail: string } {
  if (conclusion.kind === "too-few")
    return {
      title: "Too early to tell",
      detail:
        "Score " +
        conclusion.needed +
        " more " +
        (conclusion.needed === 1 ? "shot" : "shots") +
        " with this bean to look for a pattern.",
    };
  if (conclusion.kind === "no-pattern")
    return {
      title: "No clear pattern yet",
      detail:
        "Across " +
        conclusion.scoredCount +
        " scored shots, no comparison has a clear lead with at least three shots on each side.",
    };
  const { dimension, better, split, high, low } = conclusion;
  const titles = {
    ratio: ["Higher ratios", "Lower ratios"],
    time: ["Longer pulls", "Shorter pulls"],
    grind: ["Shots with higher grind numbers", "Shots with lower grind numbers"],
    roastAge: ["Older beans", "Fresher beans"],
  };
  const unit = { ratio: "", time: " s", grind: "", roastAge: " days off roast" }[dimension];
  const threshold = (dimension === "ratio" ? "1:" : "") + Number(split.toFixed(3)) + unit;
  const describe = (s: Side) => Number(s.average.toFixed(2)) + " over " + s.count + " shots";
  return {
    title: titles[dimension][better === "high" ? 0 : 1] + " have tasted better so far",
    detail:
      "At or above " +
      threshold +
      " you averaged " +
      describe(high) +
      ". Below it, " +
      describe(low) +
      ".",
  };
}
