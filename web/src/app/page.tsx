import { LogShotForm } from "@/components/log/LogShotForm";
import { StatusBanners } from "@/components/StatusBanners";
import { savedBeans } from "@/lib/shots";
import { fetchShots } from "@/lib/supabase";

export default async function LogShotPage() {
  const { shots, error, skippedRows } = await fetchShots();
  const beans = Array.from(savedBeans(shots), ([name, shot]) => ({ name, shot }));
  const lastShot = shots[0] ?? null;

  return (
    <div>
      <div className="mb-5">
        <h1 className="page-title">Log a shot</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Record your recipe and tasting notes.
        </p>
      </div>
      <StatusBanners error={error} skippedRows={skippedRows} />
      <LogShotForm beans={beans} lastShot={lastShot} disabled={error !== null} />
    </div>
  );
}
