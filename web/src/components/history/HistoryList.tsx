"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  historyFilters,
  historySorts,
  selectHistory,
  type HistoryFilter,
  type HistorySort,
} from "@/lib/history";
import { formatRatio } from "@/lib/coaching";
import { findBean, type Bean, type LogEntry } from "@/lib/shotLog";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { ShotCard } from "./ShotCard";

const ALL_BEANS = "__all__";

interface HistoryListProps {
  entries: LogEntry[];
  beans: Bean[];
}

export function HistoryList({ entries, beans }: HistoryListProps) {
  const [search, setSearch] = useState("");
  const [beanFilter, setBeanFilter] = useState(ALL_BEANS);
  const [targetRatio] = useTargetRatio();
  const activeBeanFilter = useMemo(() => {
    if (beanFilter === ALL_BEANS) return ALL_BEANS;
    return findBean(beans, beanFilter)?.name ?? ALL_BEANS;
  }, [beans, beanFilter]);

  const [filters, setFilters] = useState<HistoryFilter[]>([]);
  const [sort, setSort] = useState<HistorySort>("Last logged");
  const filteredEntries = useMemo(
    () => selectHistory(entries, {
      bean: activeBeanFilter === ALL_BEANS ? null : activeBeanFilter,
      search, filters, sort, targetRatio,
    }),
    [entries, activeBeanFilter, search, filters, sort, targetRatio],
  );
  const scores = filteredEntries.flatMap(({ shot }) => shot.rating === null ? [] : [shot.rating]);
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;

  function reset() {
    setSearch("");
    setBeanFilter(ALL_BEANS);
    setFilters([]);
    setSort("Last logged");
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_12rem_10rem]">
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search beans, notes, grind, origin…"
            className="h-11 bg-card pl-9"
            aria-label="Search history"
          />
        </div>
        <Select value={activeBeanFilter} onValueChange={setBeanFilter}>
          <SelectTrigger
            className="w-full bg-card data-[size=default]:h-11"
            aria-label="Filter by bean"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_BEANS}>All beans</SelectItem>
            {beans.map((bean) => (
              <SelectItem key={bean.name} value={bean.name}>
                {bean.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => setSort(value as HistorySort)}>
          <SelectTrigger className="w-full bg-card data-[size=default]:h-11" aria-label="Sort shots">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {historySorts.map((option) => (
              <SelectItem key={option} value={option}>{option}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {historyFilters.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={filters.includes(filter)}
            onClick={() => setFilters((current) => current.includes(filter)
              ? current.filter((value) => value !== filter)
              : [...current, filter])}
            className="rounded-full border bg-card px-2.5 py-2 text-xs font-medium hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {filter}
          </button>
        ))}
        {(search || filters.length > 0 || activeBeanFilter !== ALL_BEANS || sort !== "Last logged") && (
          <button type="button" onClick={reset} className="px-2 py-2 text-xs font-semibold text-primary hover:underline">
            Reset
          </button>
        )}
      </div>

      <div className="tnum my-4 flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
        <p role="status">
          {filteredEntries.length} of {entries.length} shots
          {average !== null && ` · Avg ${average.toFixed(1)}/10 (${scores.length} scored)`}
        </p>
        <p>Target {formatRatio(targetRatio)}</p>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-input bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No shots match those filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map(({ shot, previousShot }, index) => (
            <ShotCard
              key={shot.id ?? `row-${index}`}
              shot={shot}
              previousShot={previousShot}
              targetRatio={targetRatio}
            />
          ))}
        </div>
      )}
    </div>
  );
}
