"use client";
import { useContext } from "react";
import { TabState } from "../nav/TabState";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { blankColor } from "@/lib/beanColors";
import {
  groupHistoryByDate,
  historyFilters,
  historySearch,
  historySorts,
  parseHistoryQuery,
  selectHistory,
  type HistoryQuery,
  type HistoryFilter,
  type HistorySort,
} from "@/lib/history";
import { usePendingDeletes } from "@/lib/pendingDeletes";
import { buildShotLog, findBean } from "@/lib/shotLog";
import type { Shot } from "@/lib/shots";
import { useToday } from "@/lib/useToday";
import { Input } from "../ui/input";
import { ShotRow } from "./ShotRow";
import { restoreList } from "./historyReturn";

export function HistoryList({ shots }: { shots: Shot[] }) {
  const pending = usePendingDeletes();
  const { entries, beans } = buildShotLog(shots.filter((s) => !pending.has(s.id ?? -1)));
  const today = useToday();
  const params = useSearchParams();
  const { setHistoryPath } = useContext(TabState);
  useEffect(() => {
    setHistoryPath("/history" + (params.size ? "?" + params : ""));
  }, [params, setHistoryPath]);
  const [open, toggle] = useState(false);
  const [query, setQuery] = useState(() => parseHistoryQuery(new URLSearchParams(params)));
  const { search, filters, sort } = query;
  const bean = findBean(beans, query.bean ?? "")?.name ?? null;
  const filtered = selectHistory(entries, { ...query, bean });
  const groups =
    sort === "Newest" || sort === "Oldest"
      ? groupHistoryByDate(filtered, today)
      : [{ label: sort, entries: filtered }];
  useEffect(() => {
    if (today) {
      const frame = requestAnimationFrame(restoreList);
      return () => cancelAnimationFrame(frame);
    }
  }, [today]);
  function update(patch: Partial<HistoryQuery>) {
    const next = { ...query, bean, ...patch };
    setQuery(next);
    const path = "/history" + historySearch(next);
    window.history.replaceState(null, "", path);
  }
  function filter(f: HistoryFilter) {
    update({ filters: filters.includes(f) ? filters.filter((x) => x !== f) : [...filters, f] });
  }
  const chips = [
    ...(search ? [{ label: "“" + search + "”", remove: () => update({ search: "" }) }] : []),
    ...(bean ? [{ label: bean, remove: () => update({ bean: null }) }] : []),
    ...filters.map((f) => ({ label: f, remove: () => filter(f) })),
    ...(sort !== "Newest" ? [{ label: sort, remove: () => update({ sort: "Newest" }) }] : []),
  ];
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="page-title text-[34px]">History</h1>
        <button className="font-semibold" aria-expanded={open} onClick={() => toggle(!open)}>
          Search and filter
        </button>
      </div>
      {open && (
        <div className="my-3 grid grid-cols-2 gap-2">
          <Input
            type="search"
            className="col-span-2 bg-card"
            aria-label="Search shots"
            placeholder="Bean, notes, grind or date"
            value={search}
            onChange={(e) => update({ search: e.target.value })}
          />
          <select
            className="rounded-xl border border-input bg-card px-2"
            aria-label="Bean"
            value={bean ?? ""}
            onChange={(e) => update({ bean: e.target.value || null })}
          >
            <option value="">All beans</option>
            {beans.map((b) => (
              <option key={b.name}>{b.name}</option>
            ))}
          </select>
          <select
            className="rounded-xl border border-input bg-card px-2"
            aria-label="Sort"
            value={sort}
            onChange={(e) => update({ sort: e.target.value as HistorySort })}
          >
            {historySorts.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {historyFilters.map((f) => (
            <button
              key={f}
              className="rounded-full border border-input bg-card aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              aria-pressed={filters.includes(f)}
              onClick={() => filter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      )}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 py-2">
          {chips.map(({ label, remove }, i) => (
            <button
              key={i}
              className="max-w-full truncate rounded-full bg-primary px-3 text-primary-foreground"
              onClick={remove}
            >
              {label} ×
            </button>
          ))}
        </div>
      )}
      {!filtered.length ? (
        <div className="mt-5 rounded-xl bg-card p-5">
          <p>No shots match {chips.map((c) => c.label).join(", ") || "this view"}.</p>
          <button
            className="underline"
            onClick={() => update(parseHistoryQuery(new URLSearchParams()))}
          >
            Clear filters
          </button>
        </div>
      ) : (
        groups.map(({ label, entries }, i) => {
          const best = Math.max(...entries.map((e) => e.shot.rating ?? 0));
          return (
            <section key={i} className="-mx-5 md:mx-0">
              <h2 className="sticky top-0 z-10 flex justify-between bg-background px-5 pt-4 pb-2 text-[15px] font-semibold md:top-16">
                {label}
                <span className="font-normal text-muted-foreground">
                  {entries.length} {entries.length === 1 ? "shot" : "shots"}
                  {best ? ", best " + best : ""}
                </span>
              </h2>
              {entries.map((entry, index) => (
                <ShotRow
                  key={entry.shot.id ?? "missing" + index}
                  {...entry}
                  color={findBean(beans, entry.shot.bean_name)?.color ?? blankColor}
                />
              ))}
            </section>
          );
        })
      )}
    </>
  );
}
