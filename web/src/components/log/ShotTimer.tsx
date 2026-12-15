"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Square, TimerReset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RECIPE_LIMITS } from "@/lib/constants";

interface ShotTimerProps {
  brewTime: string;
  onUseTime: (brewTime: string) => void;
}

/** Whole seconds within the brew time limits; anything under a second counts as one. */
function brewSeconds(elapsedMs: number): string {
  const { min, max } = RECIPE_LIMITS.brew_time;
  return String(Math.min(max, Math.max(min, Math.round(elapsedMs / 1000))));
}

export function ShotTimer({ brewTime, onUseTime }: ShotTimerProps) {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef(0);
  const brewTimeAtStart = useRef("");

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setElapsedMs(performance.now() - startedAt.current);
    }, 100);
    return () => clearInterval(interval);
  }, [running]);

  function start() {
    startedAt.current = performance.now();
    brewTimeAtStart.current = brewTime;
    setElapsedMs(0);
    setRunning(true);
  }

  function stop() {
    const elapsed = performance.now() - startedAt.current;
    setElapsedMs(elapsed);
    setRunning(false);
    // Fill brew time unless it was typed or stepped while the shot ran.
    if (brewTime === brewTimeAtStart.current) onUseTime(brewSeconds(elapsed));
  }

  function reset() {
    setRunning(false);
    setElapsedMs(0);
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-2 py-1.5">
      <Button
        type="button"
        variant={running ? "secondary" : "default"}
        className="h-10 w-20"
        onClick={running ? stop : start}
      >
        {running ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
        {running ? "Stop" : "Start"}
      </Button>
      <span
        role="timer"
        aria-label="Shot timer"
        className="tnum min-w-0 flex-1 text-center text-lg font-semibold"
      >
        {(elapsedMs / 1000).toFixed(1)}s
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10"
        onClick={reset}
        disabled={!running && elapsedMs === 0}
        aria-label="Reset timer"
        title="Reset timer"
      >
        <RotateCcw />
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-10 bg-card"
        onClick={() => onUseTime(brewSeconds(elapsedMs))}
        disabled={running || elapsedMs === 0}
      >
        <TimerReset className="size-3.5" />
        Use time
      </Button>
    </div>
  );
}
