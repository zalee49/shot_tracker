import { normalizeText, type Shot } from "./shots";

export const blankColor = "#c9cfd1";
const colors = [
  "#f2a65a",
  "#5fb3a3",
  "#9aa8ec",
  "#ee8fa6",
  "#b7cc52",
  "#72b7e6",
  "#f0826a",
  "#c79be0",
  "#d6b98c",
  "#f0cb45",
];

export function beanKey(name: string) {
  return normalizeText(name).toLowerCase();
}

export function beanColors(shots: Shot[]) {
  const assigned = new Map<string, string>();
  for (const shot of [...shots].sort(
    (a, b) =>
      (a.id ?? Infinity) - (b.id ?? Infinity) ||
      beanKey(a.bean_name).localeCompare(beanKey(b.bean_name)),
  )) {
    const key = beanKey(shot.bean_name);
    if (key && !assigned.has(key)) assigned.set(key, colors[assigned.size % colors.length]);
  }
  assigned.set("", blankColor);
  return assigned;
}
