"use client";

/**
 * The one Leaflet building block (OpenStreetMap tiles, themed controls, the
 * brand pin, view syncing). Browser-only: import it through `next/dynamic`
 * with `ssr: false` from the feature map modules, never directly from a page.
 */
import "leaflet/dist/leaflet.css";
import "./map-theme.css";

import { useEffect, type ReactNode, type Ref } from "react";
import L, { type LeafletMouseEvent } from "leaflet";
import { MapContainer, Marker, TileLayer, ZoomControl, useMap, useMapEvents, type MarkerProps } from "react-leaflet";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/cn";
import { POINT_ZOOM, roundLatLng, type LatLng } from "@/lib/geo/coordinates";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const OSM_MAX_ZOOM = 19;
/** Room around fitted markers so pins and popups never touch the frame. */
const FIT_PADDING: L.PointTuple = [40, 40];

/** Pin geometry in px (Leaflet icon metrics are pixel tuples). */
const PIN_SIZE: L.PointTuple = [30, 40];
const PIN_ANCHOR: L.PointTuple = [15, 40];
const PIN_POPUP_ANCHOR: L.PointTuple = [0, -36];
const PIN_SVG =
  '<svg viewBox="0 0 24 32" aria-hidden="true" focusable="false">' +
  '<path d="M12 0C5.37 0 0 5.2 0 11.62 0 20.33 12 32 12 32s12-11.67 12-20.38C24 5.2 18.63 0 12 0Z" fill="currentColor"/>' +
  '<circle cx="12" cy="11.6" r="4.4" fill="var(--primary-foreground)"/></svg>';

let pinIcon: L.DivIcon | null = null;

/** Inline SVG pin coloured by `--primary`: no image files, so no broken default-icon paths. */
function brandPinIcon(): L.DivIcon {
  pinIcon ??= L.divIcon({
    className: "mp-map-pin",
    html: PIN_SVG,
    iconSize: PIN_SIZE,
    iconAnchor: PIN_ANCHOR,
    popupAnchor: PIN_POPUP_ANCHOR,
  });
  return pinIcon;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function toLeaflet(point: LatLng): L.LatLngTuple {
  return [point.lat, point.lng];
}

/** Names the keyboard-focusable map container for screen readers. */
function MapLabel({ label }: Readonly<{ label: string }>) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    container.setAttribute("role", "region");
    container.setAttribute("aria-label", label);
  }, [map, label]);
  return null;
}

export interface BaseMapProps {
  /** Initial view; later moves go through `MapViewSync`. */
  center: LatLng;
  zoom: number;
  /** Accessible name of the map region. */
  label: string;
  /** Fixed responsive height (from `MAP_HEIGHT`) so the page never shifts. */
  heightClass: string;
  className?: string;
  mapRef?: Ref<L.Map>;
  children?: ReactNode;
}

export function BaseMap({ center, zoom, label, heightClass, className, mapRef, children }: Readonly<BaseMapProps>) {
  const { t, isRtl } = useLanguage();
  const animate = !prefersReducedMotion();
  return (
    // Leaflet positions panes with physical offsets, so the frame stays LTR;
    // controls and popup text follow the reading direction instead.
    <div
      dir="ltr"
      className={cn(
        "mp-map relative isolate w-full overflow-hidden rounded-(--radius-card) border border-border bg-muted",
        heightClass,
        className,
      )}
    >
      <MapContainer
        ref={mapRef}
        center={toLeaflet(center)}
        zoom={zoom}
        maxZoom={OSM_MAX_ZOOM}
        scrollWheelZoom={false}
        zoomControl={false}
        zoomAnimation={animate}
        fadeAnimation={animate}
        markerZoomAnimation={animate}
        className="size-full"
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={OSM_MAX_ZOOM} />
        <ZoomControl
          position={isRtl ? "topright" : "topleft"}
          zoomInTitle={t("mapZoomIn")}
          zoomOutTitle={t("mapZoomOut")}
        />
        <MapLabel label={label} />
        {children}
      </MapContainer>
    </div>
  );
}

type PinMarkerProps = Readonly<
  Omit<MarkerProps, "position" | "icon" | "title"> & {
    point: LatLng;
    /** Accessible name and tooltip of the pin. */
    title: string;
  }
>;

/** The brand pin; keyboard-focusable and named for screen readers. */
export function PinMarker({ point, title, eventHandlers, ...rest }: PinMarkerProps) {
  return (
    <Marker
      {...rest}
      position={toLeaflet(point)}
      icon={brandPinIcon()}
      title={title}
      eventHandlers={{
        ...eventHandlers,
        add: (event) => {
          (event.target as L.Marker).getElement()?.setAttribute("aria-label", title);
          eventHandlers?.add?.(event);
        },
      }}
    />
  );
}

/** Calls `onPick` with the (rounded) point the user clicked or tapped. */
export function MapClickPicker({ onPick }: Readonly<{ onPick: (point: LatLng) => void }>) {
  useMapEvents({
    click: (event: LeafletMouseEvent) => onPick(roundLatLng(event.latlng)),
  });
  return null;
}

export type MapViewTarget =
  | { readonly kind: "point"; readonly point: LatLng; readonly zoom: number }
  | { readonly kind: "bounds"; readonly points: readonly LatLng[] };

/**
 * Moves the map whenever `target` changes identity: flies to a point, or fits
 * every point in view. Jumps without animation under reduced motion.
 */
export function MapViewSync({ target }: Readonly<{ target: MapViewTarget | null }>) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const animate = !prefersReducedMotion();
    if (target.kind === "point") {
      if (animate) map.flyTo(toLeaflet(target.point), target.zoom);
      else map.setView(toLeaflet(target.point), target.zoom, { animate: false });
      return;
    }
    if (target.points.length === 0) return;
    if (target.points.length === 1) {
      map.setView(toLeaflet(target.points[0]), POINT_ZOOM, { animate });
      return;
    }
    map.fitBounds(L.latLngBounds(target.points.map(toLeaflet)), { padding: FIT_PADDING, maxZoom: POINT_ZOOM, animate });
  }, [map, target]);
  return null;
}
