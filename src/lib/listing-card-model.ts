/**
 * Pure rules shared by every listing (product) card variant: price text,
 * cover image, link, grid layout per variant and the in-grid ad slots.
 * No React here, so `tests/listing-card-model.test.ts` can import it.
 */
import { asset, listingFallbackImage, type AssetImage } from "./assets";
import { toLatLng, type LatLng } from "./geo/coordinates";
import { LISTING_GRID_CLASS, listingGridNumCols } from "./listing-grid";
import type { ListingCardVariant } from "./theme/types";

export interface ListingCardData {
  id: string | number;
  title: string;
  price?: string | number | null;
  currency?: string | null;
  images?: ReadonlyArray<AssetImage | string | null> | null;
  imageUrl?: string | null;
  category?: { name: string } | null;
}

export type CardLocale = "en" | "fa";

const NUMBER_LOCALE: Record<CardLocale, string> = { en: "en-US", fa: "fa-AF" };

/**
 * "1,500 AFN" / "۱٬۵۰۰ AFN" for numeric prices, the trimmed text for free-form
 * prices ("Negotiable"), or null when the listing has no price (the card then
 * shows its "Contact seller" call to action instead).
 */
export function formatListingPrice(
  price: ListingCardData["price"],
  currency: ListingCardData["currency"],
  locale: CardLocale,
): string | null {
  const raw = price == null ? "" : String(price).trim();
  if (!raw) return null;
  const amount = Number(raw.replaceAll(",", ""));
  const text = Number.isFinite(amount)
    ? new Intl.NumberFormat(NUMBER_LOCALE[locale], { maximumFractionDigits: 2 }).format(amount)
    : raw;
  const unit = currency?.trim();
  return unit ? `${text} ${unit}` : text;
}

function imageUrlOf(image: AssetImage | string | null | undefined): string {
  if (!image) return "";
  return asset(typeof image === "string" ? image : image.url);
}

/** First usable image of the listing, else the category illustration. */
export function listingCoverImage(listing: ListingCardData): string {
  const first = Array.isArray(listing.images) ? listing.images.find((image) => imageUrlOf(image)) : null;
  return imageUrlOf(first) || asset(listing.imageUrl) || listingFallbackImage(listing.category?.name);
}

export interface ListingLocationData {
  location?: string | null;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

/**
 * What a card's location badge shows: the region or address text, and
 * whether the listing has a map pin (cards say "On map" when there is no text).
 */
export function listingLocationSummary(listing: ListingLocationData): { label: string | null; pinned: boolean } {
  const label = listing.location?.trim() || listing.address?.trim() || null;
  return { label, pinned: toLatLng(listing.latitude, listing.longitude) !== null };
}

/** Listings that can be drawn on a map, each with its parsed point. */
export function mappableListings<T extends ListingLocationData>(listings: readonly T[]): { listing: T; point: LatLng }[] {
  return listings.flatMap((listing) => {
    const point = toLatLng(listing.latitude, listing.longitude);
    return point ? [{ listing, point }] : [];
  });
}

export function listingHref(id: ListingCardData["id"]): string {
  return `/listings/${encodeURIComponent(String(id))}`;
}

/**
 * Grid per card variant. The default grid packs 1 → 5 columns; wide variants
 * (horizontal, editorial, minimal) need fewer, wider tracks to stay readable.
 */
export const LISTING_VARIANT_GRID: Record<ListingCardVariant, string> = {
  grid: LISTING_GRID_CLASS,
  horizontal: "grid grid-cols-1 items-stretch gap-[var(--space-gap)] md:grid-cols-2 xl:grid-cols-3 app-density-grid-gap",
  editorial: "grid grid-cols-1 items-stretch gap-[var(--space-gap)] sm:grid-cols-2 lg:grid-cols-3 app-density-grid-gap",
  minimal: "grid grid-cols-1 items-stretch gap-[var(--space-gap)] lg:grid-cols-2 app-density-grid-gap",
};

/** Column count that matches LISTING_VARIANT_GRID at a viewport width (px). */
export function listingVariantColumns(variant: ListingCardVariant, viewportWidth: number): number {
  switch (variant) {
    case "horizontal":
      if (viewportWidth >= 1280) return 3;
      return viewportWidth >= 768 ? 2 : 1;
    case "editorial":
      if (viewportWidth >= 1024) return 3;
      return viewportWidth >= 640 ? 2 : 1;
    case "minimal":
      return viewportWidth >= 1024 ? 2 : 1;
    default:
      return listingGridNumCols(viewportWidth);
  }
}

/** Mobile (one column) shows ads after the 3rd and 6th cards. */
const MOBILE_AD_AFTER = [2, 5] as const;
/** Wider grids show an ad after each of the first two complete rows. */
const GRID_AD_ROWS = 2;

/**
 * Ad slot (0-based) rendered after the card at `index`, or null for none.
 * A third ad lives after the partners strip in the app shell.
 */
export function adSlotAfter(index: number, columns: number): number | null {
  if (columns <= 1) {
    const slot = MOBILE_AD_AFTER.indexOf(index as (typeof MOBILE_AD_AFTER)[number]);
    return slot === -1 ? null : slot;
  }
  const row = Math.floor(index / columns);
  const endsRow = (index + 1) % columns === 0;
  return endsRow && row < GRID_AD_ROWS ? row : null;
}
