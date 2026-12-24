import "server-only";
import { unstable_rethrow } from "next/navigation";
import { normalizeShot, type NewShotRow, type Shot } from "./shots";

type DatabaseResult =
  | { status: "ok"; response: Response }
  | { status: "refused" } // nothing changed
  | { status: "unanswered" }; // a write may or may not have gone through

interface DatabaseRequest {
  query?: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  prefer?: string;
  body?: string;
  cache?: RequestCache;
}

/** Log a failure for the operator. Never pass the key, the headers or a shot. */
function logFailure(operation: string, status: number | null, message: string) {
  console.error(`Supabase ${operation} failed`, { status, message });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function databaseMessage(body: unknown): string {
  const message = (body as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" ? message : "No message from the database";
}

/** Fetch errors can quote the key (an invalid header value does), so keep only their name and code. */
function fetchErrorLabel(error: unknown): string {
  if (!(error instanceof Error)) return "Unknown error";
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${error.name} (${code})` : error.name;
}

async function requestShots(
  operation: string,
  { query = "", method = "GET", prefer, body, cache }: DatabaseRequest,
): Promise<DatabaseResult> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  if (!url || !key) {
    logFailure(operation, null, "SUPABASE_URL and SUPABASE_KEY must be set");
    return { status: "refused" };
  }

  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (prefer) headers.Prefer = prefer;

  let response: Response;
  try {
    response = await fetch(`${url}/rest/v1/shots${query}`, {
      method,
      headers,
      body,
      cache,
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    // During a build, Next.js throws here to mark the page dynamic; that is not a database failure.
    unstable_rethrow(error);
    logFailure(operation, null, fetchErrorLabel(error));
    return { status: "unanswered" };
  }

  if (!response.ok) {
    logFailure(operation, response.status, databaseMessage(await readJson(response)));
    const refused = response.status >= 400 && response.status < 500;
    return { status: refused ? "refused" : "unanswered" };
  }
  return { status: "ok", response };
}

export interface ShotsResult {
  shots: Shot[];
  skippedRows: number;
  error: string | null;
}

export async function fetchShots(): Promise<ShotsResult> {
  const result = await requestShots("fetchShots", {
    query: "?order=id.desc",
    cache: "no-store",
  });
  if (result.status !== "ok") {
    return { shots: [], skippedRows: 0, error: "Could not load shots from the database." };
  }

  const data = await readJson(result.response);
  if (!Array.isArray(data)) {
    logFailure("fetchShots", result.response.status, "The response body was not a list");
    return { shots: [], skippedRows: 0, error: "The database returned an unexpected response." };
  }

  const shots: Shot[] = [];
  let skippedRows = 0;
  for (const row of data) {
    const shot = normalizeShot(row);
    if (shot === null) {
      skippedRows += 1;
    } else {
      shots.push(shot);
    }
  }
  return { shots, skippedRows, error: null };
}

export async function insertShot(row: NewShotRow): Promise<{ error: string | null }> {
  const result = await requestShots("insertShot", {
    method: "POST",
    prefer: "return=minimal",
    body: JSON.stringify(row),
  });
  switch (result.status) {
    case "ok":
      return { error: null };
    case "refused":
      return {
        error: "Could not log the shot. Check the database connection and permissions.",
      };
    case "unanswered":
      return {
        error:
          "The database did not answer, so this shot may or may not have been saved. Check History before logging it again.",
      };
  }
}

export async function removeShot(shotId: number): Promise<{ error: string | null }> {
  const result = await requestShots("removeShot", {
    query: `?id=eq.${shotId}&select=id`,
    method: "DELETE",
    prefer: "return=representation",
  });
  switch (result.status) {
    case "refused":
      return {
        error: "Could not delete the shot. Check the database connection and permissions.",
      };
    case "unanswered":
      return {
        error:
          "The database did not answer, so this shot may or may not have been deleted. Reload History to check.",
      };
  }

  const deletedRows = await readJson(result.response);
  if (!Array.isArray(deletedRows) || deletedRows.length !== 1 || deletedRows[0]?.id !== shotId) {
    logFailure("removeShot", result.response.status, "The deleted row was not confirmed");
    return { error: "The database did not confirm that exactly one shot was deleted." };
  }
  return { error: null };
}

export async function patchShot(
  shotId: number,
  row: Partial<NewShotRow>,
): Promise<{ error: string | null }> {
  const result = await requestShots("patchShot", {
    query: `?id=eq.${shotId}&select=id`,
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify(row),
  });
  switch (result.status) {
    case "refused":
      return {
        error: "Could not update the shot. Check the database connection and permissions.",
      };
    case "unanswered":
      return {
        error:
          "The database did not answer, so this shot may or may not have been updated. Reload History to check.",
      };
  }

  const updatedRows = await readJson(result.response);
  if (!Array.isArray(updatedRows) || updatedRows.length !== 1 || updatedRows[0]?.id !== shotId) {
    logFailure("patchShot", result.response.status, "The updated row was not confirmed");
    return { error: "The database did not confirm that exactly one shot was updated." };
  }
  return { error: null };
}
