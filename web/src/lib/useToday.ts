"use client";

import { useSyncExternalStore } from "react";
import { todayISO } from "./format";

function subscribeToNothing() {
  return () => {};
}

/** Today in the browser's time zone; `null` while server rendering so hydration matches. */
export function useToday(): string | null {
  return useSyncExternalStore(subscribeToNothing, todayISO, () => null);
}
