import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div>
      <div className="mb-5">
        <Skeleton className="h-9 w-32 lg:h-11 lg:w-36" />
        <Skeleton className="mt-1 h-5 w-72 max-w-full" />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div className="w-full space-y-2 sm:w-72">
            <Skeleton className="h-3.5 w-10" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="min-w-0 rounded-xl border border-border bg-card p-2.5 shadow-xs sm:p-3.5"
            >
              <Skeleton className="h-3 w-14" />
              <Skeleton className="mt-2 h-5 w-16 sm:h-6 sm:w-20" />
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="px-4 pt-4">
            <Skeleton className="h-7 w-56 max-w-full" />
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {[0, 1].map((index) => (
              <Skeleton key={index} className="h-32 rounded-lg" />
            ))}
          </div>
          <div className="bg-accent px-4 py-3">
            <Skeleton className="h-5 w-64 max-w-full" />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mb-3 mt-1 h-4 w-full max-w-xl" />
          <div className="grid gap-6 md:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index}>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="mt-2 h-40 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mb-3 mt-1 h-4 w-72 max-w-full" />
          <Skeleton className="h-60 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
