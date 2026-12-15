import { Skeleton } from "@/components/ui/skeleton";

/** Roughly the widths of the filter chips: 8+ score, Improved, On target, With notes. */
const FILTER_CHIP_WIDTHS = ["w-[4.5rem]", "w-[4.75rem]", "w-[4.75rem]", "w-20"];

export default function Loading() {
  return (
    <div>
      <div className="mb-5">
        <Skeleton className="h-9 w-48 lg:h-11 lg:w-56" />
        <Skeleton className="mt-1 h-5 w-full max-w-md" />
        <Skeleton className="h-5 w-24 sm:hidden" />
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_12rem_10rem]">
        <Skeleton className="col-span-2 h-11 rounded-lg md:col-span-1" />
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {FILTER_CHIP_WIDTHS.map((width, index) => (
          <Skeleton key={index} className={`h-[2.125rem] rounded-full ${width}`} />
        ))}
      </div>

      <div className="my-4 flex flex-wrap items-center justify-between gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
          >
            <div className="p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-3.5 w-44" />
                </div>
                <Skeleton className="h-7 w-14 rounded-lg" />
              </div>
              <Skeleton className="mt-3 h-12 w-full rounded-lg sm:h-14" />
              <Skeleton className="mt-3 h-4 w-3/4" />
            </div>
            <div className="flex items-center justify-between border-t border-border px-3 py-2.5 sm:px-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-14" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
