"use client";

import { useCallback, useState } from "react";
import { roundLatLng, type LatLng } from "@/lib/geo/coordinates";

export type LocateStatus = "idle" | "locating" | "denied" | "unavailable" | "unsupported";

const POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 15_000,
  maximumAge: 60_000,
};

/** One-shot browser geolocation with the states the UI has to explain. */
export function useLocateMe() {
  const [status, setStatus] = useState<LocateStatus>("idle");

  const locate = useCallback((onLocated: (point: LatLng) => void) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unsupported");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStatus("idle");
        onLocated(roundLatLng({ lat: position.coords.latitude, lng: position.coords.longitude }));
      },
      (error) => setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      POSITION_OPTIONS,
    );
  }, []);

  return { status, locate };
}
