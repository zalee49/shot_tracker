import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <>
      <Skeleton className="mb-5 h-28 bg-card" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-56 bg-card" />
        <Skeleton className="h-96 bg-card" />
      </div>
    </>
  );
}
