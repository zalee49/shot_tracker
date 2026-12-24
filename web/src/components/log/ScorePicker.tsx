"use client";

import { useRef } from "react";
import { RECIPE_LIMITS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ScorePickerProps {
  id: string;
  labelledBy: string;
  value: number | null;
  onChange: (value: number) => void;
}

const { min: MIN_SCORE, max: MAX_SCORE } = RECIPE_LIMITS.rating;
const SCORES = Array.from({ length: MAX_SCORE - MIN_SCORE + 1 }, (_, index) => MIN_SCORE + index);

function activeTier(score: number): string {
  if (score >= 8) return "border-success bg-success text-background";
  if (score >= 5) return "border-primary bg-primary text-primary-foreground";
  return "border-warning bg-warning text-background";
}

export function ScorePicker({ id, labelledBy, value, onChange }: ScorePickerProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function choose(score: number) {
    onChange(score);
    buttons.current[score - MIN_SCORE]?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent, score: number) {
    let next: number;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = score === MAX_SCORE ? MIN_SCORE : score + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = score === MIN_SCORE ? MAX_SCORE : score - 1;
    } else if (event.key === "Home") {
      next = MIN_SCORE;
    } else if (event.key === "End") {
      next = MAX_SCORE;
    } else {
      return;
    }
    event.preventDefault();
    choose(next);
  }

  return (
    <div id={id} role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-5 gap-2">
      {SCORES.map((score) => {
        const active = score === value;
        return (
          <button
            key={score}
            ref={(element) => {
              buttons.current[score - MIN_SCORE] = element;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Score ${score}`}
            tabIndex={score === (value ?? MIN_SCORE) ? 0 : -1}
            onClick={() => onChange(score)}
            onKeyDown={(event) => handleKeyDown(event, score)}
            className={cn(
              "tnum min-h-10 min-w-10 rounded-lg border text-base font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? activeTier(score)
                : "border-input bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {score}
          </button>
        );
      })}
    </div>
  );
}
