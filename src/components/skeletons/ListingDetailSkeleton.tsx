import { Skeleton } from "@/components/skeletons/SkeletonPrimitives";

const PANEL = "rounded-(--radius-card) border border-border/60 bg-card p-[var(--space-card)]";

/**
 * Mirrors the listing detail layout (header, main column, pinned aside with the
 * price summary, contact and actions cards, and the mobile action bar) so the
 * content swaps in without layout shift.
 */
export function ListingDetailSkeleton() {
  return (
    <div className="space-y-[var(--space-section)]" aria-busy="true">
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-10 w-40 rounded-(--radius-button)" />
        <Skeleton className="h-9 w-3/4 max-w-xl rounded-(--radius-chip)" />
      </div>
      <div className="grid grid-cols-1 gap-[var(--space-section)] lg:grid-cols-3" aria-hidden="true">
        <div className="min-w-0 space-y-[var(--space-gap)] lg:col-span-2">
          <Skeleton className="aspect-[4/3] w-full rounded-(--radius-card)" />
          <div className={`${PANEL} space-y-3`}>
            <Skeleton className="h-4 w-full rounded-(--radius-chip)" />
            <Skeleton className="h-4 w-5/6 rounded-(--radius-chip)" />
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 rounded-(--radius-control)" />
              ))}
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-[var(--space-gap)] lg:sticky lg:top-24 lg:self-start">
          <div className={`${PANEL} space-y-4`}>
            <div className="space-y-2">
              <Skeleton className="h-3 w-12 rounded-(--radius-chip)" />
              <Skeleton className="h-7 w-40 rounded-(--radius-chip)" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-7 w-16 rounded-(--radius-chip)" />
              <Skeleton className="h-7 w-24 rounded-(--radius-chip)" />
              <Skeleton className="h-7 w-20 rounded-(--radius-chip)" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-11 flex-1 rounded-(--radius-button)" />
              <Skeleton className="size-11 rounded-(--radius-button)" />
            </div>
          </div>
          <div className={`${PANEL} space-y-3`}>
            <Skeleton className="h-5 w-40 rounded-(--radius-chip)" />
            <Skeleton className="h-16 w-full rounded-(--radius-control)" />
          </div>
          <div className={`${PANEL} space-y-3`}>
            <Skeleton className="h-5 w-32 rounded-(--radius-chip)" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-10 rounded-(--radius-button)" />
              <Skeleton className="h-10 rounded-(--radius-button)" />
            </div>
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 -mx-1 flex items-center gap-3 rounded-(--radius-card) border border-border bg-background/92 p-3 shadow-lg backdrop-blur-md md:bottom-4 lg:hidden"
      >
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3 w-10 rounded-(--radius-chip)" />
          <Skeleton className="h-4 w-24 rounded-(--radius-chip)" />
        </div>
        <Skeleton className="size-11 rounded-(--radius-button)" />
        <Skeleton className="h-11 w-28 rounded-(--radius-button)" />
      </div>
    </div>
  );
}
