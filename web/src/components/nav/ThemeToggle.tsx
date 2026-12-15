"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const THEMES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

const BUTTON_CLASS =
  "grid size-9 shrink-0 place-items-center rounded-lg text-stone-300 transition-colors hover:bg-white/5 hover:text-white";

function subscribeToNothing() {
  return () => {};
}

/** `false` while server rendering and hydrating, so the stored theme never causes a mismatch. */
function useMounted(): boolean {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

/** Cycles System → Light → Dark. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <span className={BUTTON_CLASS} aria-hidden="true" />;
  }

  const index = Math.max(0, THEMES.findIndex((option) => option.value === theme));
  const current = THEMES[index];
  const next = THEMES[(index + 1) % THEMES.length];
  const Icon = current.icon;
  const label = `Theme: ${current.label}. Switch to ${next.label}.`;

  return (
    <button
      type="button"
      onClick={() => setTheme(next.value)}
      className={BUTTON_CLASS}
      aria-label={label}
      title={label}
    >
      <Icon className="size-4" />
    </button>
  );
}
