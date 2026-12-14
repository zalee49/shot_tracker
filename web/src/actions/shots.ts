"use server";

import { revalidatePath } from "next/cache";
import { checkShot, type ShotDraft } from "@/lib/intake";
import { insertShot, removeShot } from "@/lib/supabase";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function createShot(draft: ShotDraft, date: string): Promise<ActionResult> {
  const checked = checkShot(draft, date);
  if (!checked.ok) {
    return { ok: false, error: checked.error };
  }

  try {
    await insertShot(checked.row);
  } catch (error) {
    const detail =
      error instanceof Error && error.message
        ? error.message
        : "Check the Supabase connection and table permissions.";
    return { ok: false, error: `Could not log the shot. ${detail}` };
  }

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/insights");
  return { ok: true };
}

export async function deleteShot(shotId: number): Promise<ActionResult> {
  if (!Number.isInteger(shotId) || shotId < 0) {
    return { ok: false, error: "Could not delete this shot because its ID is invalid." };
  }

  const result = await removeShot(shotId);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/insights");
  return { ok: true };
}
