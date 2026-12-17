import { formatLatLng, type LatLng } from "./coordinates";

/*
 * Coordinates are formatted numbers, so these URLs need no further encoding.
 */

/** Opens the point in Google Maps (web or app) without an API key. */
export function googleMapsUrl(point: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${formatLatLng(point)}`;
}

/** Opens the point on openstreetmap.org with a marker at street zoom. */
export function openStreetMapUrl(point: LatLng, zoom = 16): string {
  const [lat, lng] = formatLatLng(point).split(",");
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;
}
