"use client";

import { Popup } from "react-leaflet";
import { BaseMap, PinMarker } from "@/components/map/base-map";
import { MAP_HEIGHT } from "@/components/map/map-frame";
import { useLanguage } from "@/components/providers/language-provider";
import { POINT_ZOOM, type LatLng } from "@/lib/geo/coordinates";

export interface ListingLocationMapProps {
  point: LatLng;
  /** Address shown in the pin's popup; the pin has no popup without one. */
  addressLabel: string | null;
}

/** Leaflet half of the listing detail "Location" section. */
export default function ListingLocationMap({ point, addressLabel }: Readonly<ListingLocationMapProps>) {
  const { t, isRtl } = useLanguage();
  return (
    <BaseMap center={point} zoom={POINT_ZOOM} label={t("mapListingLabel")} heightClass={MAP_HEIGHT.detail}>
      <PinMarker point={point} title={addressLabel ?? t("mapPinTitle")}>
        {addressLabel && (
          <Popup>
            <p dir={isRtl ? "rtl" : "ltr"} className="m-0 min-w-40 max-w-64 text-start">
              {addressLabel}
            </p>
          </Popup>
        )}
      </PinMarker>
    </BaseMap>
  );
}
