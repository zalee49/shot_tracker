import { startDraft, draftFromShot } from "./intake";
import type { Bean } from "./shotLog";
import type { Shot } from "./shots";
import { aimFor } from "./best";
import type { ShotDraft } from "./intake";
import { z } from "zod";
import { ADJUSTMENT_OPTIONS } from "./constants";
import { normalizeDate } from "./shots";

const text = z.string();
const timestamp = z.number().int().nonnegative();
const schema = z.object({
  version: z.literal(1),
  savedAt: timestamp,
  step: z.enum(["setup", "pull", "taste"]),
  beanName: text.nullable(),
  aim: text,
  shotDate: text.refine((v) => !v || normalizeDate(v) === v).nullable(),
  timerStartedAt: timestamp.nullable(),
  overran: z.boolean(),
  draft: z.object({
    bean_name: text,
    roaster: text,
    origin: text,
    roast_level: text,
    process_method: text,
    roast_date: text,
    dose: text,
    yield: text,
    brew_time: text,
    temperature: text,
    grind_size: text,
    adjustments: z.array(z.enum(ADJUSTMENT_OPTIONS)),
    rating: z.number().int().min(1).max(10).nullable(),
    tasting_notes: text,
  }),
});
export type LogSession = Omit<z.infer<typeof schema>, "draft"> & { draft: ShotDraft };
export type LogStep = LogSession["step"];

export function parseSession(raw: string | null, now: number): LogSession | null {
  if (!raw) return null;
  try {
    const session = schema.parse(JSON.parse(raw));
    if (
      now - session.savedAt > 12 * 3600000 ||
      (session.step === "pull") !== (session.timerStartedAt !== null)
    )
      return null;
    if (
      session.timerStartedAt !== null &&
      (now < session.timerStartedAt || now - session.timerStartedAt > 120000)
    )
      return stopPull(session, now);
    return session;
  } catch {
    return null;
  }
}

export function startPull(session: LogSession, now: number): LogSession {
  return {
    ...session,
    step: "pull",
    savedAt: now,
    timerStartedAt: now,
    overran: false,
    draft: { ...session.draft, brew_time: "" },
  };
}

export function stopPull(session: LogSession, now: number): LogSession {
  const elapsed = now - (session.timerStartedAt ?? now);
  const overran = elapsed < 0 || elapsed > 120000;
  return {
    ...session,
    savedAt: now,
    step: "taste",
    timerStartedAt: null,
    overran,
    draft: {
      ...session.draft,
      brew_time: overran ? "" : String(Math.max(1, Math.round(elapsed / 1000))),
    },
  };
}

export function cancelPull(session: LogSession): LogSession {
  return {
    ...session,
    step: "setup",
    timerStartedAt: null,
    overran: false,
    draft: { ...session.draft, brew_time: "" },
  };
}

/** The bean's best shot leaves the aim untouched, so it still follows the dose. */
export function setupFor(
  bean: Bean | null,
  template?: Shot | null,
  best?: Shot | null,
): LogSession {
  const last = bean?.latestShot ?? null;
  const draft = startDraft(last, last);
  if (!last) {
    draft.roast_level = "";
    draft.process_method = "";
  }
  if (template) {
    const recipe = draftFromShot(template);
    if (!last) Object.assign(draft, recipe, { rating: null, tasting_notes: "", adjustments: [] });
    draft.dose = recipe.dose;
    draft.temperature = recipe.temperature;
    draft.grind_size = recipe.grind_size;
  }
  draft.yield = "";
  draft.brew_time = "";
  return {
    version: 1,
    savedAt: 0,
    step: "setup",
    beanName: bean?.name ?? null,
    draft,
    aim: template === best ? "" : (template?.yield?.toString() ?? ""),
    shotDate: null,
    timerStartedAt: null,
    overran: false,
  };
}

export function sessionAim(session: LogSession, shots: Shot[]) {
  const target = aimFor(shots, Number(session.draft.dose) || 18);
  return {
    ...target,
    grams: session.aim || String(target.yield),
    showBest: !!target.best && target.best.shot !== shots[0],
  };
}
