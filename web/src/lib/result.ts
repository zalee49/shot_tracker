import { bestShot } from "./best";
import { metricDeltas } from "./deltas";
import { dayNumber } from "./format";
import type { Shot } from "./shots";

export function resultText(shot: Shot, prior: Shot[]) {
  if (!prior.length) return "First " + shot.bean_name + " logged";
  if (shot.rating === null) return "You can score this shot later.";
  const best = bestShot(prior)?.shot.rating;
  if (!best || shot.rating > best) return "Your best " + shot.bean_name + " yet";
  const gap = best - shot.rating;
  if (!gap) return "Ties your best";
  return (gap === 1 ? "One point" : gap + " points") + " below your best";
}

export function changesSince(shot: Shot, previous?: Shot | null) {
  if (!previous) return [];
  const changes = metricDeltas(shot, previous).flatMap((metric, i) =>
    metric.direction === "none"
      ? []
      : [["Dose", "Yield", "Time", "Score"][i] + " " + metric.change],
  );
  if (previous.grind_size !== shot.grind_size)
    changes.push("Grind " + (previous.grind_size || "—") + " → " + (shot.grind_size || "—"));
  if (previous.temperature !== shot.temperature)
    changes.push(
      "Temperature " + (previous.temperature ?? "—") + " → " + (shot.temperature ?? "—") + " °C",
    );
  return changes;
}

export function unscored(shots: Shot[], today: string) {
  const now = dayNumber(today)!;
  return shots.filter((shot) => {
    const date = dayNumber(shot.date);
    return (
      shot.id !== null && shot.rating === null && date !== null && date <= now && now - date < 7
    );
  });
}
