import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div className="mx-auto max-w-xl space-y-4" aria-label="Loading shot">
      <Skeleton className="h-28 bg-card" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 bg-card" />
      ))}
      <Skeleton className="h-16 rounded-full bg-card" />
    </div>
  );
}
