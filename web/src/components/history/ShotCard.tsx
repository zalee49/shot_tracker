"use client";

import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { brewRatio, formatRatio, ratioFlag } from "@/lib/coaching";
import { metricDeltas } from "@/lib/deltas";
import { displayDate, scoreText } from "@/lib/format";
import type { Shot } from "@/lib/shots";
import { cn } from "@/lib/utils";
import { DeleteShotDialog } from "./DeleteShotDialog";

interface ShotCardProps {
  shot: Shot;
  previousShot: Shot | null;
  targetRatio: number;
}

export function ShotCard({ shot, previousShot, targetRatio }: ShotCardProps) {
  const beanName = shot.bean_name || "Unknown bean";
  const ratio = brewRatio(shot.yield, shot.dose);
  const flag = ratioFlag(shot.yield, shot.dose, targetRatio);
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
  if (score.direction !== "none") changes.push(`Score ${score.change}`);

  const detailRows: [string, string][] = [
    ["Adjustments", shot.grind_direction || "—"],
    ["Temperature", shot.temperature !== null ? `${shot.temperature}°C` : "—"],
    [
      "Coffee",
      [shot.roast_level, shot.process_method].filter(Boolean).join(" · ") || "—",
    ],
    ["Origin", shot.origin || "—"],
    ["Roast date", shot.roast_date ? displayDate(shot.roast_date) : "—"],
  ];

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 break-words">
            <h3 className="font-semibold">{beanName}</h3>
            <p className="text-xs text-muted-foreground">
              {displayDate(shot.date)}{shot.roaster && ` · ${shot.roaster}`}
            </p>
          </div>
          <span className="tnum shrink-0 rounded-lg bg-accent px-2.5 py-1 text-sm font-bold text-accent-foreground">
            {scoreText(shot.rating)}
          </span>
        </div>
        <dl className="tnum mt-3 grid grid-cols-[1fr_1fr_0.85fr_1fr_1.2fr] divide-x rounded-lg bg-muted/50 py-2">
          {metrics.map(([label, value]) => (
            <div key={label} className="min-w-0 px-0.5 text-center">
              <dt className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
              </dt>
              <dd className="break-words text-xs font-bold sm:text-base">{value}</dd>
            </div>
          ))}
        </dl>
        {shot.tasting_notes && (
          <p className="mt-3 break-words text-sm italic">“{shot.tasting_notes}”</p>
        )}
        <p className="tnum mt-3 break-words text-xs text-muted-foreground">
          {!previousShot ? "No earlier log for this bean" : changes.length === 0
            ? "No changes in comparable values"
            : <>Changes · <span className="font-medium text-foreground">{changes.join(" · ")}</span></>}
        </p>
      </div>

      <Collapsible>
        <CollapsibleTrigger
          aria-label={`Details for ${beanName} shot from ${displayDate(shot.date)}`}
          className="group flex w-full items-center justify-between gap-1 border-t border-border px-3 py-2.5 sm:px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          <span className={cn(
            flag?.status === "on-target" && "text-success",
            flag && flag.status !== "on-target" && "text-warning",
          )}>
            {flag === null ? "Ratio unavailable" : flag.status === "on-target"
              ? "On target" : flag.status === "over" ? "Above target" : "Below target"}
          </span>
          <span className="flex items-center gap-1">
            Details
            <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="border-t border-border p-4">
            {flag && flag.status !== "on-target" && (
              <p className="mb-3 text-sm font-medium">
                Target {formatRatio(targetRatio)} · {flag.message}
              </p>
            )}
            <dl className="grid grid-cols-[7.5rem_1fr] gap-x-4 gap-y-2 text-sm">
              {detailRows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
            {shot.id !== null && (
              <div className="mt-4 border-t border-border pt-3">
                <DeleteShotDialog
                  shotId={shot.id}
                  beanName={beanName}
                  dateLabel={displayDate(shot.date)}
                />
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </article>
  );
}
