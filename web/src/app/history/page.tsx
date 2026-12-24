import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { HistoryList } from "@/components/history/HistoryList";
import { EmptyState, StatusBanners } from "@/components/StatusBanners";
import { fetchShots } from "@/lib/supabase";

export default async function HistoryPage() {
  const { shots, error, skippedRows } = await fetchShots();
  return (
    <div>
      <StatusBanners error={error} skippedRows={skippedRows} />
      {error ? (
        <EmptyState>Shot history is unavailable until the database reconnects.</EmptyState>
      ) : shots.length === 0 ? (
        <EmptyState>Your first shot will appear here after you log it.</EmptyState>
      ) : (
        <HistoryList shots={shots} />
      )}
      <footer className="mt-4 flex items-center justify-center gap-2 md:hidden">
        Theme <ThemeToggle />
      </footer>
    </div>
  );
}
