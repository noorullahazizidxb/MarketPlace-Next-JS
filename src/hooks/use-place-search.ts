"use client";

import { useEffect, useState } from "react";
import {
  PLACE_SEARCH_DEBOUNCE_MS,
  isSearchableQuery,
  searchPlaces,
  type GeocodeLocale,
  type PlaceResult,
} from "@/lib/geo/nominatim";

export type PlaceSearchState =
  | { status: "idle"; results: readonly PlaceResult[] }
  | { status: "loading"; results: readonly PlaceResult[] }
  | { status: "success"; results: readonly PlaceResult[] }
  | { status: "error"; results: readonly PlaceResult[] };

const IDLE: PlaceSearchState = { status: "idle", results: [] };

/**
 * Debounced Nominatim search: waits for a pause in typing, needs a few
 * characters, and aborts the previous request when the query changes.
 * Pass `enabled: false` to pause (e.g. right after a result was picked).
 */
export function usePlaceSearch(query: string, locale: GeocodeLocale, enabled: boolean): PlaceSearchState {
  const [state, setState] = useState<PlaceSearchState>(IDLE);
  const searchable = enabled && isSearchableQuery(query);

  useEffect(() => {
    if (!searchable) {
      setState(IDLE);
      return;
    }
    const controller = new AbortController();
    setState((previous) => ({ status: "loading", results: previous.results }));
    const timer = setTimeout(() => {
      searchPlaces(query, locale, controller.signal)
        .then((results) => setState({ status: "success", results }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          setState({ status: "error", results: [] });
        });
    }, PLACE_SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, locale, searchable]);

  return state;
}
