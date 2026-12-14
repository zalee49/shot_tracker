"use server";

import { revalidatePath } from "next/cache";
import { checkShot, type ShotDraft } from "@/lib/intake";
import { insertShot, removeShot } from "@/lib/supabase";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function revalidateShotPages() {
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/insights");
}

export async function createShot(draft: ShotDraft, date: string): Promise<ActionResult> {
  const checked = checkShot(draft, date);
  if (!checked.ok) {
    return { ok: false, error: checked.error };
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
