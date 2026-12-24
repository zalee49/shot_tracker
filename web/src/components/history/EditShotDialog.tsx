"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  BeanDetailInputs,
  FIELD_IDS,
  FieldError,
  NumberField,
  TastingNoteChips,
  invalidProps,
  type ErrorFor,
  type SetField,
} from "@/components/shot/fields";
import { ScorePicker } from "@/components/log/ScorePicker";
import { updateShot } from "@/actions/shots";
import { RECIPE_LIMITS } from "@/lib/constants";
import { displayDate } from "@/lib/format";
import { checkShot, draftFromShot, stepRecipeValue, type ShotField } from "@/lib/intake";
import type { Shot } from "@/lib/shots";

interface EditShotDialogProps {
  shotId: number;
  shot: Shot;
}

export function EditShotDialog({ shotId, shot }: EditShotDialogProps) {
  const [open, setOpen] = useState(false);
  const dirtyRef = useRef(false);
  function close() {
    setOpen(false);
    if (window.history.state?.editing) window.history.back();
  }
  useEffect(() => {
    if (!open) return;
    function onBack() {
      if (!dirtyRef.current || window.confirm("Discard changes?")) setOpen(false);
      else window.history.pushState({ editing: true }, "", location.href);
    }
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [open]);
  const beanName = shot.bean_name || "Unknown bean";
  const dateLabel = displayDate(shot.date);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          dirtyRef.current = false;
          window.history.pushState({ editing: true }, "", location.href);
          setOpen(true);
        } else if (!dirtyRef.current || window.confirm("Discard changes?")) close();
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Edit ${beanName} shot from ${dateLabel}`}
          className="gap-1.5"
        >
          <Pencil className="size-4" />
          Edit shot
        </Button>
      </DialogTrigger>
      <DialogContent
        className="flex h-dvh max-w-full flex-col gap-4 rounded-none py-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-full md:h-auto md:max-h-[90dvh] md:max-w-xl md:rounded-2xl"
        // Focus the dialog, not its first input, so a phone keyboard doesn't open over it.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader className="pr-8">
          <DialogTitle>Edit shot</DialogTitle>
          <DialogDescription>
            {beanName} · {dateLabel}
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts from the stored shot. */}
        <EditShotForm shotId={shotId} shot={shot} dirtyRef={dirtyRef} onSaved={close} />
      </DialogContent>
    </Dialog>
  );
}

interface EditShotFormProps {
  shotId: number;
  shot: Shot;
  dirtyRef: React.RefObject<boolean>;
  onSaved: () => void;
}

function EditShotForm({ shotId, shot, dirtyRef, onSaved }: EditShotFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => draftFromShot(shot));
  const [shotDate, setShotDate] = useState(() => shot.date ?? "");
  const [issues, setIssues] = useState<{ field?: ShotField; message: string }[]>([]);
  useEffect(() => {
    dirtyRef.current =
      shotDate !== (shot.date ?? "") ||
      JSON.stringify(draft) !== JSON.stringify(draftFromShot(shot));
  }, [dirtyRef, shotDate, draft, shot]);
  const errorFor: ErrorFor = (field) => issues.find((i) => i.field === field)?.message;
  const formError = issues.find((i) => !i.field || !FIELD_IDS[i.field])?.message;

  const setField: SetField = (key, value) => {
    setIssues((old) => old.filter((i) => i.field !== key));
    setDraft((current) => ({ ...current, [key]: value }));
  };

  function stepField(field: "dose" | "yield" | "brew_time" | "temperature", delta: 1 | -1) {
    setIssues((old) => old.filter((i) => i.field !== field));
    setDraft((current) => ({
      ...current,
      [field]: stepRecipeValue(current[field], field, delta),
    }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const date = shotDate;
    const checked = checkShot(draft, date);
    if (!checked.ok) {
      setIssues(checked.issues);
      if (checked.field) document.getElementById(FIELD_IDS[checked.field] ?? "")?.focus();
      return;
    }
    setIssues([]);

    startTransition(async () => {
      const result = await updateShot(shotId, draft, date).catch(() => ({
        ok: false,
        field: undefined,
        error: "Update unconfirmed. Reload History to check.",
      }));
      if (!result.ok) {
        setIssues([
          {
            field: result.field,
            message: result.error ?? "Could not update the shot.",
          },
        ]);
        return;
      }
      toast.success("Shot updated.");
      onSaved();
      router.refresh();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="-mx-4 min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-1">
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground">Tasting</h3>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Label id="score-label">Score</Label>
              <span className="tnum rounded-lg bg-accent px-3 py-1 text-lg font-semibold text-primary">
                {draft.rating === null ? "Not scored" : `${draft.rating}/10`}
              </span>
            </div>
            <ScorePicker
              id="score"
              labelledBy="score-label"
              value={draft.rating}
              onChange={(value) => setField("rating", value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tasting-notes">Tasting notes</Label>
            <TastingNoteChips
              notes={draft.tasting_notes}
              onChange={(notes) => setField("tasting_notes", notes)}
            />
            <Textarea
              id="tasting-notes"
              value={draft.tasting_notes}
              onChange={(event) => setField("tasting_notes", event.target.value)}
              placeholder="Sweetness, acidity, body, finish, and flavors"
              rows={3}
              className="min-h-24 resize-y bg-card"
              {...invalidProps("tasting-notes", errorFor("tasting_notes"))}
            />
            <FieldError id="tasting-notes" error={errorFor("tasting_notes")} />
          </div>
        </section>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground">Shot recipe</h3>
          <div className="space-y-2">
            <Label htmlFor="shot-date">Shot date</Label>
            <Input
              id="shot-date"
              type="date"
              value={shotDate}
              onChange={(event) => {
                setIssues([]);
                setShotDate(event.target.value);
              }}
              className="tnum h-11 bg-card"
              {...invalidProps("shot-date", errorFor("date"))}
            />
            <FieldError id="shot-date" error={errorFor("date")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="dose"
              label="Dose (g)"
              name="dose"
              value={draft.dose}
              onChange={(value) => setField("dose", value)}
              onStep={(delta) => stepField("dose", delta)}
              limits={RECIPE_LIMITS.dose}
              error={errorFor("dose")}
            />
            <NumberField
              id="yield"
              label="Yield (g)"
              name="yield"
              value={draft.yield}
              onChange={(value) => setField("yield", value)}
              onStep={(delta) => stepField("yield", delta)}
              limits={RECIPE_LIMITS.yield}
              error={errorFor("yield")}
            />
            <NumberField
              id="brew-time"
              label="Brew time (s)"
              name="brew time"
              value={draft.brew_time}
              onChange={(value) => setField("brew_time", value)}
              onStep={(delta) => stepField("brew_time", delta)}
              limits={RECIPE_LIMITS.brew_time}
              error={errorFor("brew_time")}
            />
            <NumberField
              id="temperature"
              label="Temperature (°C)"
              name="temperature"
              value={draft.temperature}
              onChange={(value) => setField("temperature", value)}
              onStep={(delta) => stepField("temperature", delta)}
              limits={RECIPE_LIMITS.temperature}
              error={errorFor("temperature")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="grind-size">Grind size</Label>
            <Input
              id="grind-size"
              value={draft.grind_size}
              onChange={(event) => setField("grind_size", event.target.value)}
              placeholder="11 or 2.5 turns"
              className="h-11 bg-card"
              {...invalidProps("grind-size", errorFor("grind_size"))}
            />
            <FieldError id="grind-size" error={errorFor("grind_size")} />
          </div>
        </section>
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground">Bean details</h3>
          <BeanDetailInputs fields={draft} setField={setField} errorFor={errorFor} showName />
        </section>
      </div>

      {formError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {formError}
        </p>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isPending}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
