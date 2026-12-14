"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Coffee, Pencil, Plus, SlidersHorizontal, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { createShot, type ShotInput } from "@/actions/shots";
import { ratioFlag } from "@/lib/coaching";
import { PROCESS_METHODS, ROAST_LEVELS } from "@/lib/constants";
import type { Shot } from "@/lib/shots";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { AdjustmentChips } from "./AdjustmentChips";
import { RatioCoach } from "./RatioCoach";

const NEW_BEAN = "__new__";
const DEFAULT_SCORE = 6;

interface SavedBean {
  name: string;
  shot: Shot;
}

interface LogShotFormProps {
  beans: SavedBean[];
  lastShot: Shot | null;
  disabled: boolean;
}

interface BeanFields {
  name: string;
  roaster: string;
  origin: string;
  roastLevel: string;
  processMethod: string;
  roastDate: string;
}

function todayISO(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function beanFieldsFrom(bean: SavedBean | null): BeanFields {
  if (!bean) {
    return {
      name: "",
      roaster: "",
      origin: "",
      roastLevel: "Light",
      processMethod: "Washed",
      roastDate: todayISO(),
    };
  }
  const { shot } = bean;
  return {
    name: bean.name,
    roaster: shot.roaster,
    origin: shot.origin,
    roastLevel: ROAST_LEVELS.includes(shot.roast_level as (typeof ROAST_LEVELS)[number])
      ? shot.roast_level
      : "Light",
    processMethod: PROCESS_METHODS.includes(
      shot.process_method as (typeof PROCESS_METHODS)[number],
    )
      ? shot.process_method
      : "Washed",
    roastDate: shot.roast_date ?? todayISO(),
  };
}

function defaultNumber(
  value: number | null,
  fallback: number,
  minimum: number,
  maximum: number,
): string {
  const number = value ?? fallback;
  return String(Math.min(Math.max(number, minimum), maximum));
}

function parseInput(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function LogShotForm({ beans, lastShot, disabled }: LogShotFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [targetRatio, setTargetRatio] = useTargetRatio();

  const initialBean = beans.length > 0 ? beans[0] : null;
  const [beanChoice, setBeanChoice] = useState(initialBean ? initialBean.name : NEW_BEAN);
  const [beanFields, setBeanFields] = useState<BeanFields>(() => beanFieldsFrom(initialBean));

  const [dose, setDose] = useState(() => defaultNumber(lastShot?.dose ?? null, 18, 0, 30));
  const [yieldG, setYieldG] = useState(() => defaultNumber(lastShot?.yield ?? null, 36, 0, 100));
  const [brewTime, setBrewTime] = useState(() =>
    defaultNumber(lastShot?.brew_time ?? null, 28, 0, 120),
  );
  const [temperature, setTemperature] = useState(() =>
    defaultNumber(lastShot?.temperature ?? null, 93, 80, 100),
  );
  const [grindSize, setGrindSize] = useState(lastShot?.grind_size ?? "");
  const [adjustments, setAdjustments] = useState<string[]>([]);
  const [rating, setRating] = useState(DEFAULT_SCORE);
  const [tastingNotes, setTastingNotes] = useState("");

  const isNewBean = beanChoice === NEW_BEAN;

  function handleBeanChange(choice: string) {
    setBeanChoice(choice);
    const bean = choice === NEW_BEAN ? null : beans.find((b) => b.name === choice) ?? null;
    setBeanFields(beanFieldsFrom(bean));
  }

  function setBeanField<Key extends keyof BeanFields>(key: Key, value: BeanFields[Key]) {
    setBeanFields((fields) => ({ ...fields, [key]: value }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const doseValue = parseInput(dose);
    const yieldValue = parseInput(yieldG);
    const brewTimeValue = parseInput(brewTime);
    const temperatureValue = parseInput(temperature);
    if (!beanFields.name.trim()) {
      toast.error("Add a bean name before logging this shot.");
      return;
    }
    if (doseValue === null || doseValue <= 0) {
      toast.error("Dose must be greater than zero.");
      return;
    }
    if (doseValue > 30) {
      toast.error("Dose must be 30g or less.");
      return;
    }
    if (yieldValue === null || yieldValue <= 0) {
      toast.error("Yield must be greater than zero.");
      return;
    }
    if (yieldValue > 100) {
      toast.error("Yield must be 100g or less.");
      return;
    }
    if (brewTimeValue === null || brewTimeValue <= 0) {
      toast.error("Brew time must be greater than zero.");
      return;
    }
    const roundedBrewTime = Math.round(brewTimeValue);
    if (roundedBrewTime <= 0) {
      toast.error("Brew time must be at least 1 second.");
      return;
    }
    if (roundedBrewTime > 120) {
      toast.error("Brew time must be 120 seconds or less.");
      return;
    }
    if (temperatureValue === null) {
      toast.error("Add a valid brew temperature before logging this shot.");
      return;
    }
    if (temperatureValue < 80 || temperatureValue > 100) {
      toast.error("Brew temperature must be between 80°C and 100°C.");
      return;
    }

    const input: ShotInput = {
      date: todayISO(),
      bean_name: beanFields.name,
      roaster: beanFields.roaster,
      origin: beanFields.origin,
      roast_level: beanFields.roastLevel as ShotInput["roast_level"],
      process_method: beanFields.processMethod as ShotInput["process_method"],
      roast_date: beanFields.roastDate,
      dose: doseValue,
      yield: yieldValue,
      brew_time: roundedBrewTime,
      grind_size: grindSize,
      grind_direction: adjustments as ShotInput["grind_direction"],
      temperature: temperatureValue,
      rating,
      tasting_notes: tastingNotes,
    };

    startTransition(async () => {
      const result = await createShot(input);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const ratio = (yieldValue ?? 0) / doseValue;
      const flag = ratioFlag(yieldValue, doseValue, targetRatio);
      toast.success(`Shot logged — brew ratio ${ratio.toFixed(2)}:1`, {
        description: flag?.message,
      });
      setAdjustments([]);
      setRating(DEFAULT_SCORE);
      setTastingNotes("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-[1.45fr_1fr] md:gap-5">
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
              {[beanFields.roaster, beanFields.origin, beanFields.processMethod]
                .filter(Boolean)
                .join(" · ") || "Saved bean details"}
            </p>
          )}
        </div>
        {isNewBean ? (
          <section className="space-y-4 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Bean details
            </h2>
            <BeanDetailInputs fields={beanFields} setField={setBeanField} showName />
          </section>
        ) : (
          <Collapsible>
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
                <BeanDetailInputs fields={beanFields} setField={setBeanField} showName={false} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>

      <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Coffee className="size-5 text-primary" />
            Shot recipe
          </h2>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-10 shrink-0 bg-card"
                title="Target brew ratio"
              >
                <SlidersHorizontal className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-2">
              <Label htmlFor="target-ratio">Target brew ratio</Label>
              <Input
                id="target-ratio"
                type="number"
                inputMode="decimal"
                min={1}
                max={4}
                step={0.1}
                value={targetRatio}
                onChange={(event) => {
                  const value = parseFloat(event.target.value);
                  if (Number.isFinite(value)) setTargetRatio(value);
                }}
                className="h-10"
              />
              <p className="text-xs text-muted-foreground">
                A 1:2 ratio means 18g in and 36g out. Used for ratio guidance and the
                target line in Insights.
              </p>
            </PopoverContent>
          </Popover>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id="dose"
            label="Dose (g)"
            value={dose}
            onChange={setDose}
            min={0.1}
            max={30}
            step={0.1}
          />
          <NumberField
            id="yield"
            label="Yield (g)"
            value={yieldG}
            onChange={setYieldG}
            min={0.1}
            max={100}
            step={0.1}
          />
          <NumberField
            id="brew-time"
            label="Brew time (s)"
            value={brewTime}
            onChange={setBrewTime}
            min={1}
            max={120}
            step={1}
          />
          <NumberField
            id="temperature"
            label="Temperature (°C)"
            value={temperature}
            onChange={setTemperature}
            min={80}
            max={100}
            step={0.5}
          />
        </div>
        <RatioCoach
          dose={parseInput(dose)}
          yieldG={parseInput(yieldG)}
          targetRatio={targetRatio}
        />
        <div className="space-y-2">
          <Label htmlFor="grind-size">Grind size</Label>
          <Input
            id="grind-size"
            value={grindSize}
            onChange={(event) => setGrindSize(event.target.value)}
            placeholder="11 or 2.5 turns"
            className="h-11 bg-card"
          />
        </div>
        <div className="space-y-2">
          <Label>Adjustments vs last shot</Label>
          <AdjustmentChips selected={adjustments} onChange={setAdjustments} />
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
              <Label htmlFor="score">Score</Label>
              <span className="tnum rounded-lg bg-accent px-3 py-1 text-lg font-semibold text-primary">{rating}/10</span>
            </div>
            <Slider
              id="score"
              aria-label="Tasting score"
              className="py-2 [&_[data-slot=slider-thumb]]:size-5"
              min={1}
              max={10}
              step={1}
              value={[rating]}
              onValueChange={([value]) => setRating(value)}
            />
            <div aria-hidden="true" className="flex justify-between text-xs text-muted-foreground">
              <span>1 · Poor</span>
              <span>10 · Excellent</span>
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="tasting-notes">Tasting notes</Label>
            <Textarea
              id="tasting-notes"
              value={tastingNotes}
              onChange={(event) => setTastingNotes(event.target.value)}
              placeholder="Sweetness, acidity, body, finish, and flavors"
              rows={3}
              className="min-h-28 flex-1 resize-y bg-card md:field-sizing-fixed"
            />
          </div>
        </section>

        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 -mx-4 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-2 pt-4 md:static md:m-0 md:bg-none md:p-0">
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

interface BeanDetailInputsProps {
  fields: BeanFields;
  setField: <Key extends keyof BeanFields>(key: Key, value: BeanFields[Key]) => void;
  showName: boolean;
}

function BeanDetailInputs({ fields, setField, showName }: BeanDetailInputsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {showName && (
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="bean-name">Bean name</Label>
          <Input
            id="bean-name"
            value={fields.name}
            onChange={(event) => setField("name", event.target.value)}
            placeholder="Ethiopia Yirgacheffe"
            className="h-11 bg-card"
          />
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
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="origin">Origin</Label>
        <Input
          id="origin"
          value={fields.origin}
          onChange={(event) => setField("origin", event.target.value)}
          placeholder="Yirgacheffe, Ethiopia"
          className="h-11 bg-card"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="roast-level">Roast level</Label>
        <Select
          value={fields.roastLevel}
          onValueChange={(value) => setField("roastLevel", value)}
        >
          <SelectTrigger id="roast-level" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROAST_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {level}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="process-method">Process method</Label>
        <Select
          value={fields.processMethod}
          onValueChange={(value) => setField("processMethod", value)}
        >
          <SelectTrigger id="process-method" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROCESS_METHODS.map((method) => (
              <SelectItem key={method} value={method}>
                {method}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="roast-date">Roast date</Label>
        <Input
          id="roast-date"
          type="date"
          value={fields.roastDate}
          onChange={(event) => setField("roastDate", event.target.value)}
          className="h-11 bg-card"
        />
      </div>
    </div>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step: number;
}

function NumberField({ id, label, value, onChange, min, max, step }: NumberFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="tnum h-11 bg-card font-medium md:text-base"
      />
    </div>
  );
}
