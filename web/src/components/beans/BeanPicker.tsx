"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { bestShot } from "@/lib/best";
import { displayDate, roastAgeLabel, scoreText } from "@/lib/format";
import { type Bean, entriesForBean, type LogEntry } from "@/lib/shotLog";
import { useToday } from "@/lib/useToday";

export function BeanPicker({
  beans,
  entries,
  current,
  choose,
  children,
}: {
  beans: Bean[];
  entries: LogEntry[];
  current: Bean | null;
  choose: (bean: Bean | null) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const today = useToday();
  function pick(bean: Bean | null) {
    setOpen(false);
    choose(bean);
  }
  const list = (
    <div className="divide-y">
      <button className="w-full text-left font-semibold" onClick={() => pick(null)}>
        + New bean
      </button>
      {beans.map((bean) => {
        const best = bestShot(entriesForBean(entries, bean.name).map((e) => e.shot));
        return (
          <button
            key={bean.name}
            className="flex w-full items-center gap-3 py-3 text-left"
            onClick={() => pick(bean)}
          >
            <span className="size-6 shrink-0 rounded-full" style={{ background: bean.color }} />
            <span className="flex-1 break-words">
              <strong>{bean.name}</strong>
              <span className="block text-sm text-muted-foreground">
                {[
                  displayDate(bean.latestShot.date),
                  roastAgeLabel(bean.latestShot.roast_date, today),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span>{best ? "Best " + scoreText(best.shot.rating) : "Not scored"}</span>
          </button>
        );
      })}
    </div>
  );
  const trigger = (
    <button
      className="page-title flex w-full items-center justify-between text-left"
      onClick={() => setMobile(innerWidth < 768)}
    >
      {current?.name ?? "New bean"}
      <ChevronDown className="size-7 shrink-0" />
    </button>
  );
  return (
    <header className="bean-head" style={{ background: current?.color ?? "#f2a65a" }}>
      <h1>
        {mobile ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="h-dvh max-w-full content-start overflow-auto rounded-none pt-[max(1.5rem,env(safe-area-inset-top))] sm:max-w-full">
              <DialogTitle>Choose a bean</DialogTitle>
              <DialogDescription className="sr-only">Most recently used first</DialogDescription>
              {list}
            </DialogContent>
          </Dialog>
        ) : (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <PopoverContent className="max-h-[65dvh] w-96 overflow-auto px-4">
              {list}
            </PopoverContent>
          </Popover>
        )}
      </h1>
      {children}
    </header>
  );
}
