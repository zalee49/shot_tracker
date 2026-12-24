import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { InsightsView } from "@/components/insights/InsightsView";
import { EmptyState, StatusBanners } from "@/components/StatusBanners";
import { beanFromQuery, buildShotLog, type BeanQuery } from "@/lib/shotLog";
import { fetchShots } from "@/lib/supabase";

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<BeanQuery>;
}) {
  const [{ shots, error, skippedRows }, query] = await Promise.all([
    fetchShots(),
    searchParams,
  ]);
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
        <InsightsView
          entries={entries}
          beans={beans}
          initialBean={beanFromQuery(query)}
        />
      )}
      <footer className="mt-4 flex items-center justify-center gap-2 md:hidden">Theme <ThemeToggle /></footer>
    </div>
  );
}
