import { brewRatio, formatRatio } from "@/lib/coaching";
import { displayDate, scoreText } from "@/lib/format";
import type { Shot } from "@/lib/shots";

interface RecipeComparisonProps {
  latest: Shot;
  bestEarlier: Shot | null;
  targetRatio: number;
}

function comparisonTitle(latest: Shot, earlier: Shot | null) {
  if (latest.rating === null) return "Latest shot is unscored";
  if (!earlier || earlier.rating === null) return "First scored shot";
  const delta = latest.rating - earlier.rating;
  if (delta === 0) return "Latest shot ties your best";
  const points = Math.abs(delta) === 1 ? "point" : "points";
  return delta > 0
    ? `New high by ${delta} ${points}`
    : `Latest · ${-delta} ${points} below your best`;
}

export function RecipeComparison({ latest, bestEarlier, targetRatio }: RecipeComparisonProps) {
  const targetYield = latest.dose !== null && latest.dose > 0
    ? Math.round(latest.dose * targetRatio * 10) / 10
    : null;

  const change = targetYield !== null && latest.yield !== null
    ? Math.round((targetYield - latest.yield) * 10) / 10
    : null;

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <h2 className="px-4 pt-4 text-lg font-semibold tracking-tight">
        {comparisonTitle(latest, bestEarlier)}
      </h2>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <Recipe shot={latest} label="Latest" />
        {bestEarlier ? (
          <Recipe shot={bestEarlier} label="Previous best" />
        ) : (
          <p className="self-center text-sm text-muted-foreground">
            An earlier scored shot with a date will appear here for comparison.
          </p>
        )}
      </div>
      {targetYield !== null && (
        <p className="tnum bg-accent px-4 py-3 text-sm text-accent-foreground">
          Target {formatRatio(targetRatio)} · {latest.dose} g in → <strong>{targetYield} g out</strong>
          {change !== null && (
            <span className="block text-xs sm:ml-2 sm:inline">
              {change === 0
                ? "Matches your latest yield"
                : `${Math.abs(change)} g ${change > 0 ? "more" : "less"} than your latest yield`}
            </span>
          )}
        </p>
      )}
    </section>
  );
}

function Recipe({ shot, label }: { shot: Shot; label: string }) {
  const metrics = [
    ["Dose", shot.dose === null ? "—" : `${shot.dose} g`],
    ["Yield", shot.yield === null ? "—" : `${shot.yield} g`],
    ["Time", shot.brew_time === null ? "—" : `${shot.brew_time} s`],
    ["Grind", shot.grind_size || "—"],
  ];

  return (
    <div className="min-w-0 rounded-lg bg-muted/50 p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <h3 className="text-sm font-semibold">{label}</h3>
        <span className="text-muted-foreground">{displayDate(shot.date)}</span>
        <span className="tnum ml-auto rounded-md bg-card px-2 py-1 font-bold text-primary">
          {scoreText(shot.rating)}
        </span>
      </div>
      <dl className="tnum my-3 grid grid-cols-4 gap-1">
        {metrics.map(([name, value]) => (
          <div key={name}>
            <dt className="text-xs text-muted-foreground">{name}</dt>
            <dd className="break-words text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="tnum text-xs text-muted-foreground">
        Ratio {formatRatio(brewRatio(shot.yield, shot.dose))}
        {shot.temperature !== null && ` · ${shot.temperature}°C`}
      </p>
      {shot.tasting_notes && (
        <p className="mt-2 break-words text-sm italic">“{shot.tasting_notes}”</p>
      )}
    </div>
  );
}
