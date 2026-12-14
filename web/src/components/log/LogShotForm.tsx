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
import { createShot } from "@/actions/shots";
import { brewRatio, formatRatio, ratioFlag } from "@/lib/coaching";
import { PROCESS_METHODS, RECIPE_LIMITS, ROAST_LEVELS } from "@/lib/constants";
import { checkShot, nextDraft, startDraft, withBean, type ShotDraft } from "@/lib/intake";
import { coerceNumber, type Shot } from "@/lib/shots";
import { useTargetRatio } from "@/lib/useTargetRatio";
import { AdjustmentChips } from "./AdjustmentChips";
import { RatioCoach } from "./RatioCoach";

const NEW_BEAN = "__new__";

interface SavedBean {
  name: string;
  shot: Shot;
}

interface LogShotFormProps {
  beans: SavedBean[];
  lastShot: Shot | null;
  disabled: boolean;
}

type SetField = <Key extends keyof ShotDraft>(key: Key, value: ShotDraft[Key]) => void;

function todayISO(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function LogShotForm({ beans, lastShot, disabled }: LogShotFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [targetRatio, setTargetRatio] = useTargetRatio();

  const initialBean = beans.length > 0 ? beans[0] : null;
  const [beanChoice, setBeanChoice] = useState(initialBean ? initialBean.name : NEW_BEAN);
  const [draft, setDraft] = useState(() => startDraft(lastShot, initialBean?.shot ?? null));

  const isNewBean = beanChoice === NEW_BEAN;

  function handleBeanChange(choice: string) {
    setBeanChoice(choice);
    const bean = choice === NEW_BEAN ? null : beans.find((b) => b.name === choice) ?? null;
    setDraft((current) => withBean(current, bean?.shot ?? null));
  }

  const setField: SetField = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const date = todayISO();
    const checked = checkShot(draft, date);
    if (!checked.ok) {
      toast.error(checked.error);
      return;
    }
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
      });
      setDraft(nextDraft);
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
              {[draft.roaster, draft.origin, draft.process_method]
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
            <BeanDetailInputs fields={draft} setField={setField} showName />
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
                <BeanDetailInputs fields={draft} setField={setField} showName={false} />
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
            value={draft.dose}
            onChange={(value) => setField("dose", value)}
            limits={RECIPE_LIMITS.dose}
          />
          <NumberField
            id="yield"
            label="Yield (g)"
            value={draft.yield}
            onChange={(value) => setField("yield", value)}
            limits={RECIPE_LIMITS.yield}
          />
          <NumberField
            id="brew-time"
            label="Brew time (s)"
            value={draft.brew_time}
            onChange={(value) => setField("brew_time", value)}
            limits={RECIPE_LIMITS.brew_time}
          />
          <NumberField
            id="temperature"
            label="Temperature (°C)"
            value={draft.temperature}
            onChange={(value) => setField("temperature", value)}
            limits={RECIPE_LIMITS.temperature}
          />
        </div>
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
          />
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
              <Label htmlFor="score">Score</Label>
              <span className="tnum rounded-lg bg-accent px-3 py-1 text-lg font-semibold text-primary">{draft.rating}/10</span>
            </div>
            <Slider
              id="score"
              aria-label="Tasting score"
              className="py-2 [&_[data-slot=slider-thumb]]:size-5"
              {...RECIPE_LIMITS.rating}
              value={[draft.rating]}
              onValueChange={([value]) => setField("rating", value)}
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
              value={draft.tasting_notes}
              onChange={(event) => setField("tasting_notes", event.target.value)}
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
  fields: ShotDraft;
  setField: SetField;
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
            value={fields.bean_name}
            onChange={(event) => setField("bean_name", event.target.value)}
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
          value={fields.roast_level}
          onValueChange={(value) => setField("roast_level", value)}
        >
          <SelectTrigger id="roast-level" className="h-11 w-full bg-card">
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
      </div>
      <div className="space-y-2">
        <Label htmlFor="process-method">Process method</Label>
        <Select
          value={fields.process_method}
          onValueChange={(value) => setField("process_method", value)}
        >
          <SelectTrigger id="process-method" className="h-11 w-full bg-card">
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
      </div>
      <div className="space-y-2">
        <Label htmlFor="roast-date">Roast date</Label>
        <Input
          id="roast-date"
          type="date"
          value={fields.roast_date}
          onChange={(event) => setField("roast_date", event.target.value)}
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
  limits: { min: number; max: number; step: number };
}

function NumberField({ id, label, value, onChange, limits }: NumberFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        {...limits}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="tnum h-11 bg-card font-medium md:text-base"
      />
    </div>
  );
}
