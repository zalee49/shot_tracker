"use client";

import { useEffect, useState, useTransition } from "react";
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
import { AdjustmentChips } from "@/components/log/AdjustmentChips";
import {
  BeanDetailInputs,
  FIELD_IDS,
  FieldError,
  NumberField,
  TastingNoteChips,
  invalidProps,
  type ErrorFor,
  type SetField,
} from "@/components/log/LogShotForm";
import { ScorePicker } from "@/components/log/ScorePicker";
import { updateShot } from "@/actions/shots";
import { RECIPE_LIMITS } from "@/lib/constants";
import { displayDate } from "@/lib/format";
import {
  checkShot,
  draftFromShot,
  stepRecipeValue,
  type ShotField,
} from "@/lib/intake";
import type { Shot } from "@/lib/shots";

interface EditShotDialogProps {
  shotId: number;
  shot: Shot;
}

function todayISO(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function EditShotDialog({ shotId, shot }: EditShotDialogProps) {
  const [open, setOpen] = useState(false);
  const beanName = shot.bean_name || "Unknown bean";
  const dateLabel = displayDate(shot.date);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Edit ${beanName} shot from ${dateLabel}`}
          className="gap-1.5"
        >
          <Pencil className="size-4" />
          Edit shot
        </Button>
      </DialogTrigger>
      <DialogContent
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 sm:max-w-lg"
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
        <EditShotForm shotId={shotId} shot={shot} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

interface EditShotFormProps {
  shotId: number;
  shot: Shot;
  onSaved: () => void;
}

function EditShotForm({ shotId, shot, onSaved }: EditShotFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => draftFromShot(shot));
  const [shotDate, setShotDate] = useState(() => shot.date ?? todayISO());
  const [fieldError, setFieldError] = useState<{ field?: ShotField; message: string } | null>(
    null,
  );

  // Every field with a control is on screen here; anything else shows above the buttons.
  const errorField = fieldError?.field;
  const errorIsInline = errorField !== undefined && FIELD_IDS[errorField] !== undefined;
  const errorFor: ErrorFor = (field) =>
    fieldError && errorIsInline && field === errorField ? fieldError.message : undefined;
  const formError = fieldError && !errorIsInline ? fieldError.message : null;

  useEffect(() => {
    const id = fieldError?.field && FIELD_IDS[fieldError.field];
    if (id) document.getElementById(id)?.focus();
  }, [fieldError]);

  const setField: SetField = (key, value) => {
    setFieldError(null);
    setDraft((current) => ({ ...current, [key]: value }));
  };

  function stepField(field: "dose" | "yield" | "brew_time" | "temperature", delta: 1 | -1) {
    setFieldError(null);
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
      setFieldError({ field: checked.field, message: checked.error });
      return;
    }
    setFieldError(null);

    startTransition(async () => {
      const result = await updateShot(shotId, draft, date);
      if (!result.ok) {
        setFieldError({
          field: result.field,
          message: result.error ?? "Could not update the shot.",
        });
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
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Bean details
          </h3>
          <BeanDetailInputs fields={draft} setField={setField} errorFor={errorFor} showName />
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shot recipe
          </h3>
          <div className="space-y-2">
            <Label htmlFor="shot-date">Shot date</Label>
            <Input
              id="shot-date"
              type="date"
              value={shotDate}
              onChange={(event) => {
                setFieldError(null);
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
          <div className="space-y-2">
            <Label>Adjustments vs last shot</Label>
            <AdjustmentChips
              selected={draft.adjustments}
              onChange={(selected) => setField("adjustments", selected)}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tasting
          </h3>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Label id="score-label">Score</Label>
              <span className="tnum rounded-lg bg-accent px-3 py-1 text-lg font-semibold text-primary">
                {draft.rating}/10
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
