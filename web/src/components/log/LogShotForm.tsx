"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Coffee, History, Minus, Pencil, Plus, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { TargetRatioPopover } from "@/components/TargetRatioPopover";
import { createShot } from "@/actions/shots";
import { brewRatio, formatRatio, ratioFlag } from "@/lib/coaching";
import {
  PROCESS_METHODS,
  RECIPE_LIMITS,
  ROAST_LEVELS,
  TASTING_NOTE_CHIPS,
} from "@/lib/constants";
import { displayDate, roastAgeLabel } from "@/lib/format";
import {
  checkShot,
  draftFromShot,
  nextDraft,
  startDraft,
  stepRecipeValue,
  withBean,
  type ShotDraft,
  type ShotField,
} from "@/lib/intake";
import { findBean, type Bean } from "@/lib/shotLog";
import { coerceNumber, type Shot } from "@/lib/shots";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { cn } from "@/lib/utils";
import { AdjustmentChips } from "./AdjustmentChips";
import { LastShotBanner } from "./LastShotBanner";
import { RatioCoach } from "./RatioCoach";
import { ScorePicker } from "./ScorePicker";
import { ShotTimer } from "./ShotTimer";

const NEW_BEAN = "__new__";

/** The control each field's error is shown under and focused on. */
export const FIELD_IDS: Partial<Record<ShotField, string>> = {
  bean_name: "bean-name",
  roaster: "roaster",
  origin: "origin",
  roast_level: "roast-level",
  process_method: "process-method",
  roast_date: "roast-date",
  dose: "dose",
  yield: "yield",
  brew_time: "brew-time",
  temperature: "temperature",
  grind_size: "grind-size",
  tasting_notes: "tasting-notes",
  date: "shot-date",
};

const BEAN_DETAIL_FIELDS: ShotField[] = [
  "bean_name",
  "roaster",
  "origin",
  "roast_level",
  "process_method",
  "roast_date",
];

interface LogShotFormProps {
  beans: Bean[];
  lastShot: Shot | null;
  /** A past shot whose recipe starts the form, from `/?from=<id>`. */
  templateShot?: Shot | null;
  disabled: boolean;
}

export type SetField = <Key extends keyof ShotDraft>(key: Key, value: ShotDraft[Key]) => void;
export type ErrorFor = (field: ShotField) => string | undefined;

function todayISO(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function subscribeToNothing() {
  return () => {};
}

/** Today in the browser's time zone; blank while server rendering so hydration matches. */
function useToday(): string {
  return useSyncExternalStore(subscribeToNothing, todayISO, () => "");
}

/** A new shot from a past shot's recipe, with its saved bean's current details. */
function draftFromTemplate(shot: Shot, bean: Bean | null): ShotDraft {
  const fromShot = nextDraft(draftFromShot(shot));
  if (!bean) return fromShot;
  const current = draftFromShot(bean.latestShot);
  return {
    ...fromShot,
    bean_name: current.bean_name,
    roaster: current.roaster,
    origin: current.origin,
    roast_level: current.roast_level,
    process_method: current.process_method,
    roast_date: current.roast_date,
  };
}

export function invalidProps(id: string, error: string | undefined) {
  return error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
}

function noteParts(notes: string): string[] {
  return notes
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function sameNote(part: string, note: string): boolean {
  return part.toLowerCase() === note.toLowerCase();
}

/** Add a descriptor to comma-separated notes, or remove it if it is already there. */
function toggleNote(notes: string, note: string): string {
  const parts = noteParts(notes);
  const kept = parts.filter((part) => !sameNote(part, note));
  return (kept.length < parts.length ? kept : [...parts, note]).join(", ");
}

export function LogShotForm({ beans, lastShot, templateShot, disabled }: LogShotFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [targetRatio] = useTargetRatio();
  const today = useToday();

  const templateBean = templateShot ? findBean(beans, templateShot.bean_name) : null;
  const initialBean = templateShot ? templateBean : beans.length > 0 ? beans[0] : null;
  const [beanChoice, setBeanChoice] = useState(initialBean ? initialBean.name : NEW_BEAN);
  const [draft, setDraft] = useState(() =>
    templateShot
      ? draftFromTemplate(templateShot, templateBean)
      : startDraft(lastShot, initialBean?.latestShot ?? null),
  );
  const [showTemplateNotice, setShowTemplateNotice] = useState(Boolean(templateShot));
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [fieldError, setFieldError] = useState<{ field?: ShotField; message: string } | null>(
    null,
  );

  const isNewBean = beanChoice === NEW_BEAN;
  const activeBean = isNewBean ? null : findBean(beans, beanChoice);
  const shotDate = chosenDate ?? today;
  const roastAge = roastAgeLabel(draft.roast_date || null, shotDate || null);

  // A field's error shows inline only when its control is on screen; otherwise above the button.
  const errorField = fieldError?.field;
  const errorIsInline =
    errorField !== undefined &&
    FIELD_IDS[errorField] !== undefined &&
    (errorField !== "bean_name" || isNewBean);
  const errorFor: ErrorFor = (field) =>
    fieldError && errorIsInline && field === errorField ? fieldError.message : undefined;
  const formError = fieldError && !errorIsInline ? fieldError.message : null;

  useEffect(() => {
    const id = fieldError?.field && FIELD_IDS[fieldError.field];
    if (id) document.getElementById(id)?.focus();
  }, [fieldError]);

  function handleBeanChange(choice: string) {
    setBeanChoice(choice);
    setFieldError(null);
    const bean = choice === NEW_BEAN ? null : findBean(beans, choice);
    setDraft((current) => withBean(current, bean?.latestShot ?? null));
  }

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
      if (checked.field && BEAN_DETAIL_FIELDS.includes(checked.field)) setDetailsOpen(true);
      setFieldError({ field: checked.field, message: checked.error });
      return;
    }
    setFieldError(null);
    const { row } = checked;

    startTransition(async () => {
      const result = await createShot(draft, date);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const ratio = formatRatio(brewRatio(row.yield, row.dose));
      const flag = ratioFlag(row.yield, row.dose, targetRatio);
      toast.success(`Shot logged — brew ratio ${ratio}`, {
        description: flag?.message,
        action: {
          label: "View in History",
          onClick: () => router.push(`/history?bean=${encodeURIComponent(row.bean_name)}`),
        },
      });
      setDraft(nextDraft);
      router.refresh();
    });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid gap-4 md:grid-cols-[1.45fr_1fr] md:gap-5"
    >
      {templateShot && showTemplateNotice && (
        <div className="flex items-center gap-2.5 rounded-lg border border-primary/25 bg-accent px-3.5 py-2 text-sm text-accent-foreground md:col-span-2">
          <History className="size-4 shrink-0" />
          <p role="status" className="min-w-0 flex-1 wrap-anywhere">
            {`Loaded recipe from ${templateShot.bean_name || "an unnamed bean"} (${displayDate(templateShot.date)})`}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            onClick={() => setShowTemplateNotice(false)}
            aria-label="Dismiss loaded recipe notice"
          >
            <X />
          </Button>
        </div>
      )}
      <div className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm md:col-span-2">
        <div className="bean-panel space-y-2 p-4 text-white md:px-6 md:py-5">
          <Label htmlFor="bean-select" className="text-xs font-semibold uppercase tracking-[0.15em] text-[#f1c695]">
            Coffee bean
          </Label>
          <Select value={beanChoice} onValueChange={handleBeanChange}>
            <SelectTrigger id="bean-select" className="w-full max-w-sm border-white/30 bg-[#49362d] [&_svg]:text-white text-base font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NEW_BEAN}>New bean</SelectItem>
              {beans.map((bean) => (
                <SelectItem key={bean.name} value={bean.name}>
                  {bean.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!isNewBean && (
            <p className="max-w-md text-sm text-stone-200 wrap-anywhere">
              {[draft.roaster, draft.origin, draft.process_method]
                .filter(Boolean)
                .join(" · ") || "Saved bean details"}
              {roastAge && <span className="tnum text-[#f1c695]"> · {roastAge}</span>}
            </p>
          )}
        </div>
        {activeBean && <LastShotBanner shot={activeBean.latestShot} shotDate={shotDate} />}
        {isNewBean ? (
          <section className="space-y-4 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Bean details
            </h2>
            <BeanDetailInputs fields={draft} setField={setField} errorFor={errorFor} showName />
          </section>
        ) : (
          <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold text-primary hover:bg-muted/50 md:px-6"
              >
                <Pencil className="size-3.5" />
                Edit bean details
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-4 border-t border-border p-4">
                <BeanDetailInputs
                  fields={draft}
                  setField={setField}
                  errorFor={errorFor}
                  showName={false}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>

      <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Coffee className="size-5 text-primary" />
            Shot recipe
          </h2>
          <div className="flex items-center gap-2">
            <Label htmlFor="shot-date" className="sr-only">
              Shot date
            </Label>
            <Input
              id="shot-date"
              type="date"
              value={shotDate}
              onChange={(event) => {
                setFieldError(null);
                setChosenDate(event.target.value);
              }}
              className="tnum h-10 w-auto bg-card"
              {...invalidProps("shot-date", errorFor("date"))}
            />
            <TargetRatioPopover />
          </div>
        </div>
        <FieldError id="shot-date" error={errorFor("date")} />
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
        <ShotTimer
          brewTime={draft.brew_time}
          onUseTime={(brewTime) => setField("brew_time", brewTime)}
        />
        <RatioCoach
          dose={coerceNumber(draft.dose)}
          yieldG={coerceNumber(draft.yield)}
          targetRatio={targetRatio}
        />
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

      <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6 md:rounded-2xl md:border md:bg-card md:p-6 md:shadow-sm">
        <section className="min-w-0 space-y-5 rounded-2xl border bg-card p-4 shadow-sm md:flex md:flex-1 md:flex-col md:border-0 md:p-0 md:shadow-none">
          <h2 className="flex h-10 items-center gap-2 text-lg font-semibold tracking-tight">
            <Star className="size-5 text-primary" />
            Tasting
          </h2>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Label id="score-label">Score</Label>
              <span className="tnum rounded-lg bg-accent px-3 py-1 text-lg font-semibold text-primary">{draft.rating}/10</span>
            </div>
            <ScorePicker
              id="score"
              labelledBy="score-label"
              value={draft.rating}
              onChange={(value) => setField("rating", value)}
            />
          </div>
          <div className="flex flex-1 flex-col gap-2">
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
              className="min-h-28 flex-1 resize-y bg-card md:field-sizing-fixed"
              {...invalidProps("tasting-notes", errorFor("tasting_notes"))}
            />
            <FieldError id="tasting-notes" error={errorFor("tasting_notes")} />
          </div>
        </section>

        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 -mx-4 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-2 pt-4 md:static md:m-0 md:bg-none md:p-0">
          {formError && (
            <p role="alert" className="mb-2 text-center text-sm font-medium text-destructive">
              {formError}
            </p>
          )}
          <Button
            type="submit"
            disabled={disabled || isPending}
            className="h-12 w-full text-[0.95rem] font-semibold shadow-sm"
          >
            <Plus className="size-5" />
            {isPending ? "Logging…" : "Log Shot"}
          </Button>
          {disabled && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Logging is disabled until the database reconnects.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

export function FieldError({ id, error }: { id: string; error: string | undefined }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="text-xs font-medium text-destructive">
      {error}
    </p>
  );
}

interface BeanDetailInputsProps {
  fields: ShotDraft;
  setField: SetField;
  errorFor: ErrorFor;
  showName: boolean;
}

export function BeanDetailInputs({ fields, setField, errorFor, showName }: BeanDetailInputsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {showName && (
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="bean-name">Bean name</Label>
          <Input
            id="bean-name"
            value={fields.bean_name}
            onChange={(event) => setField("bean_name", event.target.value)}
            placeholder="Ethiopia Yirgacheffe"
            className="h-11 bg-card"
            {...invalidProps("bean-name", errorFor("bean_name"))}
          />
          <FieldError id="bean-name" error={errorFor("bean_name")} />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="roaster">Roaster</Label>
        <Input
          id="roaster"
          value={fields.roaster}
          onChange={(event) => setField("roaster", event.target.value)}
          placeholder="Roaster name"
          className="h-11 bg-card"
          {...invalidProps("roaster", errorFor("roaster"))}
        />
        <FieldError id="roaster" error={errorFor("roaster")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="origin">Origin</Label>
        <Input
          id="origin"
          value={fields.origin}
          onChange={(event) => setField("origin", event.target.value)}
          placeholder="Yirgacheffe, Ethiopia"
          className="h-11 bg-card"
          {...invalidProps("origin", errorFor("origin"))}
        />
        <FieldError id="origin" error={errorFor("origin")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="roast-level">Roast level</Label>
        <Select
          value={fields.roast_level}
          onValueChange={(value) => setField("roast_level", value)}
        >
          <SelectTrigger
            id="roast-level"
            className="h-11 w-full bg-card"
            {...invalidProps("roast-level", errorFor("roast_level"))}
          >
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            {ROAST_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {level}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id="roast-level" error={errorFor("roast_level")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="process-method">Process method</Label>
        <Select
          value={fields.process_method}
          onValueChange={(value) => setField("process_method", value)}
        >
          <SelectTrigger
            id="process-method"
            className="h-11 w-full bg-card"
            {...invalidProps("process-method", errorFor("process_method"))}
          >
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            {PROCESS_METHODS.map((method) => (
              <SelectItem key={method} value={method}>
                {method}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id="process-method" error={errorFor("process_method")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="roast-date">Roast date</Label>
        <Input
          id="roast-date"
          type="date"
          value={fields.roast_date}
          onChange={(event) => setField("roast_date", event.target.value)}
          className="h-11 bg-card"
          {...invalidProps("roast-date", errorFor("roast_date"))}
        />
        <FieldError id="roast-date" error={errorFor("roast_date")} />
      </div>
    </div>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  /** Lowercase name for the stepper buttons' labels. */
  name: string;
  value: string;
  onChange: (value: string) => void;
  onStep: (delta: 1 | -1) => void;
  limits: { min: number; max: number; step: number };
  error: string | undefined;
}

export function NumberField({ id, label, name, value, onChange, onStep, limits, error }: NumberFieldProps) {
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0 bg-card"
          onClick={() => onStep(-1)}
          aria-label={`Decrease ${name}`}
        >
          <Minus />
        </Button>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          {...limits}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="tnum h-11 min-w-0 [appearance:textfield] bg-card px-1 text-center font-medium md:text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          {...invalidProps(id, error)}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0 bg-card"
          onClick={() => onStep(1)}
          aria-label={`Increase ${name}`}
        >
          <Plus />
        </Button>
      </div>
      <FieldError id={id} error={error} />
    </div>
  );
}

interface TastingNoteChipsProps {
  notes: string;
  onChange: (notes: string) => void;
}

export function TastingNoteChips({ notes, onChange }: TastingNoteChipsProps) {
  const parts = noteParts(notes);
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick tasting notes">
      {TASTING_NOTE_CHIPS.map((note) => {
        const active = parts.some((part) => sameNote(part, note));
        return (
          <button
            key={note}
            type="button"
            onClick={() => onChange(toggleNote(notes, note))}
            aria-pressed={active}
            className={cn(
              "min-h-9 rounded-full border px-3 text-[0.8rem] font-medium transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {note}
          </button>
        );
      })}
    </div>
  );
}
