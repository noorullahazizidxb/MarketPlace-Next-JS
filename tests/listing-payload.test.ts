import assert from "node:assert/strict";
import test from "node:test";
import { buildListingFormData, type ListingFormValues } from "../src/lib/listing-payload";
import { LOCATION_LABEL_MAX_LENGTH } from "../src/lib/geo/location-label";
import { listingLocationSummary, mappableListings } from "../src/lib/listing-card-model";
import { listingsViewQuery, parseListingsView } from "../src/lib/listings-view";

const values: ListingFormValues = {
  title: "Two-room flat",
  description: "Sunny flat close to the bazaar.",
  listingType: "RENT",
  price: 15000,
  currency: "AFG",
  location: "Kabul",
  address: "  Shahr-e Naw, Kabul  ",
  categoryId: 4,
  latitude: 34.5553,
  longitude: 69.2075,
};
const noImages = { newImages: [], removedImageIds: [] };
const create = { kind: "create" } as const;
const savedPoint = { lat: 34.5553, lng: 69.2075 };

test("create sends the coordinates as numeric strings with the trimmed address", () => {
  const body = buildListingFormData(values, noImages, create);
  assert.equal(body.get("latitude"), "34.5553");
  assert.equal(body.get("longitude"), "69.2075");
  assert.equal(body.get("address"), "Shahr-e Naw, Kabul");
  assert.equal(body.get("location"), "Kabul");
  assert.equal(body.get("price"), "15000");
  assert.equal(body.get("categoryId"), "4");
  assert.equal(body.get("contactVisibility"), "HIDE_SELLER");
  assert.equal(body.has("removeImages"), false);
});

test("a listing without a pin sends neither coordinate and omits an empty address on create", () => {
  const body = buildListingFormData({ ...values, latitude: null, longitude: null, address: "  " }, noImages, create);
  assert.equal(body.has("latitude"), false);
  assert.equal(body.has("longitude"), false);
  assert.equal(body.has("address"), false);
});

test("half a pin is never sent", () => {
  const body = buildListingFormData({ ...values, longitude: null }, noImages, create);
  assert.equal(body.has("latitude"), false);
  assert.equal(body.has("longitude"), false);
});

test("update sends an empty address to clear it, plus new and removed images", () => {
  const file = new File(["x"], "flat.jpg", { type: "image/jpeg" });
  const body = buildListingFormData(
    { ...values, address: "" },
    { newImages: [file], removedImageIds: ["7", "9"] },
    { kind: "update", savedPoint },
  );
  assert.equal(body.get("address"), "");
  assert.equal((body.get("images") as File).name, "flat.jpg");
  assert.equal(body.get("removeImages"), JSON.stringify(["7", "9"]));
});

test("removing a saved pin on update sends both coordinates as '' in the same body", () => {
  const body = buildListingFormData(
    { ...values, latitude: null, longitude: null },
    noImages,
    { kind: "update", savedPoint },
  );
  assert.deepEqual(body.getAll("latitude"), [""]);
  assert.deepEqual(body.getAll("longitude"), [""]);
});

test("update keeps or moves a pin with numbers and sends no clear when there was no saved pin", () => {
  const moved = buildListingFormData({ ...values, latitude: 35, longitude: 69 }, noImages, { kind: "update", savedPoint });
  assert.deepEqual(moved.getAll("latitude"), ["35"]);
  assert.deepEqual(moved.getAll("longitude"), ["69"]);
  const neverPinned = buildListingFormData(
    { ...values, latitude: null, longitude: null },
    noImages,
    { kind: "update", savedPoint: null },
  );
  assert.equal(neverPinned.has("latitude"), false);
  assert.equal(neverPinned.has("longitude"), false);
});

test("a Nominatim-length address is clamped so the API's 191-character cap never fails submission", () => {
  const longName = Array.from({ length: 40 }, (_, i) => `Street ${i}`).join(", ");
  const body = buildListingFormData({ ...values, address: longName }, noImages, create);
  const address = body.get("address");
  assert.equal(typeof address, "string");
  assert.ok((address as string).length <= LOCATION_LABEL_MAX_LENGTH);
  assert.ok(longName.startsWith(address as string));
});

test("card location badge uses the region, then the address, then 'on map'", () => {
  assert.deepEqual(listingLocationSummary({ location: " Herat ", address: "Street 1" }), { label: "Herat", pinned: false });
  assert.deepEqual(listingLocationSummary({ location: "", address: "Street 1", latitude: "34.3", longitude: "62.2" }), {
    label: "Street 1",
    pinned: true,
  });
  assert.deepEqual(listingLocationSummary({ latitude: 34.3, longitude: 62.2 }), { label: null, pinned: true });
  assert.deepEqual(listingLocationSummary({}), { label: null, pinned: false });
});

test("only listings with a full valid pin reach the map", () => {
  const listings = [
    { id: 1, latitude: 34.5, longitude: 69.2 },
    { id: 2, latitude: null, longitude: null },
    { id: 3, latitude: "36.7", longitude: "67.1" },
    { id: 4, latitude: 34.5 },
  ];
  assert.deepEqual(
    mappableListings(listings).map(({ listing, point }) => [listing.id, point]),
    [
      [1, { lat: 34.5, lng: 69.2 }],
      [3, { lat: 36.7, lng: 67.1 }],
    ],
  );
});

test("the browse view lives in ?view=map and keeps the other params", () => {
  assert.equal(parseListingsView("map"), "map");
  assert.equal(parseListingsView("grid"), "list");
  assert.equal(parseListingsView(null), "list");
  assert.equal(listingsViewQuery("type=RENT&page=2", "map"), "?type=RENT&page=2&view=map");
  assert.equal(listingsViewQuery("type=RENT&view=map", "list"), "?type=RENT");
  assert.equal(listingsViewQuery("view=map", "list"), "");
});
