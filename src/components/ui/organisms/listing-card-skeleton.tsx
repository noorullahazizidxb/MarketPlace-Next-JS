"use client";

import { Skeleton } from "@/components/skeletons/SkeletonPrimitives";
import type { ListingCardVariant } from "@/lib/theme/types";

const SURFACE = "overflow-hidden rounded-(--radius-card) border border-border/60 bg-card shadow-sm";

/** Loading placeholder with the same geometry as the matching listing card variant. */
export function ListingCardSkeleton({ variant = "grid" }: Readonly<{ variant?: ListingCardVariant }>) {
  switch (variant) {
    case "horizontal":
      return (
        <div className={`${SURFACE} flex items-center gap-3 p-3`} aria-hidden="true">
          <Skeleton className="aspect-square w-24 shrink-0 rounded-(--radius-control) sm:w-28" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3 rounded-(--radius-chip)" />
            <Skeleton className="h-4 w-4/5 rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-1/2 rounded-(--radius-chip)" />
            <Skeleton className="h-4 w-1/3 rounded-(--radius-chip)" />
          </div>
        </div>
      );
    case "editorial":
      return (
        <div className={SURFACE} aria-hidden="true">
          <Skeleton className="aspect-[16/10] w-full rounded-none border-0" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-5 w-4/5 rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-full rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-2/3 rounded-(--radius-chip)" />
          </div>
        </div>
      );
    case "minimal":
      return (
        <div className={`${SURFACE} flex min-h-16 items-center gap-3 px-4 py-3`} aria-hidden="true">
          <Skeleton className="h-8 w-1 rounded-(--radius-chip)" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-3/5 rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-2/5 rounded-(--radius-chip)" />
          </div>
          <Skeleton className="h-4 w-16 rounded-(--radius-chip)" />
        </div>
      );
    default:
      return (
        <div className={SURFACE} aria-hidden="true">
          <div className="relative aspect-[3/2]">
            <Skeleton className="absolute inset-0 rounded-none border-0" />
            <Skeleton className="absolute start-1.5 top-1.5 h-5 w-14 rounded-(--radius-chip)" />
            <Skeleton className="absolute bottom-1.5 end-1.5 h-5 w-14 rounded-(--radius-control)" />
          </div>
          <div className="space-y-1.5 p-2 sm:p-2.5">
            <Skeleton className="h-4 w-4/5 rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-full rounded-(--radius-chip)" />
            <Skeleton className="h-3 w-2/5 rounded-(--radius-chip)" />
            <div className="flex items-center gap-1 border-t border-border/50 pt-2">
              <Skeleton className="h-10 flex-1 rounded-(--radius-button)" />
              <Skeleton className="size-10 rounded-(--radius-button)" />
            </div>
          </div>
        </div>
      );
  }
}
