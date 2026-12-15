import { LogShotForm } from "@/components/log/LogShotForm";
import { StatusBanners } from "@/components/StatusBanners";
import { buildShotLog } from "@/lib/shotLog";
import type { Shot } from "@/lib/shots";
import { fetchShots } from "@/lib/supabase";

/** The shot named by `?from=<id>`; anything else loads no template. */
function findTemplateShot(shots: Shot[], from: string | string[] | undefined): Shot | null {
  if (typeof from !== "string" || !/^\d+$/.test(from)) return null;
  const id = Number(from);
  return shots.find((shot) => shot.id === id) ?? null;
}

export default async function LogShotPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ shots, error, skippedRows }, { from }] = await Promise.all([
    fetchShots(),
    searchParams,
  ]);
  const { beans, lastShot } = buildShotLog(shots);
  const templateShot = findTemplateShot(shots, from);

  return (
    <div>
      <div className="mb-5">
        <h1 className="page-title">Log a shot</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Record your recipe and tasting notes.
        </p>
      </div>
      <StatusBanners error={error} skippedRows={skippedRows} />
      <LogShotForm
        beans={beans}
        lastShot={lastShot}
        templateShot={templateShot}
        disabled={error !== null}
      />
    </div>
  );
}
