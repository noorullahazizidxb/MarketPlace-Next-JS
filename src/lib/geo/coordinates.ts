/**
 * The one home for map coordinates: types, zod validation and the default
 * view. No React or Leaflet here, so forms, maps and tests share the rules.
 */
import { z } from "zod";

export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

/** Kabul, framed so the whole of Afghanistan is visible. */
export const DEFAULT_MAP_VIEW = { center: { lat: 34.5553, lng: 69.2075 }, zoom: 6 } as const;
/** Zoom used when a single point (a picked place or one listing) is shown. */
export const POINT_ZOOM = 15;
/** Six decimals is ~11 cm: more precision only leaks noise from the pointer. */
const COORDINATE_DECIMALS = 6;

export const latitudeSchema = z.number().finite().min(-90).max(90);
export const longitudeSchema = z.number().finite().min(-180).max(180);
export const latLngSchema = z.object({ lat: latitudeSchema, lng: longitudeSchema });

/** Form shape: both coordinates or neither (the API rejects half a pair). */
export const listingCoordinatesShape = {
  latitude: latitudeSchema.nullable(),
  longitude: longitudeSchema.nullable(),
};

export interface CoordinatePairValues {
  latitude: number | null;
  longitude: number | null;
}

export function isCoordinatePairConsistent(values: CoordinatePairValues): boolean {
  return (values.latitude === null) === (values.longitude === null);
}

export function roundCoordinate(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
}

export function roundLatLng(point: LatLng): LatLng {
  return { lat: roundCoordinate(point.lat), lng: roundCoordinate(point.lng) };
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Reads a coordinate pair from an API payload (numbers or numeric strings).
 * Null when either half is missing, not numeric or out of range.
 */
export function toLatLng(latitude: unknown, longitude: unknown): LatLng | null {
  const parsed = latLngSchema.safeParse({ lat: toFiniteNumber(latitude), lng: toFiniteNumber(longitude) });
  return parsed.success ? parsed.data : null;
}

export function formatLatLng(point: LatLng): string {
  return `${point.lat.toFixed(COORDINATE_DECIMALS)},${point.lng.toFixed(COORDINATE_DECIMALS)}`;
}

export function samePoint(a: LatLng | null, b: LatLng | null): boolean {
  if (!a || !b) return a === b;
  return a.lat === b.lat && a.lng === b.lng;
}
