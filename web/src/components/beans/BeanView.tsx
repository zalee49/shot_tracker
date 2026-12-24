"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useContext, useEffect } from "react";
import { bestShot } from "@/lib/best";
import { scoreText } from "@/lib/format";
import { beanConclusion, conclusionText } from "@/lib/insights";
import { usePendingDeletes } from "@/lib/pendingDeletes";
import { beanQuery, buildShotLog, entriesForBean, findBean } from "@/lib/shotLog";
import type { Shot } from "@/lib/shots";
import { TabState } from "../nav/TabState";
import { EmptyState } from "../StatusBanners";
import { BeanPicker } from "./BeanPicker";
import { BeanCharts, Recipe } from "./BeanCharts";

export function BeanView({ shots }: { shots: Shot[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const hidden = usePendingDeletes();
  const { beans, entries } = buildShotLog(shots.filter((s) => !hidden.has(s.id ?? -1)));
  const bean = findBean(beans, params.get("bean") ?? "") ?? beans[0];
  const { setLogPath } = useContext(TabState);
  const path = bean ? "/" + beanQuery(bean.name) : "/";
  useEffect(() => {
    setLogPath(path);
    return () => setLogPath("/");
  }, [path, setLogPath]);
  if (!bean) return <EmptyState>Log your first bean to see its recipe here.</EmptyState>;
  const history = entriesForBean(entries, bean.name).map((e) => e.shot);
  const best = bestShot(history);
  const recipe = best?.shot ?? bean.latestShot;
  const conclusion = beanConclusion(history);
  const text = conclusionText(conclusion);
  return (
    <>
      <BeanPicker
        current={bean}
        beans={beans}
        entries={entries}
        choose={(next) => {
          if (next) router.replace("/beans" + beanQuery(next.name), { scroll: false });
          else router.push("/?new=1");
        }}
      >
        {history.length} {history.length === 1 ? "shot" : "shots"} ·{" "}
        {history.filter((s) => s.rating !== null).length} scored
      </BeanPicker>
      <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr] lg:gap-9">
        <div className="space-y-4">
          <h2 className="text-balance">{text.title}</h2>
          <p>{text.detail}</p>
          <section className="space-y-2 rounded-2xl bg-card px-4 pt-4 pb-1">
            <div className="flex justify-between text-lg font-bold">
              <h3>{best ? "Recipe to beat" : "Latest recipe"}</h3>
              {scoreText(recipe.rating)}
            </div>
            <Recipe shot={recipe} />
            {recipe.id !== null && (
              <Link
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                href={"/?from=" + recipe.id}
              >
                Use this recipe
              </Link>
            )}
          </section>
        </div>
        <BeanCharts
          key={bean.name}
          shots={history}
          color={bean.color}
          best={best?.shot}
          conclusion={conclusion}
        />
      </div>
    </>
  );
}
