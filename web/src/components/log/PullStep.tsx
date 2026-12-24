import { useEffect, useRef, useState } from "react";
import { cancelPull, stopPull, type LogSession, type sessionAim } from "@/lib/logSession";

export function PullStep({
  current,
  target,
  color,
  save,
}: {
  current: LogSession;
  target: ReturnType<typeof sessionAim>;
  color: string;
  save: (session: LogSession) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const stop = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    stop.current?.focus();
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    async function wake() {
      if (document.hidden || !navigator.wakeLock || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (disposed) await next.release();
        else lock = next;
      } catch {
        /* A wake lock is optional. */
      }
    }
    void wake();
    document.addEventListener("visibilitychange", wake);
    return () => {
      disposed = true;
      modal.close();
      void lock?.release();
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick() {
      const now = Date.now();
      const seconds = (now - current.timerStartedAt!) / 1000;
      if (seconds > 120 || seconds < 0) save(stopPull(current, now));
      else setElapsed(reduced ? Math.floor(seconds) : seconds);
    }
    tick();
    const timer = setInterval(tick, reduced ? 1000 : 40);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [current, save]);
  const top = Math.max(0, 100 - (79 * elapsed) / (target.time || 28)) + "%";
  const label =
    (target.best?.shot.brew_time ? "Best shot" : "Starting point") + ", " + target.time + " s";
  const display = (
    <>
      <div className="absolute inset-x-5 top-[max(6%,env(safe-area-inset-top))] flex justify-between gap-2 text-base">
        <b>{current.draft.bean_name}</b>
        <span>
          {current.draft.dose} g in, {target.grams} g out
        </span>
      </div>
      <div className="absolute inset-x-0 top-[21%] border-t-2 border-dashed border-current px-5 py-1 font-semibold">
        {label}
      </div>
      <div className="absolute inset-x-0 top-[46%] -translate-y-1/2 text-center text-[min(53vw,26dvh)] leading-none font-[750] tracking-tight [font-stretch:72%]">
        {Math.floor(elapsed)}
      </div>
    </>
  );
  return (
    <dialog
      ref={dialog}
      aria-label="Shot timer"
      onCancel={(e) => {
        e.preventDefault();
        save(cancelPull(current));
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#17191c] text-white"
    >
      <div aria-hidden>
        {display}
        <div
          className="absolute inset-0 text-[#17191c]"
          style={{ background: color, clipPath: "inset(" + top + " 0 0)" }}
        >
          {display}
        </div>
      </div>
      <div className="absolute inset-x-5 bottom-[max(10px,env(safe-area-inset-bottom))] mx-auto max-w-xl">
        <span id="started" className="sr-only">
          Shot started. {label}
        </span>
        <button
          ref={stop}
          aria-describedby="started"
          className="w-full rounded-[32px] border-2 border-white bg-[#17191c] text-[26px] font-bold"
          style={{ height: 120 }}
          onClick={() => save(stopPull(current, Date.now()))}
        >
          Stop
        </button>
        <button
          className="mx-auto mt-2 block rounded-full bg-[#17191c] px-6 font-semibold"
          onClick={() => save(cancelPull(current))}
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}
