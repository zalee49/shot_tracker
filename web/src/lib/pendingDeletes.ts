"use client";
import { useSyncExternalStore } from "react";
import { deleteShot } from "@/actions/shots";
import { toast } from "sonner";

const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
const sending = new Set<number>();
const empty = new Set<number>();
let pending = empty;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function publish() {
  pending = new Set([...timers.keys(), ...sending]);
  listeners.forEach((listener) => listener());
}
export function usePendingDeletes(): ReadonlySet<number> {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => empty,
  );
}
export function undoDelete(id: number) {
  if (!timers.has(id)) return;
  clearTimeout(timers.get(id));
  timers.delete(id);
  toast.dismiss("delete-" + id);
  publish();
}
export function deleteWithUndo(shotId: number, label: string) {
  if (pending.has(shotId)) return;
  const id = "delete-" + shotId;
  timers.set(
    shotId,
    setTimeout(async () => {
      sending.add(shotId);
      timers.delete(shotId);
      toast.dismiss(id);
      try {
        const result = await deleteShot(shotId);
        // Stay hidden: the list can still hold the old data for a moment, and IDs are never reused.
        if (result.ok) return;
        toast.error(result.error);
      } catch {
        toast.error("Deletion unconfirmed. Reload History to check.");
      }
      sending.delete(shotId);
      publish();
    }, 6000),
  );
  publish();
  toast(label + " will be deleted", {
    id,
    duration: Infinity,
    dismissible: false,
    action: { label: "Undo", onClick: () => undoDelete(shotId) },
  });
}
