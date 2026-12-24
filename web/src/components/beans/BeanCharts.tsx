import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { brewRatio, formatRatio } from "@/lib/coaching";
import { scoreText, displayDate, roastAgeLabel } from "@/lib/format";
import { dimensionPoints, type Conclusion, type Dimension } from "@/lib/insights";
import type { Shot } from "@/lib/shots";

export function Recipe({ shot }: { shot: Shot }) {
  return (
    <div>
      <p>
        {shot.dose ?? "—"} g in, {shot.yield ?? "—"} g out, {shot.brew_time ?? "—"} s
      </p>
      <p className="text-muted-foreground">
        {formatRatio(brewRatio(shot.yield, shot.dose))} · Grind {shot.grind_size || "—"} ·{" "}
        {shot.temperature ?? "—"} °C
      </p>
    </div>
  );
}

const labels = { ratio: "Ratio", time: "Time", grind: "Grind", roastAge: "Roast age" };
function tick(dimension: Dimension, value: number) {
  if (dimension === "ratio") return formatRatio(value);
  return (
    Number(value.toFixed(2)) +
    (dimension === "time" ? " s" : dimension === "roastAge" ? " days" : "")
  );
}

export function BeanCharts({
  shots,
  color,
  best,
  conclusion,
}: {
  shots: Shot[];
  color: string;
  best?: Shot;
  conclusion: Conclusion;
}) {
  const pattern = conclusion.kind === "pattern" ? conclusion : null;
  const [dimension, setDimension] = useState<Dimension>(pattern?.dimension ?? "ratio");
  const [index, select] = useState(0);
  const selected = shots[index] ?? shots[0];
  const points = dimensionPoints(shots, dimension);
  const values = points.map((p) => p.x);
  const min = Math.min(...values),
    max = Math.max(...values);
  const x = (value: number) => (min === max ? 50 : (100 * (value - min)) / (max - min));
  const y = (score: number) => (100 * (10 - score)) / 9;
  const bars = [...shots].reverse();
  const barList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = barList.current;
    const active = list?.querySelector("button[aria-pressed=true]");
    if (!list || !active) return;
    const bounds = list.getBoundingClientRect();
    const bar = active.getBoundingClientRect();
    if (bar.right > bounds.right) list.scrollLeft += bar.right - bounds.right;
    if (bar.left < bounds.left) list.scrollLeft -= bounds.left - bar.left;
  }, [selected]);

  // Close points can share a tap target. Pick the nearest center and cycle exact ties.
  function pickPoint(event: React.MouseEvent<HTMLButtonElement>, index: number) {
    if (!event.detail) {
      select(shots.indexOf(points[index].shot));
      return;
    }
    const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
    function distance(point: (typeof points)[number]) {
      return Math.hypot(
        bounds.left + (bounds.width * x(point.x)) / 100 - event.clientX,
        bounds.top + (bounds.height * y(point.score)) / 100 - event.clientY,
      );
    }
    const nearest = points.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
    const matches = points.filter((p) => p.x === nearest.x && p.score === nearest.score);
    const next = (matches.findIndex((p) => p.shot === selected) + 1) % matches.length;
    select(shots.indexOf(matches[next].shot));
  }
  function arrows(event: React.KeyboardEvent, options: Shot[], shot: Shot) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const next = (options.indexOf(shot) + step + options.length) % options.length;
    select(shots.indexOf(options[next]));
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  }
  const ordered = points.sort((a, b) => a.x - b.x || a.score - b.score).map((p) => p.shot);
  const highlight = pattern?.dimension === dimension ? x(pattern.split) : null;
  return (
    <section className="min-w-0 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl">Score by</h2>
        <select
          aria-label="Score by"
          className="rounded-xl border border-input bg-card px-3 font-semibold"
          value={dimension}
          onChange={(e) => setDimension(e.target.value as Dimension)}
        >
          {Object.entries(labels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {points.length ? (
        <div className="pt-3 pr-6 pb-7 pl-12">
          <div className="relative h-44" role="group" aria-label={"Score by " + labels[dimension]}>
            {highlight !== null && pattern && (
              <span
                className="absolute inset-y-0 opacity-25"
                style={{
                  background: color,
                  ...(pattern.better === "high"
                    ? { left: highlight + "%", right: 0 }
                    : { right: 100 - highlight + "%", left: 0 }),
                }}
              />
            )}
            {[1, 4, 7, 10].map((score) => (
              <div
                key={score}
                className="absolute w-full border-t border-border"
                style={{ top: y(score) + "%" }}
              >
                <span className="absolute -left-10 -translate-y-1/2 text-sm text-muted-foreground">
                  {score}
                </span>
              </div>
            ))}
            {points.map(({ shot, x: value, score }, i) => {
              const active = selected === shot;
              return (
                <button
                  key={i}
                  className="absolute -mt-[22px] -ml-[22px] grid size-11 place-items-center rounded-full focus-visible:z-20"
                  style={{ left: x(value) + "%", top: y(score) + "%" }}
                  aria-label={
                    displayDate(shot.date) + ", " + tick(dimension, value) + ", " + scoreText(score)
                  }
                  aria-pressed={active}
                  onClick={(event) => pickPoint(event, i)}
                  onKeyDown={(e) => arrows(e, ordered, shot)}
                >
                  <span
                    className={
                      "relative z-10 rounded-full bg-foreground " +
                      (best === shot ? "size-4 " : "size-3 ") +
                      (active ? "outline-2 outline-offset-4 outline-foreground" : "")
                    }
                  />
                </button>
              );
            })}
            <div
              className={
                "absolute inset-x-0 -bottom-9 flex text-sm text-muted-foreground " +
                (min === max ? "justify-center" : "justify-between")
              }
            >
              <span>{tick(dimension, min)}</span>
              {min !== max && <span>{tick(dimension, max)}</span>}
            </div>
          </div>
        </div>
      ) : (
        <p>No scored shots with a recorded {labels[dimension].toLowerCase()} yet.</p>
      )}
      <h3 className="pt-2 font-bold">
        Shot by shot <span className="font-normal text-muted-foreground">· Oldest first</span>
      </h3>
      <div
        ref={barList}
        className="flex overflow-x-auto pb-2"
        role="group"
        aria-label="Shot scores"
      >
        {bars.map((shot, i) => (
          <button
            key={i}
            className="flex h-28 min-w-11 flex-1 items-end border-b-2 border-transparent px-1 pb-1 aria-pressed:border-foreground"
            aria-pressed={selected === shot}
            aria-label={displayDate(shot.date) + ", " + scoreText(shot.rating)}
            onClick={() => select(shots.indexOf(shot))}
            onKeyDown={(e) => arrows(e, bars, shot)}
          >
            <span
              className="mx-auto w-full max-w-16 rounded-t-md text-sm font-bold"
              style={{
                height: Math.max(22, (shot.rating ?? 0) * 10),
                background: shot === best ? "var(--primary)" : color,
                color: shot === best ? "var(--primary-foreground)" : "#17191c",
              }}
            >
              {shot.rating ?? "—"}
            </span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="rounded-2xl bg-card px-4 pt-3 pb-1">
        <strong>
          {displayDate(selected.date)} · {scoreText(selected.rating)}
          {selected === best ? " · Best" : ""}
        </strong>
        <Recipe shot={selected} />
        <p className="text-muted-foreground">{roastAgeLabel(selected.roast_date, selected.date)}</p>
        {selected.tasting_notes && <p className="mt-2 break-words">{selected.tasting_notes}</p>}
        {selected.id !== null && (
          <Link
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            href={"/history/" + selected.id}
          >
            Open shot
          </Link>
        )}
      </div>
    </section>
  );
}
