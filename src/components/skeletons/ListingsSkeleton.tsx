"use client";
import React from "react";
import { Skeleton } from "./SkeletonPrimitives";
import { LISTING_VARIANT_GRID } from "@/lib/listing-card-model";
import { ListingCardSkeleton } from "@/components/ui/organisms/listing-card-skeleton";
import { useListingCardVariant } from "@/components/ui/organisms/listing-card-selector";

export function ListingsSkeleton() {
  const variant = useListingCardVariant();
  return (
    <div className="app-shell-page space-y-[var(--space-section)]" data-app-page="listings">
      <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card p-5 sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <Skeleton className="h-6 w-36 rounded-full" />
            <Skeleton className="h-10 w-4/5 max-w-xl rounded-2xl" />
            <Skeleton className="h-5 w-full max-w-lg rounded-xl" />
            <Skeleton className="h-11 w-full max-w-md rounded-2xl" />
          </div>
          <Skeleton className="h-52 w-full rounded-[1.35rem] sm:h-64" />
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-border/60 bg-card/75 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 overflow-hidden">
          <Skeleton className="h-9 w-24 shrink-0 rounded-full" />
          <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
          <Skeleton className="h-9 w-28 shrink-0 rounded-full" />
          <Skeleton className="h-9 w-24 shrink-0 rounded-full" />
          <Skeleton className="ml-auto h-9 w-9 shrink-0 rounded-xl" />
        </div>

        <div className={LISTING_VARIANT_GRID[variant]}>
          {Array.from({ length: 12 }, (_, i) => (
            <ListingCardSkeleton key={i} variant={variant} />
          ))}
        </div>
      </div>
    </div>
  );
}
