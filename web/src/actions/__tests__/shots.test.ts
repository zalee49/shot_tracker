import { afterEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { createShot, deleteShot } from "../shots";
import type { ShotDraft } from "@/lib/intake";
import { insertShot, removeShot } from "@/lib/supabase";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase", () => ({
  insertShot: vi.fn(),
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
    });
    await expect(createShot({ ...validDraft, brew_time: "0" }, "2026-07-07")).resolves.toEqual({
      ok: false,
      error: "Brew time must be a whole number of seconds from 1 to 120.",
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
