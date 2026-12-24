import { newestFirst } from "./shotLog";
import type { Shot } from "./shots";

export interface BestShot {
  shot: Shot;
  scoredCount: number;
}

export interface Aim {
  yield: number;
  time: number;
  best: BestShot | null;
}

/** Supply just one bean. Count all scores, but only aim at reproducible recipes. */
export function bestShot(shots: Shot[]): BestShot | null {
  const scored = shots.filter(shot => shot.rating !== null);
  const shot = scored.filter(shot => shot.dose && shot.yield)
    .sort((a, b) => b.rating! - a.rating! || newestFirst(a, b))[0];
  return shot ? { shot, scoredCount: scored.length } : null;
}

export function aimFor(shots: Shot[], dose: number): Aim {
  const best = bestShot(shots);
  const ratio = best ? best.shot.yield! / best.shot.dose! : 2;
  return { yield: Math.round(dose * ratio * 10) / 10, time: best?.shot.brew_time ?? 28, best };
}
