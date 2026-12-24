import { useEffect, useRef, useState } from "react";
import { FieldError, invalidProps } from "../shot/fields";

function StepButton({
  step,
  label,
  children,
}: {
  step: () => void;
  label: string;
  children: string;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(step);
  const repeated = useRef(false);
  useEffect(() => {
    latest.current = step;
  }, [step]);
  function end() {
    clearTimeout(timer.current);
  }
  useEffect(() => end, []);
  function hold(event: React.PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    repeated.current = false;
    const start = Date.now();
    function repeat() {
      repeated.current = true;
      latest.current();
      timer.current = setTimeout(repeat, Date.now() - start > 1000 ? 65 : 160);
    }
    timer.current = setTimeout(repeat, 400);
  }
  return (
    <button
      className="size-12 touch-none rounded-full border border-input bg-card text-2xl select-none"
      type="button"
      aria-label={label}
      onPointerDown={hold}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onPointerUp={end}
      onClick={(e) => {
        if (!repeated.current || !e.detail) step();
      }}
    >
      {children}
    </button>
  );
}

export function StepperRow({
  id,
  label,
  hint,
  value,
  change,
  step,
  unit,
  error,
  placeholder,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  value: string;
  change: (value: string) => void;
  step?: (delta: 1 | -1) => void;
  unit?: string;
  error?: string;
  placeholder?: string;
}) {
  // A cleared field stays empty while typing, even when the caller falls back to a suggestion.
  const [cleared, setCleared] = useState(false);
  return (
    <div className="border-b py-2">
      <div className="flex items-center justify-between gap-1">
        <div>
          <label htmlFor={id} className="text-base font-semibold">
            {label}
          </label>
          <div className="text-[13px] text-muted-foreground">{hint}</div>
        </div>
        <div className="flex items-center gap-1">
          {step && (
            <StepButton label={"Decrease " + label} step={() => step(-1)}>
              −
            </StepButton>
          )}
          <div className="flex items-center rounded-xl border border-input bg-card px-1 focus-within:ring-2">
            <input
              id={id}
              inputMode={unit ? "decimal" : "text"}
              className={
                (step ? "w-[70px] " : "w-36 ") +
                "text-center text-[30px] leading-none font-bold outline-none [font-stretch:84%]"
              }
              value={cleared ? "" : value}
              onFocus={(e) => e.target.select()}
              placeholder={placeholder}
              onBlur={() => setCleared(false)}
              onChange={(e) => {
                setCleared(e.target.value === "");
                change(e.target.value);
              }}
              {...invalidProps(id, error)}
            />
            {unit}
          </div>
          {step && (
            <StepButton label={"Increase " + label} step={() => step(1)}>
              +
            </StepButton>
          )}
        </div>
      </div>
      <FieldError id={id} error={error} />
    </div>
  );
}
