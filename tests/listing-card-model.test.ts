import assert from "node:assert/strict";
import test from "node:test";
import {
  LISTING_VARIANT_GRID,
  adSlotAfter,
  formatListingPrice,
  listingCoverImage,
  listingHref,
  listingVariantColumns,
} from "../src/lib/listing-card-model";
import { LISTING_GRID_CLASS, listingGridNumCols } from "../src/lib/listing-grid";

test("prices are grouped per locale and keep the currency", () => {
  assert.equal(formatListingPrice(1500, "AFN", "en"), "1,500 AFN");
  assert.equal(formatListingPrice("25000", null, "en"), "25,000");
  assert.equal(formatListingPrice("1,200.5", "USD", "en"), "1,200.5 USD");
  assert.equal(formatListingPrice(1500, "AFN", "fa"), `${new Intl.NumberFormat("fa-AF").format(1500)} AFN`);
});

test("free-form prices pass through and empty prices return null", () => {
  assert.equal(formatListingPrice("Negotiable", "", "en"), "Negotiable");
  assert.equal(formatListingPrice(null, "AFN", "en"), null);
  assert.equal(formatListingPrice("   ", "AFN", "en"), null);
});

test("cover image prefers the first usable image, then imageUrl, then the category illustration", () => {
  assert.equal(listingCoverImage({ id: 1, title: "a", images: [null, { url: "uploads/a.jpg" }] }), "/uploads/a.jpg");
  assert.equal(listingCoverImage({ id: 1, title: "a", images: [], imageUrl: "https://cdn.example.com/x.png" }), "https://cdn.example.com/x.png");
  assert.equal(listingCoverImage({ id: 1, title: "a", category: { name: "Cars" } }), "/images/mock/automotive.svg");
});

test("listing links are encoded", () => {
  assert.equal(listingHref(42), "/listings/42");
  assert.equal(listingHref("a b"), "/listings/a%20b");
});

test("variant columns mirror the grid classes", () => {
  assert.equal(LISTING_VARIANT_GRID.grid, LISTING_GRID_CLASS);
  for (const width of [320, 640, 768, 1024, 1280, 1440]) {
    assert.equal(listingVariantColumns("grid", width), listingGridNumCols(width));
  }
  assert.deepEqual([320, 768, 1280].map((w) => listingVariantColumns("horizontal", w)), [1, 2, 3]);
  assert.deepEqual([320, 640, 1024].map((w) => listingVariantColumns("editorial", w)), [1, 2, 3]);
  assert.deepEqual([320, 1024].map((w) => listingVariantColumns("minimal", w)), [1, 2]);
  assert.match(LISTING_VARIANT_GRID.horizontal, /md:grid-cols-2 xl:grid-cols-3/);
});

test("ads follow the 3rd and 6th card on mobile and the first two rows elsewhere", () => {
  const mobile = Array.from({ length: 9 }, (_, i) => adSlotAfter(i, 1));
  assert.deepEqual(mobile, [null, null, 0, null, null, 1, null, null, null]);
  const desktop = Array.from({ length: 15 }, (_, i) => adSlotAfter(i, 5));
  assert.deepEqual(
    desktop.map((slot, i) => (slot === null ? null : [i, slot])).filter(Boolean),
    [[4, 0], [9, 1]],
  );
});
