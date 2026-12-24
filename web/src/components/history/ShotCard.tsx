"use client";
import { rememberList } from "./historyReturn";

import Link from "next/link";
import { brewRatio, formatRatio } from "@/lib/coaching";
import { metricDeltas } from "@/lib/deltas";
import { displayDate, roastAgeLabel, scoreText } from "@/lib/format";
import type { Shot } from "@/lib/shots";
import { cn } from "@/lib/utils";
function scoreTier(rating: number | null): string {
  if (!rating) return "bg-muted text-muted-foreground";
  if (rating >= 8) return "bg-success-soft text-success";
  if (rating >= 5) return "bg-accent text-accent-foreground";
  return "bg-warning-soft text-warning";
}

interface ShotCardProps {
  shot: Shot;
  previousShot: Shot | null;
  targetRatio: number;
}

export function ShotCard({ shot, previousShot }: ShotCardProps) {
  const beanName = shot.bean_name || "Unknown bean";
  const ratio = brewRatio(shot.yield, shot.dose);
  const roastAge = roastAgeLabel(shot.roast_date, shot.date);
  const [dose, yieldDelta, time, score] = metricDeltas(shot, previousShot);
  const metrics = [
    ["Dose", dose.value],
    ["Yield", yieldDelta.value],
    ["Time", time.value],
    ["Grind", shot.grind_size || "—"],
    ["Ratio", formatRatio(ratio)],
  ];
  const changes = [dose, yieldDelta, time].flatMap((metric, index) =>
    metric.direction === "none" ? [] : [`${metrics[index][0]} ${metric.change}`],
  );
  if (previousShot?.grind_size && shot.grind_size && previousShot.grind_size !== shot.grind_size) {
    changes.push(`Grind ${previousShot.grind_size} → ${shot.grind_size}`);
  }
  if (
    previousShot?.temperature != null &&
    shot.temperature !== null &&
    previousShot.temperature !== shot.temperature
  ) {
    changes.push(`Temp ${previousShot.temperature} → ${shot.temperature}°C`);
  }
  const scoreChange =
    score.direction === "none" ? null : (
      <span className={score.direction === "up" ? "text-success" : "text-warning"}>
        Score {score.change}
      </span>
    );

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 break-words">
            <h3 className="font-semibold">{beanName}</h3>
            <p className="text-xs text-muted-foreground">
              {displayDate(shot.date)}
              {shot.roaster && ` · ${shot.roaster}`}
              {roastAge && ` · ${roastAge}`}
            </p>
          </div>
          <span
            className={cn(
              "tnum shrink-0 rounded-lg px-2.5 py-1 text-sm font-bold",
              scoreTier(shot.rating),
            )}
          >
            {scoreText(shot.rating)}
          </span>
        </div>
        <dl className="tnum mt-3 grid grid-cols-[1fr_1fr_0.85fr_1fr_1.2fr] divide-x rounded-lg bg-muted/50 py-2">
          {metrics.map(([label, value]) => (
            <div key={label} className="min-w-0 px-0.5 text-center">
              <dt className="text-[0.65rem] font-medium text-muted-foreground">{label}</dt>
              <dd
                className={cn(
                  "break-words text-xs font-bold sm:text-base",
                  label === "Ratio" && "text-primary",
                )}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {shot.tasting_notes && (
          <p className="mt-3 break-words text-sm italic">“{shot.tasting_notes}”</p>
        )}
        <p className="tnum mt-3 break-words text-xs text-muted-foreground">
          {!previousShot ? (
            "No earlier log for this bean"
          ) : changes.length === 0 && !scoreChange ? (
            "No changes in comparable values"
          ) : (
            <>
              Changes ·{" "}
              <span className="font-medium text-foreground">
                {changes.join(" · ")}
                {changes.length > 0 && scoreChange && " · "}
                {scoreChange}
              </span>
            </>
          )}
        </p>
      </div>

      {shot.id !== null && (
        <Link
          onClick={() => rememberList(shot.id!)}
          className="block min-h-11 px-4 underline"
          href={"/history/" + shot.id}
        >
          Open shot
        </Link>
      )}
    </article>
  );
}
