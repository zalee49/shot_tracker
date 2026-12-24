import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { HistoryList } from "@/components/history/HistoryList";
import { EmptyState, StatusBanners } from "@/components/StatusBanners";
import { beanFromQuery, buildShotLog, type BeanQuery } from "@/lib/shotLog";
import { fetchShots } from "@/lib/supabase";

export default async function HistoryPage({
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
        <h1 className="page-title">Shot history</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes compare each shot with the previous log for the same bean.
        </p>
      </div>
      <StatusBanners error={error} skippedRows={skippedRows} />
      {error ? (
        <EmptyState>Shot history is unavailable until the database reconnects.</EmptyState>
      ) : entries.length === 0 ? (
        <EmptyState>Your first shot will appear here after you log it.</EmptyState>
      ) : (
        <HistoryList
          entries={entries}
          beans={beans}
          initialBean={beanFromQuery(query)}
        />
      )}
      <footer className="mt-4 flex items-center justify-center gap-2 md:hidden">Theme <ThemeToggle /></footer>
    </div>
  );
}
