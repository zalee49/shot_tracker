import { History } from "lucide-react";
import { displayDate, roastAgeLabel, scoreText } from "@/lib/format";
import type { Shot } from "@/lib/shots";

interface LastShotBannerProps {
  shot: Shot;
  shotDate: string;
}

function withUnit(value: number | null, unit: string): string {
  return value === null ? "—" : `${value}${unit}`;
}

export function LastShotBanner({ shot, shotDate }: LastShotBannerProps) {
  const roastAge = roastAgeLabel(shot.roast_date, shotDate || null);
  const summary: [string, string][] = [
    ["Dose", withUnit(shot.dose, "g")],
    ["Yield", withUnit(shot.yield, "g")],
    ["Time", withUnit(shot.brew_time, "s")],
    ["Grind", shot.grind_size || "—"],
  ];

  return (
    <div className="space-y-1.5 border-b border-border bg-muted/50 px-4 py-3 md:px-6">
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <History className="size-3.5 shrink-0" />
          <span className="truncate">
            Last shot · {displayDate(shot.date)}
            {roastAge && ` · ${roastAge}`}
          </span>
        </p>
        <span className="tnum shrink-0 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
          {scoreText(shot.rating)}
        </span>
      </div>
      <dl className="tnum flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {summary.map(([label, value]) => (
          <div key={label} className="flex min-w-0 gap-1">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {shot.tasting_notes && (
        <p className="truncate text-sm italic text-muted-foreground" title={shot.tasting_notes}>
          “{shot.tasting_notes}”
        </p>
      )}
    </div>
  );
}
