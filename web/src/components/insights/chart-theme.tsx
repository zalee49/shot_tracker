"use client";

import { RECIPE_LIMITS } from "@/lib/constants";
import type { ShotContext } from "@/lib/insights";

export const SCORE_DOMAIN = [RECIPE_LIMITS.rating.min, RECIPE_LIMITS.rating.max] as const;

export const AXIS_TICK = {
  fill: "var(--muted-foreground)",
  fontSize: 11,
} as const;

export const GRID_PROPS = {
  stroke: "var(--border)",
  strokeDasharray: "0",
  vertical: false,
} as const;

export function formatChartDate(ms: number): string {
  const date = new Date(ms);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function shotAxisProps() {
  return {
    dataKey: "dateMs",
    type: "category" as const,
    tickFormatter: formatChartDate,
    tick: AXIS_TICK,
    tickLine: false,
    axisLine: false,
    tickMargin: 8,
    minTickGap: 32,
  };
}

/** "18g → 36g · 28s · Grind 11", leaving out whatever was not recorded; "" when nothing was. */
export function recipeSummary(
  dose: number | null,
  yieldG: number | null,
  brewTime: number | null,
  grindSize: string,
): string {
  const parts: string[] = [];
  if (dose !== null && yieldG !== null) parts.push(`${dose}g → ${yieldG}g`);
  else if (dose !== null) parts.push(`${dose}g in`);
  else if (yieldG !== null) parts.push(`${yieldG}g out`);
  if (brewTime !== null) parts.push(`${brewTime}s`);
  if (grindSize) parts.push(`Grind ${grindSize}`);
  return parts.join(" · ");
}

const TOOLTIP_NOTE_LENGTH = 60;

function truncateNote(note: string): string {
  return note.length > TOOLTIP_NOTE_LENGTH
    ? `${note.slice(0, TOOLTIP_NOTE_LENGTH).trimEnd()}…`
    : note;
}

interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

export function ChartTooltipCard({
  title,
  rows,
  context,
}: {
  title: string;
  rows: TooltipRow[];
  /** The shot behind the point; its recipe and tasting notes go under the rows. */
  context?: ShotContext;
}) {
  const recipe = context
    ? recipeSummary(context.dose, context.yield, context.brewTime, context.grindSize)
    : "";
  const note = context?.tastingNotes ? truncateNote(context.tastingNotes) : "";

  return (
    <div className="max-w-64 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-popover-foreground">{title}</p>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-1.5 py-0.5">
          {row.color && (
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: row.color }}
            />
          )}
          <span className="text-muted-foreground">{row.label}</span>
          <span className="tnum ml-auto pl-3 font-medium text-popover-foreground">
            {row.value}
          </span>
        </div>
      ))}
      {(recipe || note) && (
        <div className="mt-1 space-y-0.5 border-t border-border pt-1">
          {recipe && <p className="tnum text-popover-foreground">{recipe}</p>}
          {note && <p className="break-words italic text-muted-foreground">“{note}”</p>}
        </div>
      )}
    </div>
  );
}

export function ChartCard({
  title,
  caption,
  children,
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mb-3 mt-0.5 text-xs text-muted-foreground">{caption}</p>
      {children}
    </section>
  );
}
