import { afterEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { createShot, deleteShot, rateShot, updateShot } from "../shots";
import type { ShotDraft } from "@/lib/intake";
import { insertShot, patchShot, removeShot } from "@/lib/supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase", () => ({
  insertShot: vi.fn(),
  patchShot: vi.fn(),
  removeShot: vi.fn(),
}));

const validDraft: ShotDraft = {
  bean_name: "Kenya AA",
  roaster: "Test Roaster",
  origin: "Kenya",
  roast_level: "Light",
  process_method: "Washed",
  roast_date: "",
  dose: "18",
  yield: "36",
  brew_time: "28",
  temperature: "93",
  grind_size: "11",
  adjustments: ["Same"],
  rating: 6,
  tasting_notes: "",
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("createShot validation", () => {
  it("rejects zero recipe numbers before inserting", async () => {
    await expect(createShot({ ...validDraft, yield: "0" }, "2026-07-07")).resolves.toEqual({
      ok: false,
      error: "Yield must be between 0.1 and 100 g.",
      field: "yield",
    });
    await expect(createShot({ ...validDraft, brew_time: "0" }, "2026-07-07")).resolves.toEqual({
      ok: false,
      error: "Brew time must be a whole number of seconds from 1 to 120.",
      field: "brew_time",
    });
    expect(insertShot).not.toHaveBeenCalled();
  });

  it("inserts the checked row for a valid draft", async () => {
    vi.mocked(insertShot).mockResolvedValue({ error: null });

    await expect(createShot(validDraft, "2026-07-07")).resolves.toEqual({ ok: true });
    expect(insertShot).toHaveBeenCalledExactlyOnceWith({
      date: "2026-07-07",
      bean_name: "Kenya AA",
      roaster: "Test Roaster",
      origin: "Kenya",
      roast_level: "Light",
      process_method: "Washed",
      roast_date: null,
      dose: 18,
      yield: 36,
      brew_time: 28,
      grind_size: "11",
      grind_direction: "Same",
      temperature: 93,
      rating: 6,
      tasting_notes: "",
    });
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });

  it("passes database save failures through", async () => {
    const error = "Could not log the shot. Check the database connection and permissions.";
    vi.mocked(insertShot).mockResolvedValue({ error });

    await expect(createShot(validDraft, "2026-07-07")).resolves.toEqual({ ok: false, error });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("deleteShot validation", () => {
  it("passes database delete failures through", async () => {
    vi.mocked(removeShot).mockResolvedValue({
      error: "Could not delete the shot. Check the database connection and permissions.",
    });

    await expect(deleteShot(7)).resolves.toEqual({
      ok: false,
      error: "Could not delete the shot. Check the database connection and permissions.",
    });
  });
});

describe("updateShot validation", () => {
  it.each([7.5, -1, Number.NaN])("refuses shot ID %s before updating", async (shotId) => {
    await expect(updateShot(shotId, validDraft, "2026-07-07")).resolves.toEqual({
      ok: false,
      error: "Could not update this shot because its ID is invalid.",
    });
    expect(patchShot).not.toHaveBeenCalled();
  });

  it("names the failing field before updating", async () => {
    await expect(updateShot(7, { ...validDraft, dose: "0" }, "2026-07-07")).resolves.toEqual({
      ok: false,
      error: "Dose must be between 0.1 and 30 g.",
      field: "dose",
    });
    await expect(updateShot(7, validDraft, "07/07/2026")).resolves.toMatchObject({
      ok: false,
      field: "date",
    });
    expect(patchShot).not.toHaveBeenCalled();
  });

  it("passes database update failures through without revalidating", async () => {
    const error =
      "The database did not answer, so this shot may or may not have been updated. Reload History to check.";
    vi.mocked(patchShot).mockResolvedValue({ error });

    await expect(updateShot(7, validDraft, "2026-07-07")).resolves.toEqual({ ok: false, error });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("updates the shot with the checked row and revalidates every shot page", async () => {
    vi.mocked(patchShot).mockResolvedValue({ error: null });

    await expect(
      updateShot(7, { ...validDraft, tasting_notes: "Sweet" }, "2026-07-01"),
    ).resolves.toEqual({ ok: true });
    expect(patchShot).toHaveBeenCalledExactlyOnceWith(
      7,
      expect.objectContaining({ date: "2026-07-01", tasting_notes: "Sweet" }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/history");
    expect(revalidatePath).toHaveBeenCalledWith("/insights");
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });
});

it("rates only with a valid ID, score and notes", async () => {
  for (const args of [[-1,5,""],[1,0,""],[1,11,""],[1,5.5,""],[1,5,null]] as [number,number,string][]) {
    expect((await rateShot(...args)).ok).toBe(false);
  }
  vi.mocked(patchShot).mockResolvedValue({error:null});
  await rateShot(4,8,"Berry");
  expect(patchShot).toHaveBeenCalledExactlyOnceWith(4,{rating:8,tasting_notes:"Berry"});
  expect(revalidatePath).toHaveBeenCalledTimes(3);
});

it("leaves legacy adjustment text untouched during an edit", async () => {
  vi.mocked(patchShot).mockResolvedValue({ error: null });
  await updateShot(7, validDraft, "2026-07-07");
  expect(vi.mocked(patchShot).mock.calls[0][1]).not.toHaveProperty("grind_direction");
});
