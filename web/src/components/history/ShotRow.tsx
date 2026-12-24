import Link from "next/link";
import { roastAgeLabel, displayDate } from "@/lib/format";
import type { LogEntry } from "@/lib/shotLog";
import { rememberList } from "./historyReturn";

export function ShotRow({ shot, previousShot, color }: LogEntry & { color: string }) {
  const previous = previousShot?.grind_size;
  const content = (
    <>
      <span className="self-stretch" style={{ background: color }} />
      <span className="min-w-0">
        <strong className="block truncate text-base font-semibold">
          {shot.bean_name || "Unknown bean"}
        </strong>
        <span className="block truncate text-sm text-muted-foreground">
          {shot.dose ?? "—"} → {shot.yield ?? "—"} g, {shot.brew_time ?? "—"} s, grind{" "}
          {shot.grind_size || "—"}
          {previous && previous !== shot.grind_size ? " (was " + previous + ")" : ""}
        </span>
      </span>
      <span className="hidden truncate md:block">{shot.tasting_notes}</span>
      <span className="hidden text-muted-foreground md:block">
        {roastAgeLabel(shot.roast_date, shot.date) ?? "—"}
      </span>
      <span className="text-center text-[28px] leading-none font-[750] [font-stretch:80%]">
        {shot.rating ?? (
          <>
            —<small className="block text-xs font-medium">Not scored</small>
          </>
        )}
      </span>
    </>
  );
  const style =
    "grid min-h-16 grid-cols-[8px_1fr_auto] items-center gap-3 border-b border-background bg-card pr-5 hover:bg-muted md:grid-cols-[8px_2fr_1fr_8rem_4rem]";
  if (shot.id === null) return <div className={style}>{content}</div>;
  return (
    <Link
      className={style}
      href={"/history/" + shot.id}
      title={displayDate(shot.date)}
      onClick={() => rememberList(shot.id!)}
    >
      {content}
    </Link>
  );
}
