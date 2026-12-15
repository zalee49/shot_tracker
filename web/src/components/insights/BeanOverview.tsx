"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ChartLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRatio } from "@/lib/coaching";
import { displayDate, scoreText, scoreTier } from "@/lib/format";
import { allBeanSummaries, type BeanSummary } from "@/lib/insights";
import type { LogEntry } from "@/lib/shotLog";
import { cn } from "@/lib/utils";
import { recipeSummary } from "./chart-theme";

interface BeanOverviewProps {
  entries: LogEntry[];
  /** Switches Insights to this bean's trends. */
  onOpenBean: (name: string) => void;
}

export function BeanOverview({ entries, onOpenBean }: BeanOverviewProps) {
  const summaries = useMemo(() => allBeanSummaries(entries), [entries]);

  return (
    <section className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Ranked by best score, then average score, then shots logged.
      </p>
      <ol className="grid gap-3 md:grid-cols-2">
        {summaries.map((bean, index) => (
          <BeanCard
            key={bean.name}
            bean={bean}
            rank={index + 1}
            onOpen={() => onOpenBean(bean.name)}
          />
        ))}
      </ol>
    </section>
  );
}

function BeanCard({
  bean,
  rank,
  onOpen,
}: {
  bean: BeanSummary;
  rank: number;
  onOpen: () => void;
}) {
  const best = bean.bestShot;
  const bestRecipe = best
    ? recipeSummary(best.dose, best.yield, best.brew_time, best.grind_size)
    : "";
  const stats = [
    ["Shots", `${bean.shotCount}`],
    ["Avg score", bean.averageScore === null ? "—" : `${bean.averageScore.toFixed(1)} / 10`],
    ["Avg ratio", formatRatio(bean.averageRatio)],
  ];

  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="tnum pt-0.5 text-xs font-semibold text-muted-foreground">#{rank}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold" title={bean.name}>{bean.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {bean.roaster || "Unknown roaster"}
            {bean.latestDate && ` · Last shot ${displayDate(bean.latestDate)}`}
          </p>
        </div>
        <span
          className={cn(
            "tnum shrink-0 rounded-md px-2 py-1 text-xs font-bold",
            scoreTier(bean.bestScore),
          )}
          title="Best score"
        >
          {scoreText(bean.bestScore)}
        </span>
      </div>

      <dl className="tnum my-3 grid grid-cols-3 gap-1">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="tnum rounded-lg bg-muted/50 px-3 py-2 text-xs">
        {best ? (
          <>
            <span className="text-muted-foreground">Best recipe · </span>
            <span className="font-medium">{bestRecipe || "No recipe recorded"}</span>
          </>
        ) : (
          <span className="text-muted-foreground">No scored shots yet.</span>
        )}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" className="h-9" onClick={onOpen}>
          <ChartLine className="size-3.5" />
          View trends
        </Button>
        <Link
          href={`/history?bean=${encodeURIComponent(bean.name)}`}
          className="flex items-center gap-1 px-1 py-2 text-xs font-semibold text-primary hover:underline"
        >
          History
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </li>
  );
}
