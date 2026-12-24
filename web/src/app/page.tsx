import { LogFlow } from "@/components/log/LogFlow";
import { StatusBanners } from "@/components/StatusBanners";
import { fetchShots } from "@/lib/supabase";

export default async function LogShotPage() {
  const { shots, error, skippedRows } = await fetchShots();
  return (
    <div className="mx-auto max-w-xl">
      <StatusBanners error={error} skippedRows={skippedRows} />
      <LogFlow shots={shots} disabled={!!error} />
    </div>
  );
}
