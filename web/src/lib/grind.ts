import { normalizeText } from "./shots";

export function parseGrindSize(value: unknown): number | null {
  const text = normalizeText(value);
  if (!text) return null;
  const match = text.match(/-?(?:\d+\.\d+|\.\d+|\d+)/);
  if (!match) return null;
  return parseFloat(match[0]);
}

function numeric(value: string) {
  return /^(?:\d+\.?\d*|\.\d+)$/.test(value.trim()) && Number.isFinite(Number(value));
}
export function grindStep(recent: string[]) {
  const places = recent
    .filter(numeric)
    .slice(0, 20)
    .map((value) => value.trim().split(".")[1]?.length ?? 0);
  return [1, 0.1, 0.01][Math.min(2, Math.max(0, ...places))];
}
export function stepGrind(current: string, step: number, delta: 1 | -1): string | null {
  if (!numeric(current)) return null;
  const next = String(Number(Math.max(0, Number(current) + delta * step).toFixed(8)));
  return current.trim().startsWith(".") ? next.replace(/^0\./, ".") : next;
}
