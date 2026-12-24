import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewShotRow } from "../shots";
import { fetchShots, insertShot, patchShot, removeShot } from "../supabase";

vi.mock("server-only", () => ({}));

const LOAD_ERROR = "Could not load shots from the database.";
const LOG_REFUSED = "Could not log the shot. Check the database connection and permissions.";
const DELETE_REFUSED = "Could not delete the shot. Check the database connection and permissions.";
const UPDATE_REFUSED = "Could not update the shot. Check the database connection and permissions.";
const LOG_UNKNOWN =
  "The database did not answer, so this shot may or may not have been saved. Check History before logging it again.";
const DELETE_UNKNOWN =
  "The database did not answer, so this shot may or may not have been deleted. Reload History to check.";
const UPDATE_UNKNOWN =
  "The database did not answer, so this shot may or may not have been updated. Reload History to check.";
const DELETE_UNCONFIRMED = "The database did not confirm that exactly one shot was deleted.";
const UPDATE_UNCONFIRMED = "The database did not confirm that exactly one shot was updated.";

const row: NewShotRow = {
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
  tasting_notes: "Private note",
};

const fetchMock = vi.fn<typeof fetch>();
const consoleError = vi.spyOn(console, "error");

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://stub.test");
  vi.stubEnv("SUPABASE_KEY", "stub-key");
  vi.stubGlobal("fetch", fetchMock);
  consoleError.mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  consoleError.mockReset();
});

describe("missing config", () => {
  it("reports a definite failure without sending a request", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_KEY", "");

    await expect(fetchShots()).resolves.toEqual({ shots: [], skippedRows: 0, error: LOAD_ERROR });
    await expect(insertShot(row)).resolves.toEqual({ error: LOG_REFUSED });
    await expect(removeShot(7)).resolves.toEqual({ error: DELETE_REFUSED });
    await expect(patchShot(7, row)).resolves.toEqual({ error: UPDATE_REFUSED });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("requests that succeed", () => {
  it("loads shots and counts unreadable rows", async () => {
    fetchMock.mockResolvedValue(json([{ id: 2, bean_name: "Kenya AA" }, null, "x", [1]]));

    const result = await fetchShots();
    expect(result).toMatchObject({ skippedRows: 3, error: null });
    expect(result.shots.map((shot) => shot.id)).toEqual([2]);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://stub.test/rest/v1/shots?order=id.desc",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
  });

  it("saves the row as sent", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));

    await expect(insertShot(row)).resolves.toEqual({ error: null });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://stub.test/rest/v1/shots",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(row),
        headers: {
          apikey: "stub-key",
          Authorization: "Bearer stub-key",
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
      }),
    );
  });

  it("deletes the requested shot", async () => {
    fetchMock.mockResolvedValue(json([{ id: 7 }]));

    await expect(removeShot(7)).resolves.toEqual({ error: null });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://stub.test/rest/v1/shots?id=eq.7&select=id",
      expect.objectContaining({
        method: "DELETE",
        headers: expect.objectContaining({ Prefer: "return=representation" }),
      }),
    );
  });

  it("updates the requested shot with the row as sent", async () => {
    fetchMock.mockResolvedValue(json([{ id: 7 }]));

    await expect(patchShot(7, row)).resolves.toEqual({ error: null });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://stub.test/rest/v1/shots?id=eq.7&select=id",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify(row),
        headers: expect.objectContaining({ Prefer: "return=representation" }),
      }),
    );
  });

  it("sends the same update again when retried with the same row", async () => {
    fetchMock.mockImplementation(async () => json([{ id: 7 }]));

    await patchShot(7, row);
    await patchShot(7, row);
    const [first, second] = fetchMock.mock.calls;
    expect(second[0]).toBe(first[0]);
    expect(second[1]?.method).toBe("PATCH");
    expect(second[1]?.body).toBe(first[1]?.body);
  });
});

describe("requests that fail", () => {
  it("says nothing changed on a 4xx and logs the database's message", async () => {
    fetchMock.mockImplementation(async () => json({ message: "permission denied" }, 403));

    await expect(fetchShots()).resolves.toEqual({ shots: [], skippedRows: 0, error: LOAD_ERROR });
    await expect(insertShot(row)).resolves.toEqual({ error: LOG_REFUSED });
    await expect(removeShot(7)).resolves.toEqual({ error: DELETE_REFUSED });
    await expect(patchShot(7, row)).resolves.toEqual({ error: UPDATE_REFUSED });
    expect(consoleError).toHaveBeenCalledWith("Supabase insertShot failed", {
      status: 403,
      message: "permission denied",
    });
    expect(consoleError).toHaveBeenCalledWith("Supabase patchShot failed", {
      status: 403,
      message: "permission denied",
    });
  });

  it.each([
    ["5xx", async () => new Response("<html>", { status: 503 })],
    ["timeout", async () => Promise.reject(new DOMException("Timed out", "TimeoutError"))],
    ["network failure", async () => Promise.reject(new TypeError("fetch failed"))],
  ])("says the change may have gone through on a %s, without retrying", async (_name, respond) => {
    fetchMock.mockImplementation(respond);

    await expect(fetchShots()).resolves.toEqual({ shots: [], skippedRows: 0, error: LOAD_ERROR });
    await expect(insertShot(row)).resolves.toEqual({ error: LOG_UNKNOWN });
    await expect(removeShot(7)).resolves.toEqual({ error: DELETE_UNKNOWN });
    await expect(patchShot(7, row)).resolves.toEqual({ error: UPDATE_UNKNOWN });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("never logs the key or the shot", async () => {
    fetchMock.mockRejectedValue(new TypeError('"Bearer stub-key" is an invalid header value.'));

    await insertShot(row);
    await patchShot(7, row);
    const logged = JSON.stringify(consoleError.mock.calls);
    expect(logged).toContain("TypeError");
    expect(logged).not.toContain("stub-key");
    expect(logged).not.toContain("Private note");
  });
});

describe("unexpected response bodies", () => {
  it.each([
    ["an object", () => json({ message: "no" })],
    ["unreadable", () => new Response("<html>")],
  ])("refuses a shot list that is %s", async (_name, respond) => {
    fetchMock.mockResolvedValue(respond());

    await expect(fetchShots()).resolves.toEqual({
      shots: [],
      skippedRows: 0,
      error: "The database returned an unexpected response.",
    });
  });

  it.each([
    ["no rows", () => json([])],
    ["another id", () => json([{ id: 8 }])],
    ["two rows", () => json([{ id: 7 }, { id: 8 }])],
    ["a null row", () => json([null])],
    ["an unreadable body", () => new Response("<html>")],
  ])("does not confirm a delete that returns %s", async (_name, respond) => {
    fetchMock.mockResolvedValue(respond());

    await expect(removeShot(7)).resolves.toEqual({ error: DELETE_UNCONFIRMED });
  });

  it.each([
    ["no rows", () => json([])],
    ["another id", () => json([{ id: 8 }])],
    ["two rows", () => json([{ id: 7 }, { id: 8 }])],
    ["a null row", () => json([null])],
    ["an unreadable body", () => new Response("<html>")],
  ])("does not confirm an update that returns %s", async (_name, respond) => {
    fetchMock.mockResolvedValue(respond());

    await expect(patchShot(7, row)).resolves.toEqual({ error: UPDATE_UNCONFIRMED });
    expect(consoleError).toHaveBeenCalledWith("Supabase patchShot failed", {
      status: 200,
      message: "The updated row was not confirmed",
    });
  });
});

it("sends only the two rating fields", async () => {
  fetchMock.mockResolvedValue(json([{id:4}]));
  await patchShot(4,{rating:9,tasting_notes:"Sweet"});
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({rating:9,tasting_notes:"Sweet"});
});
