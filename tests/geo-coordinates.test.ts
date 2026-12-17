import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import {
  DEFAULT_MAP_VIEW,
  formatLatLng,
  isCoordinatePairConsistent,
  latLngSchema,
  listingCoordinatesShape,
  roundLatLng,
  samePoint,
  toLatLng,
} from "../src/lib/geo/coordinates";
import { googleMapsUrl, openStreetMapUrl } from "../src/lib/geo/map-links";

const kabul = { lat: 34.5553, lng: 69.2075 };

test("the default view frames Afghanistan from Kabul", () => {
  assert.deepEqual(DEFAULT_MAP_VIEW, { center: kabul, zoom: 6 });
});

test("latitude and longitude accept their full ranges and reject the rest", () => {
  assert.equal(latLngSchema.safeParse({ lat: 90, lng: -180 }).success, true);
  assert.equal(latLngSchema.safeParse({ lat: -90, lng: 180 }).success, true);
  assert.equal(latLngSchema.safeParse({ lat: 90.0001, lng: 0 }).success, false);
  assert.equal(latLngSchema.safeParse({ lat: 0, lng: -180.5 }).success, false);
  assert.equal(latLngSchema.safeParse({ lat: Number.NaN, lng: 0 }).success, false);
  assert.equal(latLngSchema.safeParse({ lat: Number.POSITIVE_INFINITY, lng: 0 }).success, false);
});

test("the form schema wants both coordinates or neither", () => {
  const form = z.object(listingCoordinatesShape).refine(isCoordinatePairConsistent);
  assert.equal(form.safeParse({ latitude: null, longitude: null }).success, true);
  assert.equal(form.safeParse({ latitude: 34.5, longitude: 69.2 }).success, true);
  assert.equal(form.safeParse({ latitude: 34.5, longitude: null }).success, false);
  assert.equal(form.safeParse({ latitude: null, longitude: 69.2 }).success, false);
  assert.equal(form.safeParse({ latitude: 120, longitude: 69.2 }).success, false);
});

test("API coordinates are read from numbers or numeric strings, else null", () => {
  assert.deepEqual(toLatLng(34.5553, 69.2075), kabul);
  assert.deepEqual(toLatLng("34.5553", " 69.2075 "), kabul);
  assert.deepEqual(toLatLng(0, 0), { lat: 0, lng: 0 });
  assert.equal(toLatLng(null, null), null);
  assert.equal(toLatLng(undefined, 69.2), null);
  assert.equal(toLatLng(34.5, null), null);
  assert.equal(toLatLng("", ""), null);
  assert.equal(toLatLng("north", "69"), null);
  assert.equal(toLatLng(91, 69), null);
});

test("points are rounded and formatted to six decimals", () => {
  assert.deepEqual(roundLatLng({ lat: 34.55531234567, lng: 69.20759999999 }), { lat: 34.555312, lng: 69.2076 });
  assert.equal(formatLatLng(kabul), "34.555300,69.207500");
  assert.equal(formatLatLng({ lat: -1.5, lng: -70 }), "-1.500000,-70.000000");
});

test("samePoint compares by value", () => {
  assert.equal(samePoint({ ...kabul }, { ...kabul }), true);
  assert.equal(samePoint(kabul, { lat: kabul.lat, lng: 0 }), false);
  assert.equal(samePoint(null, null), true);
  assert.equal(samePoint(kabul, null), false);
});

test("Google Maps link searches the exact coordinates", () => {
  assert.equal(googleMapsUrl(kabul), "https://www.google.com/maps/search/?api=1&query=34.555300,69.207500");
});

test("OpenStreetMap link drops a marker and zooms to street level", () => {
  assert.equal(
    openStreetMapUrl(kabul),
    "https://www.openstreetmap.org/?mlat=34.555300&mlon=69.207500#map=16/34.555300/69.207500",
  );
  assert.equal(
    openStreetMapUrl({ lat: -12.5, lng: 130.25 }, 12),
    "https://www.openstreetmap.org/?mlat=-12.500000&mlon=130.250000#map=12/-12.500000/130.250000",
  );
});
