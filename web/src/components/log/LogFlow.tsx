"use client";
import { usePendingDeletes } from "@/lib/pendingDeletes";

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { PullStep } from "./PullStep";
import { startPull } from "@/lib/logSession";
import { ResultStep, type Result } from "./ResultStep";
import { ScoreReminder } from "./ScoreReminder";
import { createShot } from "@/actions/shots";
import { bestShot } from "@/lib/best";
import { formatRatio } from "@/lib/coaching";
import { roastAgeLabel, scoreText } from "@/lib/format";
import { grindStep, stepGrind } from "@/lib/grind";
import { checkShot, stepRecipeValue, type ShotField } from "@/lib/intake";
import { sessionAim, setupFor, type LogSession } from "@/lib/logSession";
import { buildShotLog, entriesForBean, findBean, type Bean } from "@/lib/shotLog";
import type { Shot } from "@/lib/shots";
import { useLogSession } from "@/lib/useLogSession";
import { useToday } from "@/lib/useToday";
import { BeanPicker } from "../beans/BeanPicker";
import {
  BeanDetailInputs,
  FIELD_IDS,
  FieldError,
  TastingNoteChips,
  type ErrorFor,
  type SetField,
} from "../shot/fields";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { StepperRow } from "./StepperRow";
import { ScorePicker } from "./ScorePicker";

interface FormProps {
  current: LogSession;
  change: (changes: Partial<LogSession>) => void;
  setField: SetField;
  errorFor: ErrorFor;
  target: ReturnType<typeof sessionAim>;
}

function SetupStep({
  current,
  change,
  setField,
  errorFor,
  target,
  bean,
  recent,
  today,
  proceed,
  children,
}: FormProps & {
  bean: Bean | null;
  recent: string[];
  today: string;
  proceed: (timer: boolean) => void;
  children: React.ReactNode;
}) {
  const { draft } = current;
  const last = bean?.latestShot;
  const { best, grams } = target;
  const step = grindStep(recent);
  const ratio = Number(grams) / Number(draft.dose);
  return (
    <>
      {children}
      {last && (
        <div className="mb-3 flex justify-between gap-2">
          <span>
            Last shot · {last.yield ?? "—"} g in {last.brew_time ?? "—"} s, grind{" "}
            {last.grind_size || "—"}
          </span>
          <strong>{scoreText(last.rating)}</strong>
        </div>
      )}
      {target.showBest && best && (
        <div className="mb-2 rounded-[14px] bg-card px-4 pt-3">
          <strong className="block text-[17px]">Your best {bean?.name}</strong>
          {scoreText(best.shot.rating)} at {best.shot.yield} g
          {best.shot.brew_time && " in " + best.shot.brew_time + " s"}, from {best.scoredCount}{" "}
          scored {best.scoredCount === 1 ? "shot" : "shots"}
          <button
            className="block font-semibold underline underline-offset-4"
            onClick={() => change(setupFor(bean, best.shot, best.shot))}
          >
            Use that recipe
          </button>
        </div>
      )}
      {!bean && (
        <BeanDetailInputs fields={draft} setField={setField} errorFor={errorFor} showName />
      )}
      <StepperRow
        id="grind-size"
        label="Grind"
        hint={last && last.grind_size === draft.grind_size ? "Same as last shot" : undefined}
        value={draft.grind_size}
        change={(v) => setField("grind_size", v)}
        step={
          stepGrind(draft.grind_size, step, 1) === null
            ? undefined
            : (d) => setField("grind_size", stepGrind(draft.grind_size, step, d)!)
        }
        error={errorFor("grind_size")}
      />
      <StepperRow
        id="dose"
        label="Dose"
        unit="g"
        value={draft.dose}
        change={(v) => setField("dose", v)}
        step={(d) => setField("dose", stepRecipeValue(draft.dose, "dose", d))}
        error={errorFor("dose")}
      />
      <StepperRow
        id="aim"
        label="Aim for"
        hint={Number.isFinite(ratio) ? formatRatio(ratio) + " ratio" : ""}
        unit="g"
        value={grams}
        change={(aim) => change({ aim })}
        step={(d) => change({ aim: stepRecipeValue(grams, "yield", d) })}
      />
      <details className="mb-3" id="more">
        <summary className="py-3 font-semibold">More</summary>
        <label htmlFor="shot-date">Shot date</label>
        <Input
          id="shot-date"
          type="date"
          value={current.shotDate ?? today}
          onChange={(e) => change({ shotDate: e.target.value })}
        />
        <FieldError id="shot-date" error={errorFor("date")} />
        <StepperRow
          id="temperature"
          label="Temperature"
          unit="°C"
          value={draft.temperature}
          change={(v) => setField("temperature", v)}
          step={(d) =>
            setField("temperature", stepRecipeValue(draft.temperature, "temperature", d))
          }
          error={errorFor("temperature")}
        />
        {bean && (
          <div className="mt-3">
            <BeanDetailInputs fields={draft} setField={setField} errorFor={errorFor} showName />
          </div>
        )}
      </details>
      <button className="action" onClick={() => proceed(true)}>
        Start shot
      </button>
      <button className="w-full font-semibold" onClick={() => proceed(false)}>
        Log without the timer
      </button>
    </>
  );
}

function TasteStep({
  current,
  change,
  setField,
  target,
  errorFor,
  submit,
  disabled,
  pending,
  error,
}: FormProps & { submit: () => void; disabled: boolean; pending: boolean; error: string }) {
  const { draft } = current;
  return (
    <fieldset disabled={pending} className="min-w-0">
      <header className="bean-head flex items-center justify-between">
        <h1 className="page-title">{draft.bean_name || "Taste"}</h1>
        <button className="font-semibold" onClick={() => change({ step: "setup" })}>
          Back
        </button>
      </header>
      {current.overran ? (
        <p role="alert">
          The timer passed two minutes or the clock moved backwards. Enter the time below.
        </p>
      ) : (
        <span className="sr-only" role="status">
          {draft.brew_time ? "Shot stopped. " + draft.brew_time + " seconds." : ""}
        </span>
      )}
      <StepperRow
        id="yield"
        label="Yield"
        unit="g"
        value={draft.yield}
        hint={
          <button className="underline" onClick={() => setField("yield", target.grams)}>
            Use {target.grams} g
          </button>
        }
        placeholder={target.grams}
        change={(v) => setField("yield", v)}
        step={(d) =>
          setField("yield", stepRecipeValue(draft.yield, "yield", d, Number(target.grams)))
        }
        error={errorFor("yield")}
      />
      <StepperRow
        id="brew-time"
        label="Time"
        unit="s"
        value={draft.brew_time}
        placeholder={String(target.time)}
        change={(v) => setField("brew_time", v)}
        step={(d) =>
          setField("brew_time", stepRecipeValue(draft.brew_time, "brew_time", d, target.time))
        }
        error={errorFor("brew_time")}
      />
      <div className="my-3 flex justify-between">
        <strong id="score-label">How was it?</strong>
        {scoreText(draft.rating)}
      </div>
      <ScorePicker
        id="score"
        labelledBy="score-label"
        value={draft.rating}
        onChange={(v) => setField("rating", v)}
      />
      <div className="my-4 space-y-3">
        <TastingNoteChips
          notes={draft.tasting_notes}
          onChange={(v) => setField("tasting_notes", v)}
        />
        <Textarea
          aria-label="Tasting notes"
          placeholder="Add a note"
          className="bg-card"
          value={draft.tasting_notes}
          onChange={(e) => setField("tasting_notes", e.target.value)}
        />
      </div>
      {(error || disabled) && (
        <p role="alert" className="mb-2 text-destructive">
          {error || "Saving is disabled until the database reconnects."}
        </p>
      )}
      <button className="action" disabled={disabled || pending} onClick={submit}>
        {pending ? "Saving…" : draft.rating === null ? "Log without a score" : "Log shot"}
      </button>
    </fieldset>
  );
}

export function LogFlow({ shots, disabled }: { shots: Shot[]; disabled: boolean }) {
  const deleting = usePendingDeletes();
  const { beans, entries } = buildShotLog(shots.filter((shot) => !deleting.has(shot.id ?? -1)));
  const { session, save, clear } = useLogSession();
  const today = useToday();
  const params = useSearchParams();
  const [result, setResult] = useState<Result | null>(null);
  const [selected, select] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [issues, setIssues] = useState<{ field?: ShotField; message: string }[]>([]);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const current =
    session ??
    (params.has("new") && !selected
      ? setupFor(null)
      : setupFor(findBean(beans, selected ?? params.get("bean") ?? "") ?? beans[0] ?? null));
  const bean = findBean(beans, current.beanName ?? "");
  const { draft } = current;
  const historyShots = entriesForBean(entries, bean?.name ?? "").map((e) => e.shot);
  const target = sessionAim(current, historyShots);

  useEffect(() => {
    if (!today) return;
    const url = new URL(location.href);
    const from = url.searchParams.get("from");
    if (from === null) return;
    const template = /^\d+$/.test(from) ? shots.find((s) => s.id === Number(from)) : null;
    if (template && session?.step !== "pull")
      save(
        setupFor(
          findBean(beans, template.bean_name),
          template,
          bestShot(entriesForBean(entries, template.bean_name).map((e) => e.shot))?.shot,
        ),
      );
    url.searchParams.delete("from");
    window.history.replaceState(null, "", url);
  }, [today, params, shots, beans, entries, session, save]);

  useEffect(() => {
    if (session?.step !== "taste") return;
    if (!window.history.state?.taste) window.history.pushState({ taste: true }, "", location.href);
    function back() {
      if (session) save({ ...session, step: "setup" });
    }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [session, save]);

  if (!today) return null;
  const date = current.shotDate ?? today;
  function change(patch: Partial<LogSession>) {
    save({ ...current, ...patch });
    setError("");
    if (patch.step) window.scrollTo(0, 0);
  }
  const setField: SetField = (key, value) => {
    change({ draft: { ...draft, [key]: value } });
    setIssues((old) => old.filter((i) => i.field !== key));
  };
  const errorFor: ErrorFor = (field) => issues.find((issue) => issue.field === field)?.message;
  function validate(setupOnly: boolean) {
    const checked = checkShot(draft, date);
    const problems = checked.ok
      ? []
      : checked.issues.filter((i) => !setupOnly || !["yield", "brew_time"].includes(i.field ?? ""));
    setIssues(problems);
    if (!problems.length) return true;
    const first = problems[0].field;
    const step = first === "yield" || first === "brew_time" ? "taste" : "setup";
    change({ step });
    requestAnimationFrame(() => {
      const control = document.getElementById((first && FIELD_IDS[first]) || "");
      const details = control?.closest("details");
      if (details) details.open = true;
      control?.focus();
    });
    return false;
  }
  async function submit() {
    if (disabled || busy.current || !validate(false)) return;
    const checked = checkShot(draft, date);
    if (!checked.ok) return;
    busy.current = true;
    setPending(true);
    try {
      const response = await createShot(draft, date);
      if (!response.ok) {
        setError(response.error ?? "Could not log shot.");
        return;
      }
      select(checked.row.bean_name);
      clear();
      setResult({
        shot: { ...checked.row, id: null },
        prior: entriesForBean(entries, checked.row.bean_name).map((e) => e.shot),
      });
      window.scrollTo(0, 0);
    } catch {
      setError("Save unconfirmed. Check History before trying again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  if (result && !session)
    return (
      <ResultStep
        result={result}
        another={() => setResult(null)}
        color={bean?.color ?? "#f2a65a"}
      />
    );
  const form = { current, change, setField, errorFor, target };
  if (current.step === "pull")
    return (
      <PullStep current={current} target={target} save={save} color={bean?.color ?? "#f2a65a"} />
    );
  if (current.step !== "setup")
    return (
      <div style={{ "--bean": bean?.color ?? "#f2a65a" } as React.CSSProperties}>
        <TasteStep {...form} submit={submit} disabled={disabled} pending={pending} error={error} />
      </div>
    );
  return (
    <SetupStep
      {...form}
      bean={bean}
      today={today}
      recent={entries.map((e) => e.shot.grind_size)}
      proceed={(timer) => {
        if (validate(true)) change(timer ? startPull(current, Date.now()) : { step: "taste", overran: false });
      }}
    >
      <BeanPicker
        beans={beans}
        entries={entries}
        current={bean}
        choose={(b) => {
          setIssues([]);
          change(setupFor(b));
        }}
      >
        {[draft.roaster, draft.origin, roastAgeLabel(draft.roast_date, date)]
          .filter(Boolean)
          .join(", ")}
      </BeanPicker>
      <ScoreReminder shots={entries.map((e) => e.shot)} today={today} />
    </SetupStep>
  );
}
