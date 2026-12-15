"use client";

import { useId } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTargetRatio } from "@/lib/useTargetRatio";

interface TargetRatioPopoverProps {
  /** Text for a compact trigger button; without it the trigger is an icon button. */
  triggerLabel?: string;
}

export function TargetRatioPopover({ triggerLabel }: TargetRatioPopoverProps) {
  const [targetRatio, setTargetRatio] = useTargetRatio();
  const inputId = useId();

  return (
    <Popover>
      <PopoverTrigger asChild>
        {triggerLabel ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="tnum h-9 bg-card text-xs"
            title="Target brew ratio"
          >
            <SlidersHorizontal className="size-3.5" />
            {triggerLabel}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 bg-card"
            title="Target brew ratio"
          >
            <SlidersHorizontal className="size-4" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-2">
        <Label htmlFor={inputId}>Target brew ratio</Label>
        <Input
          id={inputId}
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
  );
}
