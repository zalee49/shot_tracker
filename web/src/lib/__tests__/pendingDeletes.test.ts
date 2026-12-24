import { vi, it, expect, afterEach } from "vitest";
import { toast } from "sonner";
import { deleteShot } from "@/actions/shots";
import { deleteWithUndo, undoDelete } from "../pendingDeletes";
vi.mock("@/actions/shots", () => ({ deleteShot: vi.fn(async () => ({ ok: true })) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn(), error: vi.fn() }) }));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
it("undo and duplicate presses leave just one independent request", async () => {
  vi.useFakeTimers();
  deleteWithUndo(1, "A");
  deleteWithUndo(2, "B");
  deleteWithUndo(2, "B");
  undoDelete(1);
  await vi.advanceTimersByTimeAsync(5999);
  expect(deleteShot).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(deleteShot).toHaveBeenCalledExactlyOnceWith(2);
  deleteWithUndo(2, "B"); // Still hidden after success, so the stale row cannot come back.
  expect(toast).toHaveBeenCalledTimes(2);
});
it("restores failed deletes and allows a retry", async () => {
  vi.useFakeTimers();
  vi.mocked(deleteShot).mockResolvedValueOnce({ ok: false, error: "Refused" });
  deleteWithUndo(3, "A");
  await vi.advanceTimersByTimeAsync(6000);
  expect(toast.error).toHaveBeenCalledWith("Refused");
  deleteWithUndo(3, "A");
  expect(toast).toHaveBeenCalledTimes(2);
  undoDelete(3);
});
