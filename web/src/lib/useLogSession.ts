"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseSession, type LogSession } from "./logSession";

const key = "log_session";
const listeners = new Set<() => void>();
let memory: string | null = null;
let blocked = false;

function read() {
  if (!blocked) {
    try {
      return localStorage.getItem(key);
    } catch {
      blocked = true;
    }
  }
  return memory;
}

function write(value: string | null) {
  memory = value;
  if (!blocked) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      blocked = true;
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function save(next: LogSession) {
  write(JSON.stringify({ ...next, savedAt: Date.now() }));
}
function clear() {
  write(null);
}
function snapshot(raw: string | null) {
  return parseSession(raw, Date.now());
}

export function useLogSession() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  // Parse when the stored string changes, never cache stale wall-clock values across mounts.
  const session = useMemo(() => snapshot(raw), [raw]);
  return { session, save, clear };
}
