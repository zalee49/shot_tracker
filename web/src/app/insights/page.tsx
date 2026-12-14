import { InsightsView } from "@/components/insights/InsightsView";
import { EmptyState, StatusBanners } from "@/components/StatusBanners";
import { buildShotLog } from "@/lib/shotLog";
import { fetchShots } from "@/lib/supabase";

export default async function InsightsPage() {
  const { shots, error, skippedRows } = await fetchShots();
  const { entries, beans } = buildShotLog(shots);

  return (
    <div>
      <div className="mb-5">
        <h1 className="page-title">Insights</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          See how each bean responds as you dial it in.
        </p>
      </div>
      <StatusBanners error={error} skippedRows={skippedRows} />
      {error ? (
        <EmptyState>Insights are unavailable until the database reconnects.</EmptyState>
      ) : beans.length === 0 ? (
        <EmptyState>Trends will appear once you have shots to compare.</EmptyState>
      ) : (
        <InsightsView entries={entries} beans={beans} />
      )}
    </div>
  );
}
