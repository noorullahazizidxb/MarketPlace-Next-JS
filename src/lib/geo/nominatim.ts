/**
 * OpenStreetMap Nominatim geocoding (no API key), within its usage policy:
 * at most one request per second for the whole tab, no autocomplete-per-key
 * (callers debounce), results localised with `accept-language`.
 *
 * This is a third-party service, so it uses `fetch` directly rather than
 * `axiosClient`, which would attach the marketplace bearer token.
 */
import { z } from "zod";
import { roundLatLng, toLatLng, type LatLng } from "./coordinates";

export const NOMINATIM_ORIGIN = "https://nominatim.openstreetmap.org";
export const PLACE_SEARCH_MIN_CHARS = 3;
export const PLACE_SEARCH_DEBOUNCE_MS = 600;
export const NOMINATIM_MIN_INTERVAL_MS = 1000;
export const PLACE_SEARCH_LIMIT = 5;
/** Afghanistan first; the search falls back to worldwide when it finds nothing. */
export const PREFERRED_COUNTRY_CODES = "af";

export type GeocodeLocale = "en" | "fa";

export interface PlaceResult {
  readonly id: string;
  readonly label: string;
  readonly point: LatLng;
}

/** Dari results first, English for names that have no Dari form. */
const ACCEPT_LANGUAGE: Record<GeocodeLocale, string> = { en: "en", fa: "fa,en" };

export function isSearchableQuery(query: string): boolean {
  return query.trim().length >= PLACE_SEARCH_MIN_CHARS;
}

export function buildSearchUrl(query: string, locale: GeocodeLocale, countryCodes?: string): string {
  const url = new URL("/search", NOMINATIM_ORIGIN);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", query.trim());
  url.searchParams.set("limit", String(PLACE_SEARCH_LIMIT));
  url.searchParams.set("accept-language", ACCEPT_LANGUAGE[locale]);
  if (countryCodes) url.searchParams.set("countrycodes", countryCodes);
  return url.toString();
}

export function buildReverseUrl(point: LatLng, locale: GeocodeLocale): string {
  const url = new URL("/reverse", NOMINATIM_ORIGIN);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(point.lat));
  url.searchParams.set("lon", String(point.lng));
  url.searchParams.set("accept-language", ACCEPT_LANGUAGE[locale]);
  return url.toString();
}

const searchRowSchema = z.object({
  place_id: z.union([z.number(), z.string()]),
  display_name: z.string().min(1),
  lat: z.string(),
  lon: z.string(),
});

/** `/reverse` answers `{ error }` (HTTP 200) for points with no address, e.g. open sea. */
const reverseResponseSchema = z.object({ display_name: z.string().min(1).optional() });

/** Usable rows of a `/search` answer; a malformed row is dropped, not fatal. */
export function parseSearchResponse(payload: unknown): PlaceResult[] {
  if (!Array.isArray(payload)) return [];
  return payload.flatMap((row: unknown) => {
    const parsed = searchRowSchema.safeParse(row);
    const point = parsed.success ? toLatLng(parsed.data.lat, parsed.data.lon) : null;
    if (!parsed.success || !point) return [];
    return [{ id: String(parsed.data.place_id), label: parsed.data.display_name, point: roundLatLng(point) }];
  });
}

export function parseReverseResponse(payload: unknown): string | null {
  const parsed = reverseResponseSchema.safeParse(payload);
  return parsed.success ? (parsed.data.display_name ?? null) : null;
}

export interface Clock {
  now: () => number;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}

function abortError(): DOMException {
  return new DOMException("The request was aborted.", "AbortError");
}

export const systemClock: Clock = {
  now: () => Date.now(),
  sleep: (ms, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(abortError());
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        reject(abortError());
      }
      signal?.addEventListener("abort", onAbort, { once: true });
    }),
};

/**
 * Hands out request slots at least `intervalMs` apart, in call order. A slot
 * is reserved even if its caller aborts while waiting, which only ever errs
 * on the side of sending fewer requests.
 */
export function createRequestThrottle(intervalMs: number, clock: Clock = systemClock) {
  let nextSlotAt = Number.NEGATIVE_INFINITY;
  return async function waitForSlot(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) throw abortError();
    const now = clock.now();
    const slot = Math.max(now, nextSlotAt);
    nextSlotAt = slot + intervalMs;
    if (slot > now) await clock.sleep(slot - now, signal);
  };
}

/** One budget for every Nominatim call in this tab (search and reverse). */
const waitForNominatimSlot = createRequestThrottle(NOMINATIM_MIN_INTERVAL_MS);

async function getNominatimJson(url: string, signal?: AbortSignal): Promise<unknown> {
  await waitForNominatimSlot(signal);
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Nominatim responded ${response.status}`);
  return response.json();
}

/** Places matching `query`, preferring Afghanistan and falling back to worldwide. */
export async function searchPlaces(
  query: string,
  locale: GeocodeLocale,
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  const preferred = parseSearchResponse(
    await getNominatimJson(buildSearchUrl(query, locale, PREFERRED_COUNTRY_CODES), signal),
  );
  if (preferred.length > 0) return preferred;
  return parseSearchResponse(await getNominatimJson(buildSearchUrl(query, locale), signal));
}

/** Human-readable address of a point, or null when Nominatim has none. */
export async function reverseGeocode(point: LatLng, locale: GeocodeLocale, signal?: AbortSignal): Promise<string | null> {
  return parseReverseResponse(await getNominatimJson(buildReverseUrl(point, locale), signal));
}
