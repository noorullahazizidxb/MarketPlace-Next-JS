"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { listingLocationSummary, type ListingLocationData } from "@/lib/listing-card-model";

/** Short text for a card's location badge, or null when the listing has no location. */
export function useListingLocationLabel(listing: ListingLocationData): string | null {
  const { t } = useLanguage();
  const { label, pinned } = listingLocationSummary(listing);
  return label ?? (pinned ? t("mapOnMap") : null);
}
