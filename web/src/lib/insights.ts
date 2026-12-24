import { roastAgeDays } from "./format";
import { brewRatio, formatRatio } from "./coaching";
import { parseGrindSize } from "./grind";
import type { Shot } from "./shots";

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
  const threshold = dimension === "ratio" ? formatRatio(split) : Number(split.toFixed(3)) + unit;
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
