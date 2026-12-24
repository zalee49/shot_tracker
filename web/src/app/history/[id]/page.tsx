import { notFound } from "next/navigation";
import { StatusBanners } from "@/components/StatusBanners";
import { ShotDetail } from "@/components/history/ShotDetail";
import { fetchShots } from "@/lib/supabase";
import { buildShotLog, findBean } from "@/lib/shotLog";
import { blankColor } from "@/lib/beanColors";

export default async function ShotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const { shots, error, skippedRows } = await fetchShots();
  const status = <StatusBanners error={error} skippedRows={skippedRows} />;
  if (error) return status;
  const { entries, beans } = buildShotLog(shots);
  const entry = entries.find((e) => e.shot.id === Number(id));
  if (!entry) notFound();
  return (
    <div className="mx-auto max-w-xl">
      {status}
      <ShotDetail {...entry} color={findBean(beans, entry.shot.bean_name)?.color ?? blankColor} />
    </div>
  );
}
