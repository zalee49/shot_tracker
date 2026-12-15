import { Skeleton } from "@/components/ui/skeleton";

/** Roughly the widths of the adjustment and tasting chips, so the rows wrap as they do on the page. */
const ADJUSTMENT_CHIP_WIDTHS = ["w-44", "w-14", "w-[4.5rem]", "w-14", "w-24", "w-24", "w-[5.5rem]", "w-20"];
const TASTING_CHIP_WIDTHS = ["w-14", "w-20", "w-14", "w-24", "w-14", "w-16", "w-12", "w-14", "w-16", "w-12"];

export default function Loading() {
  return (
    <div>
      <div className="mb-5">
        <Skeleton className="h-9 w-40 lg:h-11 lg:w-48" />
        <Skeleton className="mt-1 h-5 w-64" />
      </div>

      <div className="grid gap-4 md:grid-cols-[1.45fr_1fr] md:gap-5">
        <div className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm md:col-span-2">
          <div className="space-y-2 p-4 md:px-6 md:py-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full max-w-sm rounded-lg" />
            <Skeleton className="h-5 w-full max-w-xs" />
          </div>
          <div className="space-y-1.5 border-y border-border bg-muted/50 px-4 py-3 md:px-6">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-5 w-full max-w-sm" />
          </div>
          <div className="px-4 py-3 md:px-6">
            <Skeleton className="h-4 w-28" />
          </div>
        </div>

        <div className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Skeleton className="h-7 w-32" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-36 rounded-lg" />
              <Skeleton className="size-10 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-40" />
            <div className="flex flex-wrap gap-1.5">
              {ADJUSTMENT_CHIP_WIDTHS.map((width, index) => (
                <Skeleton key={index} className={`h-9 rounded-full ${width}`} />
              ))}
            </div>
          </div>
        </div>

        <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6 md:rounded-2xl md:border md:bg-card md:p-6 md:shadow-sm">
          <div className="min-w-0 space-y-5 rounded-2xl border bg-card p-4 shadow-sm md:flex md:flex-1 md:flex-col md:border-0 md:p-0 md:shadow-none">
            <div className="flex h-10 items-center">
              <Skeleton className="h-7 w-24" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-12" />
                <Skeleton className="h-9 w-16 rounded-lg" />
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 10 }, (_, index) => (
                  <Skeleton key={index} className="h-10 rounded-lg" />
                ))}
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-24" />
              <div className="flex flex-wrap gap-1.5">
                {TASTING_CHIP_WIDTHS.map((width, index) => (
                  <Skeleton key={index} className={`h-9 rounded-full ${width}`} />
                ))}
              </div>
              <Skeleton className="min-h-28 w-full flex-1 rounded-lg" />
            </div>
          </div>
          <div className="pb-2 pt-4 md:p-0">
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
