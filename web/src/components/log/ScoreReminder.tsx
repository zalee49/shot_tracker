import { useState } from "react";
import { rateShot } from "@/actions/shots";
import { displayDate } from "@/lib/format";
import { unscored } from "@/lib/result";
import type { Shot } from "@/lib/shots";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "../ui/dialog";
import { Textarea } from "../ui/textarea";
import { TastingNoteChips } from "../shot/fields";
import { ScorePicker } from "./ScorePicker";

export function ScoreReminder({ shots, today }: { shots: Shot[]; today: string }) {
  const recent = unscored(shots, today);
  if (!recent.length) return null;
  return <Reminder key={recent[0].id} shot={recent[0]} count={recent.length} today={today} />;
}

function Reminder({ shot, count, today }: { shot: Shot; count: number; today: string }) {
  const [rating, score] = useState<number | null>(null);
  const [notes, edit] = useState(shot.tasting_notes);
  const [error, report] = useState("");
  const [busy, pending] = useState(false);
  async function submit() {
    if (!rating || busy) return;
    pending(true);
    try {
      const result = await rateShot(shot.id!, rating, notes);
      if (!result.ok) report(result.error ?? "Score not saved.");
    } catch {
      report("Score unconfirmed. Check History before trying again.");
    } finally {
      pending(false);
    }
  }
  return (
    <Dialog>
      <DialogTrigger className="mb-3 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm font-medium">
        {shot.bean_name || "Shot"} from {shot.date === today ? "today" : displayDate(shot.date)}{" "}
        isn’t scored{count > 1 ? " (" + count + " unscored)" : ""} · <u>Score now</u>
      </DialogTrigger>
      <DialogContent className="max-h-[94dvh] overflow-auto">
        <DialogTitle id="rating-title">Score {shot.bean_name}</DialogTitle>
        <DialogDescription>
          {displayDate(shot.date)} · {shot.yield ?? "—"} g in {shot.brew_time ?? "—"} s
        </DialogDescription>
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <ScorePicker id="rating" labelledBy="rating-title" value={rating} onChange={score} />
          <TastingNoteChips notes={notes} onChange={edit} />
          <Textarea
            aria-label="Tasting notes"
            value={notes}
            onChange={(e) => edit(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <button className="action" disabled={!rating || busy} onClick={submit}>
            {busy ? "Saving…" : rating ? "Save score" : "Choose a score"}
          </button>
        </fieldset>
      </DialogContent>
    </Dialog>
  );
}
