"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/insights";
import {
  AXIS_TICK,
  ChartTooltipCard,
  GRID_PROPS,
  formatChartDate,
  shotAxisProps,
} from "./chart-theme";

interface TrendChartProps {
  title: string;
  points: TrendPoint[];
  color: string;
  format: (value: number) => string;
  showRolling?: boolean;
  domain?: [number, number];
  /** Draws a dashed horizontal line at this value, such as the target ratio. */
  referenceValue?: number;
  referenceLabel?: string;
  /** Shown under the title when there are too few points to chart; without it nothing renders. */
  emptyNote?: string;
}

export function TrendChart({
  title,
  points,
  color,
  format,
  showRolling = false,
  domain,
  referenceValue,
  referenceLabel,
  emptyNote,
}: TrendChartProps) {
  if (points.length < 2) {
    if (!emptyNote) return null;
    return (
      <div className="flex flex-col">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        <p className="mt-2 flex min-h-24 flex-1 items-center justify-center rounded-lg border border-dashed border-input px-4 text-center text-xs text-muted-foreground">
          {emptyNote}
        </p>
      </div>
    );
  }
  const hasRolling = showRolling && points.some((point) => point.rolling !== undefined);

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={170}>
        <LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -4 }}>
          <CartesianGrid {...GRID_PROPS} />
          <XAxis {...shotAxisProps()} />
          <YAxis
            domain={domain ?? ["auto", "auto"]}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={42}
            tickFormatter={(value: number) => format(value)}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as TrendPoint;
              const rows = [{ label: title, value: format(point.value), color }];
              if (hasRolling && point.rolling !== undefined) {
                rows.push({
                  label: "Rolling avg",
                  value: format(point.rolling),
                  color: "var(--muted-foreground)",
                });
              }
              return (
                <ChartTooltipCard
                  title={formatChartDate(point.dateMs)}
                  rows={rows}
                  context={point.context}
                />
              );
            }}
          />
          {referenceValue !== undefined && (
            <ReferenceLine
              y={referenceValue}
              ifOverflow="extendDomain"
              stroke="var(--muted-foreground)"
              strokeDasharray="4 3"
              label={referenceLabel ? {
                value: referenceLabel,
                position: "insideTopRight",
                fill: "var(--muted-foreground)",
                fontSize: 10,
              } : undefined}
            />
          )}
          {hasRolling && (
            <Line
              dataKey="rolling"
              stroke="var(--muted-foreground)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              strokeOpacity={0.85}
              dot={false}
              isAnimationActive={false}
            />
          )}
          <Line
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 3, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
