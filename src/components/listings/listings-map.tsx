"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Popup } from "react-leaflet";
import { BaseMap, MapViewSync, PinMarker, type MapViewTarget } from "@/components/map/base-map";
import { MAP_HEIGHT } from "@/components/map/map-frame";
import { useLanguage } from "@/components/providers/language-provider";
import type { Listing } from "@/components/ui/organisms/listing-card";
import { DEFAULT_MAP_VIEW, type LatLng } from "@/lib/geo/coordinates";
import { formatListingPrice, listingHref } from "@/lib/listing-card-model";

export interface ListingsMapProps {
  items: readonly { listing: Listing; point: LatLng }[];
}

/** Leaflet half of the /listings Map view: one pin per listing, framed to fit them all. */
export default function ListingsMap({ items }: Readonly<ListingsMapProps>) {
  const { t, locale, isRtl } = useLanguage();
  const target = useMemo<MapViewTarget>(() => ({ kind: "bounds", points: items.map((item) => item.point) }), [items]);
  return (
    <BaseMap
      center={DEFAULT_MAP_VIEW.center}
      zoom={DEFAULT_MAP_VIEW.zoom}
      label={t("listingsMapLabel")}
      heightClass={MAP_HEIGHT.browse}
    >
      <MapViewSync target={target} />
      {items.map(({ listing, point }) => {
        const price = formatListingPrice(listing.price, listing.currency, locale) ?? t("contactSeller");
        return (
          <PinMarker key={listing.id} point={point} title={listing.title}>
            <Popup>
              <div dir={isRtl ? "rtl" : "ltr"} className="min-w-40 max-w-56 space-y-1 text-start">
                <p className="m-0 line-clamp-2 app-text-label font-semibold">{listing.title}</p>
                <p className="m-0 app-text-caption font-bold text-price">{price}</p>
                <Link
                  href={listingHref(listing.id)}
                  className="inline-flex min-h-6 items-center font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t("viewListing")}
                </Link>
              </div>
            </Popup>
          </PinMarker>
        );
      })}
    </BaseMap>
  );
}
