"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type L from "leaflet";
import { Crosshair, Home, LocateFixed, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/molecules/button";
import { TextInputField } from "@/components/ui/atoms/shadcn/TextInputField";
import { MapSkeleton } from "@/components/map/map-frame";
import type { MapViewTarget } from "@/components/map/base-map";
import { PlaceSearch } from "@/components/listings/place-search";
import { useLanguage } from "@/components/providers/language-provider";
import { useLocateMe, type LocateStatus } from "@/hooks/use-locate-me";
import { POINT_ZOOM, formatLatLng, roundLatLng, samePoint, type LatLng } from "@/lib/geo/coordinates";
import { reverseGeocode } from "@/lib/geo/nominatim";
import { LOCATION_LABEL_MAX_LENGTH, clampLocationLabel } from "@/lib/geo/location-label";
import { formatMessage } from "@/lib/i18n";

const LocationPickerMap = dynamic(() => import("@/components/listings/location-picker-map"), {
  ssr: false,
  loading: () => <PickerMapSkeleton />,
});

function PickerMapSkeleton() {
  const { t } = useLanguage();
  return <MapSkeleton height="picker" label={t("loading")} />;
}

const LOCATE_MESSAGE: Partial<Record<LocateStatus, string>> = {
  locating: "mapLocating",
  denied: "mapLocationDenied",
  unavailable: "mapLocationUnavailable",
  unsupported: "mapLocationUnsupported",
};

export interface LocationPickerProps {
  value: LatLng | null;
  onChange: (point: LatLng | null) => void;
  /** The human-readable label (the listing's `address`). */
  address: string;
  onAddressChange: (address: string) => void;
  onAddressBlur?: () => void;
  addressError?: string;
  coordinateError?: string;
}

/**
 * Optional map location for a listing: search a place, use the device
 * location, click or drag on the map, or pin the map centre (keyboard).
 * The address label is prefilled from the pin only while the seller has not
 * typed one, and stays editable.
 */
export function LocationPicker({
  value,
  onChange,
  address,
  onAddressChange,
  onAddressBlur,
  addressError,
  coordinateError,
}: Readonly<LocationPickerProps>) {
  const { t, locale } = useLanguage();
  const mapRef = useRef<L.Map>(null);
  const [viewTarget, setViewTarget] = useState<MapViewTarget | null>(null);
  const [removedPoint, setRemovedPoint] = useState<LatLng | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  // A point that arrives from outside (edit prefill) is brought into view once.
  const [shownPoint, setShownPoint] = useState<LatLng | null>(value);
  if (!samePoint(value, shownPoint)) {
    setShownPoint(value);
    if (value && !viewTarget) setViewTarget({ kind: "point", point: value, zoom: POINT_ZOOM });
  }

  // Latest address and the text we filled in ourselves, read by async lookups.
  const addressRef = useRef(address);
  const autoAddressRef = useRef<string | null>(null);
  const lookupRef = useRef<AbortController | null>(null);
  useEffect(() => {
    addressRef.current = address;
  }, [address]);
  useEffect(() => () => lookupRef.current?.abort(), []);

  const mayPrefillAddress = () => {
    const current = addressRef.current.trim();
    return current === "" || current === autoAddressRef.current;
  };

  // Nominatim names bypass the input's maxLength, so they are clamped here.
  const prefillAddress = (label: string) => {
    const clamped = clampLocationLabel(label);
    autoAddressRef.current = clamped;
    onAddressChange(clamped);
  };

  const lookUpAddress = async (point: LatLng) => {
    if (!mayPrefillAddress()) return;
    lookupRef.current?.abort();
    const controller = new AbortController();
    lookupRef.current = controller;
    setLookingUp(true);
    try {
      const label = await reverseGeocode(point, locale, controller.signal);
      if (label && mayPrefillAddress()) prefillAddress(label);
    } catch {
      // The label is optional; the seller can type it if the lookup fails.
    } finally {
      if (lookupRef.current === controller) setLookingUp(false);
    }
  };

  const setPoint = (point: LatLng, options: { focus: boolean; label?: string }) => {
    setRemovedPoint(null);
    setShownPoint(point);
    onChange(point);
    if (options.focus) setViewTarget({ kind: "point", point, zoom: POINT_ZOOM });
    if (options.label) {
      lookupRef.current?.abort();
      prefillAddress(options.label);
    } else {
      void lookUpAddress(point);
    }
  };
  const pickOnMap = (point: LatLng) => setPoint(point, { focus: false });

  const { status: locateStatus, locate } = useLocateMe();

  const pinMapCentre = () => {
    const centre = mapRef.current?.getCenter();
    if (centre) setPoint(roundLatLng(centre), { focus: false });
  };

  const removeLocation = () => {
    lookupRef.current?.abort();
    setRemovedPoint(value);
    setShownPoint(null);
    onChange(null);
  };

  const undoRemove = () => {
    if (!removedPoint) return;
    setShownPoint(removedPoint);
    onChange(removedPoint);
    setViewTarget({ kind: "point", point: removedPoint, zoom: POINT_ZOOM });
    setRemovedPoint(null);
  };

  const locateMessageKey = LOCATE_MESSAGE[locateStatus];
  const locateIsError = locateStatus === "denied" || locateStatus === "unavailable" || locateStatus === "unsupported";

  return (
    <fieldset className="min-w-0 space-y-3 rounded-(--radius-card) border border-border/60 bg-card/40 p-3 sm:p-[var(--space-card)]">
      <legend className="px-1 app-text-label font-semibold text-foreground">{t("mapLocationOptional")}</legend>
      <p className="app-text-caption text-muted-foreground">{t("mapPickerHint")}</p>

      <PlaceSearch onSelect={(place) => setPoint(place.point, { focus: true, label: place.label })} />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="min-h-10"
          LeftIcon={locateStatus === "locating" ? Loader2 : LocateFixed}
          aria-busy={locateStatus === "locating" || undefined}
          disabled={locateStatus === "locating"}
          onClick={() => locate((point) => setPoint(point, { focus: true }))}
        >
          {t("mapUseMyLocation")}
        </Button>
        <Button type="button" variant="secondary" size="sm" className="min-h-10" LeftIcon={Crosshair} onClick={pinMapCentre}>
          {t("mapPinCenter")}
        </Button>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10 text-destructive hover:text-destructive"
            LeftIcon={Trash2}
            onClick={removeLocation}
          >
            {t("mapRemoveLocation")}
          </Button>
        )}
      </div>

      <LocationPickerMap
        value={value}
        viewTarget={viewTarget}
        onPick={pickOnMap}
        label={t("mapPickerLabel")}
        pinTitle={t("mapPinTitle")}
        mapRef={mapRef}
      />

      <div aria-live="polite" className="space-y-1 app-text-caption">
        {locateMessageKey && (
          <p className={locateIsError ? "text-destructive" : "text-muted-foreground"}>{t(locateMessageKey)}</p>
        )}
        {removedPoint ? (
          <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
            {t("mapLocationRemoved")}
            <Button type="button" variant="link" size="sm" className="h-auto min-h-6 px-1" onClick={undoRemove}>
              {t("undo")}
            </Button>
          </p>
        ) : (
          <p className="text-muted-foreground">
            {value ? formatMessage(t("mapPinSet"), { point: `⁦${formatLatLng(value)}⁩` }) : t("mapNoPin")}
          </p>
        )}
        {coordinateError && <p className="text-destructive">{coordinateError}</p>}
      </div>

      <TextInputField
        label={t("mapAddressLabel")}
        value={address}
        onChange={onAddressChange}
        onBlur={onAddressBlur}
        error={addressError}
        helperText={lookingUp ? t("mapAddressLookup") : t("mapAddressHelper")}
        icon={<Home />}
        suffix={lookingUp ? <Loader2 className="app-icon-sm animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden /> : null}
        maxLength={LOCATION_LABEL_MAX_LENGTH}
      />
    </fieldset>
  );
}
