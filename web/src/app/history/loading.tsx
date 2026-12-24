import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div className="space-y-1">
      <Skeleton className="mb-8 h-11 w-44 bg-card" />
      {Array.from({ length: 9 }, (_, i) => (
        <Skeleton key={i} className="h-16 bg-card" />
      ))}
    </div>
  );
}
