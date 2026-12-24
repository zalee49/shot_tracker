import { Minus, Plus } from "lucide-react";
import type { ShotDraft, ShotField } from "@/lib/intake";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PROCESS_METHODS, ROAST_LEVELS, TASTING_NOTE_CHIPS } from "@/lib/constants";
import { cn } from "@/lib/utils";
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
export type SetField = <Key extends keyof ShotDraft>(key: Key, value: ShotDraft[Key]) => void;
export type ErrorFor = (field: ShotField) => string | undefined;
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

export function NumberField({
  id,
  label,
  name,
  value,
  onChange,
  onStep,
  limits,
  error,
}: NumberFieldProps) {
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
