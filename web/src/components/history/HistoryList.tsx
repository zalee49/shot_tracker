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
import { entriesForBean, findBean, type Bean, type LogEntry } from "@/lib/shotLog";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { ShotCard } from "./ShotCard";

const ALL_BEANS = "__all__";
const SEARCH_FIELDS = ["bean_name", "roaster", "origin", "tasting_notes"] as const;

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

  const filteredEntries = useMemo(() => {
    let filtered = entries;
    if (activeBeanFilter !== ALL_BEANS) {
      filtered = entriesForBean(filtered, activeBeanFilter);
    }
    const query = search.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter(({ shot }) =>
        SEARCH_FIELDS.some((field) => shot[field].toLowerCase().includes(query)),
      );
    }
    return filtered;
  }, [entries, search, activeBeanFilter]);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search beans, roasters, origins, or notes"
            className="h-11 bg-card pl-9"
            aria-label="Search history"
          />
        </div>
        <Select value={activeBeanFilter} onValueChange={setBeanFilter}>
          <SelectTrigger
            className="h-11 w-full bg-card sm:w-48"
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
      </div>

      <p className="tnum mb-3 mt-2.5 text-xs text-muted-foreground">
        Showing {filteredEntries.length} of {entries.length} shots
      </p>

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
