import { BeanView } from "@/components/beans/BeanView";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { StatusBanners } from "@/components/StatusBanners";
import { fetchShots } from "@/lib/supabase";

export default async function BeansPage() {
  const { shots, error, skippedRows } = await fetchShots();
  return (
    <>
      <StatusBanners error={error} skippedRows={skippedRows} />
      {!error && <BeanView shots={shots} />}
      <footer className="mt-4 flex items-center justify-center gap-2 md:hidden">
        Theme <ThemeToggle />
      </footer>
    </>
  );
}
