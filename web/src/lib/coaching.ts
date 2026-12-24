export function brewRatio(yieldG: number | null, dose: number | null): number | null {
  if (yieldG === null || dose === null || dose <= 0) return null;
  return yieldG / dose;
}

export function formatRatio(ratio: number | null): string {
  return ratio === null ? "—" : `1:${Number(ratio.toFixed(2))}`;
}
