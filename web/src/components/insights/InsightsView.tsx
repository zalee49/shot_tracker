"use client";

import { useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRatio } from "@/lib/coaching";
import { beanInsights } from "@/lib/insights";
import { entriesForBean, findBean, type Bean, type LogEntry } from "@/lib/shotLog";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { ChartCard, SCORE_DOMAIN } from "./chart-theme";
import { RatioScoreScatter } from "./RatioScoreScatter";
import { RecipeComparison } from "./RecipeComparison";
import { TrendChart } from "./TrendChart";

interface InsightsViewProps {
  entries: LogEntry[];
  beans: Bean[];
}

export function InsightsView({ entries, beans }: InsightsViewProps) {
  const [selectedBean, setSelectedBean] = useState(beans[0]?.name ?? "");
  const [targetRatio] = useTargetRatio();
  const activeBean = useMemo(
    () => (findBean(beans, selectedBean) ?? beans[0])?.name ?? "",
    [beans, selectedBean],
  );

  const insights = useMemo(
    () => beanInsights(entriesForBean(entries, activeBean).map((entry) => entry.shot)),
    [entries, activeBean],
  );
  const { averageScore, trends, ratioVsScore } = insights;
  const hasComparison = Object.values(trends).some((points) => points.length >= 2);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="insights-bean">Bean</Label>
        <Select value={activeBean} onValueChange={setSelectedBean}>
          <SelectTrigger id="insights-bean" className="h-11 w-full bg-card sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {beans.map((bean) => (
              <SelectItem key={bean.name} value={bean.name}>
                {bean.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Scored" value={`${insights.scoredCount} of ${insights.shotCount}`} />
        <StatTile
          label="Avg score"
          value={averageScore === null ? "—" : `${averageScore.toFixed(1)} / 10`}
        />
        <StatTile label="Avg ratio" value={formatRatio(insights.averageRatio)} />
      </div>

      {insights.scoredCount > trends.score.length && (
        <p className="text-xs text-muted-foreground">
          Undated scores count toward the average but are excluded from comparisons and charts.
        </p>
      )}

      {insights.latest && (
        <RecipeComparison
          latest={insights.latest}
          bestEarlier={insights.bestEarlier}
          targetRatio={targetRatio}
        />
      )}

      {!hasComparison ? (
        <div className="rounded-xl border border-dashed border-input bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Trends need two dated shots with the same metric recorded.
        </div>
      ) : (
        <>
          <ChartCard
            title="Shot trends"
            caption="One dot per recorded value, oldest to newest. Dashed lines average up to three consecutive values."
          >
            <div className="grid gap-6 md:grid-cols-2">
              <TrendChart
                title="Score"
                points={trends.score}
                color="var(--success)"
                format={(value) => String(Math.round(value * 10) / 10)}
                showRolling
                domain={[...SCORE_DOMAIN]}
              />
              <TrendChart
                title="Brew ratio"
                points={trends.ratio}
                color="var(--chart-1)"
                format={(value) => value.toFixed(2)}
                showRolling
              />
              <TrendChart
                title="Brew time (s)"
                points={trends.brewTime}
                color="var(--chart-1)"
                format={(value) => value.toFixed(0)}
              />
              <TrendChart
                title="Grind size"
                points={trends.grind}
                color="var(--chart-1)"
                format={(value) => String(Math.round(value * 100) / 100)}
              />
            </div>
          </ChartCard>

          {ratioVsScore.length >= 2 && (
            <ChartCard
              title="Brew ratio vs. score"
              caption={`${ratioVsScore.length} scored shots with a ratio. Your target is ${formatRatio(targetRatio)}.`}
            >
              <RatioScoreScatter points={ratioVsScore} targetRatio={targetRatio} />
            </ChartCard>
          )}
        </>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-2.5 shadow-xs sm:p-3.5">
      <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="tnum mt-1 text-base font-bold tracking-tight sm:text-xl">
        {value}
      </p>
    </div>
  );
}
