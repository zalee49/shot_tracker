"use client";
import { fromList } from "./historyReturn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import { EditShotDialog } from "./EditShotDialog";
import { changesSince } from "@/lib/result";
import { deleteWithUndo, usePendingDeletes } from "@/lib/pendingDeletes";
import { displayDate, scoreText, roastAgeLabel } from "@/lib/format";
import { brewRatio, formatRatio } from "@/lib/coaching";
import type { LogEntry } from "@/lib/shotLog";

export function ShotDetail({ shot, previousShot, color }: LogEntry & { color: string }) {
  const router = useRouter();
  const pending = usePendingDeletes();
  const id = shot.id!;
  const name = shot.bean_name || "Unknown bean";
  /** Return to the list as it was left, or open History after a direct link. */
  function leave() {
    if (fromList(id)) router.back();
    else router.push("/history");
  }
  const back = (
    <button className="font-semibold" onClick={leave}>
      ← History
    </button>
  );
  if (pending.has(id))
    return (
      <>
        {back}
        <p>Deletion pending</p>
      </>
    );
  const details = [
    ["Roaster", shot.roaster],
    ["Origin", shot.origin],
    ["Roast", shot.roast_level],
    ["Process", shot.process_method],
    ["Roast date", displayDate(shot.roast_date)],
    ["Adjustments", shot.grind_direction],
  ];
  return (
    <article className="space-y-4 break-words">
      <header className="bean-head" style={{ background: color }}>
        {back}
        <h1 className="page-title">{name}</h1>
        <p className="mt-2">
          {displayDate(shot.date)} · {scoreText(shot.rating)}
        </p>
      </header>
      <section className="space-y-2 rounded-2xl bg-card p-4">
        <h2>
          {shot.dose ?? "—"} g → {shot.yield ?? "—"} g in {shot.brew_time ?? "—"} s
        </h2>
        <p>
          {formatRatio(brewRatio(shot.yield, shot.dose))} · Grind {shot.grind_size || "—"} ·{" "}
          {shot.temperature ?? "—"} °C
        </p>
        <p className="text-muted-foreground">
          {previousShot
            ? "Since last shot · " +
              (changesSince(shot, previousShot).join(", ") || "No comparable changes")
            : "First shot of this bean"}
        </p>
      </section>
      <p>{shot.tasting_notes || "No tasting notes"}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        {details.map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="text-muted-foreground">{key}</dt>
            <dd>
              {value || "—"} {key === "Roast date" && roastAgeLabel(shot.roast_date, shot.date)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <EditShotDialog shotId={id} shot={shot} />
        <Button asChild>
          <Link href={"/?from=" + id}>Use this recipe</Link>
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            deleteWithUndo(id, name);
            leave();
          }}
        >
          Delete
        </Button>
      </div>
    </article>
  );
}
