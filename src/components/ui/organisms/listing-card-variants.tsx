"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, MapPin, Star } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import type { Listing } from "@/components/ui/organisms/listing-card";
import { cn } from "@/lib/cn";
import { hoverLift, tapPress } from "@/lib/motion";
import { formatListingPrice, listingCoverImage, listingHref } from "@/lib/listing-card-model";
import { useListingLocationLabel } from "@/hooks/use-listing-location-label";

interface VariantProps {
  listing: Listing;
  /** Load the cover eagerly (first cards above the fold). */
  priority?: boolean;
  className?: string;
}

/** Shared focus ring + surface for every clickable listing card. */
const CARD_LINK =
  "group relative isolate min-w-0 border bg-card text-card-foreground outline-none transition-[border-color,box-shadow] duration-200 " +
  "hover:border-primary/35 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function useCardCopy(listing: Listing) {
  const { t, locale } = useLanguage();
  const price = formatListingPrice(listing.price, listing.currency, locale) ?? t("contactSeller");
  const location = useListingLocationLabel(listing);
  return { t, price, location };
}

function PromotedBadge({ label, className }: Readonly<{ label: string; className?: string }>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-(--radius-chip) bg-warning px-2 py-0.5 app-text-micro font-semibold text-warning-foreground shadow-sm",
        className,
      )}
    >
      <BadgeCheck className="size-3" aria-hidden />
      {label}
    </span>
  );
}

function Rating({ value }: Readonly<{ value?: number | null }>) {
  if (!value || value <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 app-text-caption font-medium text-foreground">
      <Star className="app-icon-xs fill-warning text-warning" aria-hidden />
      {value.toFixed(1)}
    </span>
  );
}

function Location({ value }: Readonly<{ value?: string | null }>) {
  if (!value) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1 app-text-caption text-muted-foreground">
      <MapPin className="app-icon-xs shrink-0 text-primary" aria-hidden />
      <span className="truncate">{value}</span>
    </span>
  );
}

/**
 * Horizontal (list) card: square thumbnail at the start, details at the end.
 * Dense lists on mobile, two or three columns on desktop.
 */
export function ListingCardHorizontal({ listing, priority = false, className }: Readonly<VariantProps>) {
  const { t, price, location } = useCardCopy(listing);
  return (
    <motion.div whileHover={hoverLift} whileTap={tapPress} className={cn("h-full", className)}>
      <Link
        href={listingHref(listing.id)}
        className={cn(CARD_LINK, "flex h-full items-center gap-3 rounded-(--radius-card) border-border/70 p-3")}
      >
        <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-(--radius-control) bg-muted sm:w-28">
          <Image
            src={listingCoverImage(listing)}
            alt=""
            fill
            priority={priority}
            className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            sizes="112px"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {listing.category?.name && (
              <span className="truncate app-text-micro font-semibold uppercase tracking-wide text-muted-foreground">
                {listing.category.name}
              </span>
            )}
            {listing.promoted && <PromotedBadge label={t("promoted")} />}
          </div>
          <h3 className="line-clamp-2 app-text-body font-semibold leading-snug transition-colors group-hover:text-primary">
            {listing.title}
          </h3>
          <Location value={location} />
          <div className="mt-auto flex items-center justify-between gap-2">
            <span className="app-text-label font-bold text-price">{price}</span>
            <Rating value={listing.averageRating} />
          </div>
        </div>
        <ArrowUpRight
          className="app-icon-sm shrink-0 self-start text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          aria-hidden
        />
      </Link>
    </motion.div>
  );
}

/**
 * Editorial (magazine) card: 16/10 cover with a scrim for the category and
 * price, a larger title and the description below.
 */
export function ListingCardEditorial({ listing, priority = false, className }: Readonly<VariantProps>) {
  const { t, price, location } = useCardCopy(listing);
  const seller = listing.user?.fullName || listing.user?.name;
  return (
    <motion.div whileHover={hoverLift} whileTap={tapPress} className={cn("h-full", className)}>
      <Link
        href={listingHref(listing.id)}
        className={cn(CARD_LINK, "flex h-full flex-col overflow-hidden rounded-(--radius-card) border-border/70")}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          <Image
            src={listingCoverImage(listing)}
            alt=""
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-linear-to-t from-overlay-dark/75 via-overlay-dark/15 to-transparent" aria-hidden />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            {listing.category?.name ? (
              <span className="truncate rounded-(--radius-chip) bg-background/90 px-3 py-1 app-text-caption font-medium text-foreground backdrop-blur-sm">
                {listing.category.name}
              </span>
            ) : (
              <span />
            )}
            {listing.promoted && <PromotedBadge label={t("promoted")} />}
          </div>
          <span className="absolute bottom-3 end-3 rounded-(--radius-control) bg-background/95 px-3 py-1.5 app-text-label font-bold text-price shadow-md backdrop-blur-sm">
            {price}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="line-clamp-2 app-text-heading-sm font-semibold transition-colors group-hover:text-primary">
            {listing.title}
          </h3>
          {listing.description && (
            <p className="line-clamp-2 app-text-caption text-muted-foreground">{listing.description}</p>
          )}
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
            <Location value={location} />
            {seller ? <span className="truncate app-text-caption text-muted-foreground">{seller}</span> : <Rating value={listing.averageRating} />}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/**
 * Minimal (row) card: text only, for data-heavy browsing. The accent bar
 * marks promoted listings; price stays aligned at the end.
 */
export function ListingCardMinimal({ listing, className }: Readonly<VariantProps>) {
  const { t, price, location } = useCardCopy(listing);
  return (
    <Link
      href={listingHref(listing.id)}
      className={cn(
        CARD_LINK,
        "flex min-h-16 items-center gap-3 rounded-(--radius-card) border-border/60 px-4 py-3 hover:shadow-sm",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-8 w-1 shrink-0 rounded-(--radius-chip) transition-colors",
          listing.promoted ? "bg-warning" : "bg-primary/40 group-hover:bg-primary",
        )}
      />
      <div className="min-w-0 flex-1">
        <h3 className="truncate app-text-body font-medium transition-colors group-hover:text-primary">{listing.title}</h3>
        <div className="flex min-w-0 items-center gap-2">
          <Location value={location} />
          {listing.promoted && <span className="app-text-micro font-semibold text-warning">{t("promoted")}</span>}
        </div>
      </div>
      <span className="shrink-0 whitespace-nowrap app-text-label font-semibold text-price">{price}</span>
      <ArrowUpRight
        className="app-icon-xs shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 rtl:-scale-x-100"
        aria-hidden
      />
    </Link>
  );
}
