"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { TargetRatioPopover } from "@/components/TargetRatioPopover";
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
import { BeanOverview } from "./BeanOverview";
import { ChartCard, SCORE_DOMAIN } from "./chart-theme";
import { RatioScoreScatter } from "./RatioScoreScatter";
import { RecipeComparison } from "./RecipeComparison";
import { TrendChart } from "./TrendChart";

const ALL_BEANS = "__all__";

function beanQuery(bean: string): string {
  return `?bean=${encodeURIComponent(bean)}`;
}

interface InsightsViewProps {
  entries: LogEntry[];
  beans: Bean[];
  /** The bean from `?bean=`; missing, `__all__` or unknown opens "All beans" (or the only bean). */
  initialBean?: string;
}

export function InsightsView({ entries, beans, initialBean }: InsightsViewProps) {
  const router = useRouter();
  const hasOverview = beans.length > 1;
  const [selectedBean, setSelectedBean] = useState(initialBean ?? ALL_BEANS);
  // A link to /insights from /insights keeps this component mounted, so follow `?bean=` when it changes.
  const [urlBean, setUrlBean] = useState(initialBean);
  if (initialBean !== urlBean) {
    setUrlBean(initialBean);
    setSelectedBean(initialBean ?? ALL_BEANS);
  }
  const [targetRatio] = useTargetRatio();
  const activeBean = useMemo(() => {
    const match = selectedBean === ALL_BEANS ? null : findBean(beans, selectedBean);
    if (match) return match.name;
    return hasOverview ? ALL_BEANS : beans[0]?.name ?? "";
  }, [beans, selectedBean, hasOverview]);
  const shotCounts = useMemo(
    () => new Map(beans.map((bean) => [bean.name, entriesForBean(entries, bean.name).length])),
    [beans, entries],
  );

  function chooseBean(bean: string) {
    setSelectedBean(bean);
    router.replace(`/insights${bean === ALL_BEANS ? "" : beanQuery(bean)}`, { scroll: false });
  }

  function openBean(bean: string) {
    chooseBean(bean);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="w-full space-y-2 sm:w-72">
          <Label htmlFor="insights-bean">Bean</Label>
          <Select value={activeBean} onValueChange={chooseBean}>
            <SelectTrigger id="insights-bean" className="h-11 w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {hasOverview && <SelectItem value={ALL_BEANS}>All beans</SelectItem>}
              {beans.map((bean) => (
                <SelectItem key={bean.name} value={bean.name}>
                  {bean.name} ({shotCounts.get(bean.name) ?? 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <Link
            href={`/history${activeBean === ALL_BEANS ? "" : beanQuery(activeBean)}`}
            className="flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            View in History
            <ArrowRight className="size-3.5" />
          </Link>
          <TargetRatioPopover triggerLabel={`Target ${formatRatio(targetRatio)}`} />
        </div>
      </div>

      {activeBean === ALL_BEANS ? (
        <BeanOverview entries={entries} onOpenBean={openBean} />
      ) : (
        <BeanDetail entries={entries} bean={activeBean} targetRatio={targetRatio} />
      )}
    </div>
  );
}

function BeanDetail({
  entries,
  bean,
  targetRatio,
}: {
  entries: LogEntry[];
  bean: string;
  targetRatio: number;
}) {
  const insights = useMemo(
    () => beanInsights(entriesForBean(entries, bean).map((entry) => entry.shot)),
    [entries, bean],
  );
  const { averageScore, trends, ratioVsScore } = insights;
  const hasComparison = Object.values(trends).some((points) => points.length >= 2);

  return (
    <>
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
                referenceValue={targetRatio}
                referenceLabel={`target ${formatRatio(targetRatio)}`}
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
                emptyNote="Grind trends need two dated shots with a numeric grind size."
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
    </>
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
