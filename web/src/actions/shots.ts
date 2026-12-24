"use server";

import { revalidatePath } from "next/cache";
import { checkShot, type ShotDraft, type ShotField } from "@/lib/intake";
import { insertShot, patchShot, removeShot } from "@/lib/supabase";

export interface ActionResult {
  ok: boolean;
  error?: string;
  field?: ShotField;
}

function revalidateShotPages() {
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/insights");
}

export async function createShot(draft: ShotDraft, date: string): Promise<ActionResult> {
  const checked = checkShot(draft, date);
  if (!checked.ok) {
    return { ok: false, error: checked.error, field: checked.field };
  }

  const { error } = await insertShot(checked.row);
  if (error !== null) {
    return { ok: false, error };
  }

  revalidateShotPages();
  return { ok: true };
}

export async function deleteShot(shotId: number): Promise<ActionResult> {
  if (!Number.isInteger(shotId) || shotId < 0) {
    return { ok: false, error: "Could not delete this shot because its ID is invalid." };
  }

  const { error } = await removeShot(shotId);
  if (error !== null) {
    return { ok: false, error };
  }

  revalidateShotPages();
  return { ok: true };
}

export async function updateShot(
  shotId: number,
  draft: ShotDraft,
  date: string,
): Promise<ActionResult> {
  if (!Number.isInteger(shotId) || shotId < 0) {
    return { ok: false, error: "Could not update this shot because its ID is invalid." };
  }

  const checked = checkShot(draft, date);
  if (!checked.ok) {
    return { ok: false, error: checked.error, field: checked.field };
  }

  const changes: Partial<typeof checked.row> = checked.row;
  delete changes.grind_direction; // Preserve legacy adjustments verbatim.
  const { error } = await patchShot(shotId, changes);
  if (error !== null) {
    return { ok: false, error };
  }

  revalidateShotPages();
  return { ok: true };
}

export async function rateShot(shotId: number, rating: number, tastingNotes: string): Promise<ActionResult> {
  if (!Number.isSafeInteger(shotId) || shotId < 0 || typeof tastingNotes !== "string" ||
      !Number.isInteger(rating) || rating < 1 || rating > 10) {
    return { ok: false, error: "Check the shot, score and tasting notes. Nothing was saved." };
  }
  const { error } = await patchShot(shotId, { rating, tasting_notes: tastingNotes });
  if (error !== null) return { ok: false, error };
  revalidateShotPages();
  return { ok: true };
}
