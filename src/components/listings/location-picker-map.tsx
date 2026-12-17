"use client";

import { useState, type Ref } from "react";
import type L from "leaflet";
import { BaseMap, MapClickPicker, MapViewSync, PinMarker, type MapViewTarget } from "@/components/map/base-map";
import { MAP_HEIGHT } from "@/components/map/map-frame";
import { DEFAULT_MAP_VIEW, POINT_ZOOM, roundLatLng, type LatLng } from "@/lib/geo/coordinates";

export interface LocationPickerMapProps {
  value: LatLng | null;
  viewTarget: MapViewTarget | null;
  onPick: (point: LatLng) => void;
  label: string;
  pinTitle: string;
  mapRef: Ref<L.Map>;
}

/** Leaflet half of the LocationPicker: click to drop the pin, drag to move it. */
export default function LocationPickerMap({ value, viewTarget, onPick, label, pinTitle, mapRef }: Readonly<LocationPickerMapProps>) {
  const [initialView] = useState(() => (value ? { center: value, zoom: POINT_ZOOM } : DEFAULT_MAP_VIEW));
  return (
    <BaseMap center={initialView.center} zoom={initialView.zoom} label={label} heightClass={MAP_HEIGHT.picker} mapRef={mapRef}>
      <MapClickPicker onPick={onPick} />
      <MapViewSync target={viewTarget} />
      {value && (
        <PinMarker
          point={value}
          title={pinTitle}
          draggable
          autoPan
          eventHandlers={{ dragend: (event) => onPick(roundLatLng((event.target as L.Marker).getLatLng())) }}
        />
      )}
    </BaseMap>
  );
}
