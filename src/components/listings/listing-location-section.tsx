"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { ExternalLink, MapPin } from "lucide-react";
import { MapSkeleton } from "@/components/map/map-frame";
import { useLanguage } from "@/components/providers/language-provider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { toLatLng, type LatLng } from "@/lib/geo/coordinates";
import { googleMapsUrl, openStreetMapUrl } from "@/lib/geo/map-links";
import type { ListingLocationData } from "@/lib/listing-card-model";

const ListingLocationMap = dynamic(() => import("@/components/listings/listing-location-map"), {
  ssr: false,
  loading: () => <DetailMapSkeleton />,
});

function DetailMapSkeleton() {
  const { t } = useLanguage();
  return <MapSkeleton height="detail" label={t("loading")} />;
}

const EXTERNAL_LINK =
  "inline-flex min-h-10 items-center gap-1.5 rounded-(--radius-button) border border-border bg-card px-3 app-text-label font-medium text-foreground transition-colors hover:border-primary/35 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function MapLink({ href, label }: Readonly<{ href: string; label: string }>) {
  const { t } = useLanguage();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={EXTERNAL_LINK}>
      {label}
      <ExternalLink className="app-icon-xs rtl:-scale-x-100" aria-hidden />
      <span className="sr-only">({t("opensInNewTab")})</span>
    </a>
  );
}

/** Mounts the map only when the section nears the viewport. */
function LazyListingMap({ point, addressLabel }: Readonly<{ point: LatLng; addressLabel: string | null }>) {
  const { t } = useLanguage();
  const frameRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(frameRef);
  return (
    <div ref={frameRef}>
      {near ? (
        <ListingLocationMap point={point} addressLabel={addressLabel} />
      ) : (
        <MapSkeleton height="detail" label={t("loading")} />
      )}
    </div>
  );
}

/**
 * "Location" on the listing page: a map with links out when the listing has
 * coordinates, just the text when it only has an address, nothing otherwise.
 */
export function ListingLocationSection({ listing }: Readonly<{ listing: ListingLocationData }>) {
  const { t } = useLanguage();
  const point = toLatLng(listing.latitude, listing.longitude);
  const addressLabel = listing.address?.trim() || listing.location?.trim() || null;
  if (!point && !addressLabel) return null;

  return (
    <section aria-labelledby="listing-location-heading" className="card space-y-[var(--space-gap)] p-[var(--space-card)]">
      <h2 id="listing-location-heading" className="flex items-center gap-2 app-text-heading-sm font-semibold">
        <MapPin className="app-icon-sm text-primary" aria-hidden />
        {t("mapLocation")}
      </h2>
      {point && <LazyListingMap point={point} addressLabel={addressLabel} />}
      {addressLabel && <p className="app-text-body break-words text-foreground/85">{addressLabel}</p>}
      {point && (
        <div className="flex flex-wrap gap-2">
          <MapLink href={googleMapsUrl(point)} label={t("mapOpenGoogle")} />
          <MapLink href={openStreetMapUrl(point)} label={t("mapOpenOsm")} />
        </div>
      )}
    </section>
  );
}
