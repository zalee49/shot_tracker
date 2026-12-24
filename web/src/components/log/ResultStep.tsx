import Link from "next/link";
import { changesSince, resultText } from "@/lib/result";
import { scoreText } from "@/lib/format";
import { beanQuery } from "@/lib/shotLog";
import type { Shot } from "@/lib/shots";

export interface Result {
  shot: Shot;
  prior: Shot[];
}

export function ResultStep({
  result: { shot, prior },
  another,
  color,
}: {
  result: Result;
  another: () => void;
  color: string;
}) {
  const changes = changesSince(shot, prior[0]);
  return (
    <section aria-live="polite" className="space-y-5">
      <header className="bean-head" style={{ background: color }}>
        {shot.bean_name} · Shot logged
        <h1 className="page-title mt-2">
          {shot.rating === null ? "Not scored yet" : scoreText(shot.rating)}
        </h1>
      </header>
      <h2>{resultText(shot, prior)}</h2>
      <div className="rounded-2xl bg-card p-5">
        <strong>
          {shot.dose} g → {shot.yield} g in {shot.brew_time} s
        </strong>
        {prior.length > 0 && (
          <p className="mt-2 text-muted-foreground">
            Since your last shot · {changes.join(", ") || "No change in comparable values"}
          </p>
        )}
      </div>
      <button className="action" onClick={another}>
        Pull another
      </button>
      <Link
        className="block min-h-11 text-center font-semibold underline"
        href={"/history" + beanQuery(shot.bean_name)}
      >
        View in History
      </Link>
    </section>
  );
}
