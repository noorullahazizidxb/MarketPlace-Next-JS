import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import {
  DEVMINDS_PRODUCTS,
  FOOTER_DESKTOP_ROWS,
  devmindsProductsJsonLd,
  footerDesktopColumns,
  productCopy,
  productLogoSrc,
} from "../src/lib/devminds-products";
import { mergeCmsProducts } from "../src/lib/devminds-products.server";

const DEPLOYED_ORDER = [
  "marketplace",
  "jobs",
  "notes",
  "budget-manager",
  "ourworks",
  "devminds-main-site",
  "noor",
  "ai-meta-cleaner",
  "kinetic",
  "freelanceos",
  "viralmatrix",
  "careerforge",
  "date-converter",
  "restaurant-maps",
  "talabat-clone",
  "calc",
];

test("registry lists every deployed app once, in deployed order", () => {
  assert.equal(DEVMINDS_PRODUCTS.length, 16);
  assert.deepEqual(DEVMINDS_PRODUCTS.map((p) => p.slug), DEPLOYED_ORDER);
  assert.equal(new Set(DEVMINDS_PRODUCTS.map((p) => p.slug)).size, DEVMINDS_PRODUCTS.length);
  assert.equal(new Set(DEVMINDS_PRODUCTS.map((p) => p.cmsSlug)).size, DEVMINDS_PRODUCTS.length);
  assert.equal(new Set(DEVMINDS_PRODUCTS.map((p) => p.brandSlug)).size, DEVMINDS_PRODUCTS.length);
});

test("every product has a clean https URL with a trailing slash", () => {
  for (const p of DEVMINDS_PRODUCTS) assert.match(p.url, /^https:\/\/[a-z0-9.-]+\/$/, p.slug);
  assert.equal(DEVMINDS_PRODUCTS.find((p) => p.slug === "restaurant-maps")?.url, "https://resturant-maps.devminds.net/");
  assert.equal(DEVMINDS_PRODUCTS.find((p) => p.slug === "jobs")?.url, "https://jobs.devminds.net/");
});

test("every product has all four themed logos in public/", () => {
  for (const p of DEVMINDS_PRODUCTS) {
    for (const variant of ["light", "dark", "icon-light", "icon-dark"] as const) {
      const src = productLogoSrc(p.brandSlug, variant);
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
      assert.ok(p.logoWidths[variant] > 0, `${p.slug} ${variant} width`);
    }
  }
  assert.equal(productLogoSrc("jobs", "dark"), "/brand/products/jobs-dark.svg");
});

test("footer grid fills exactly two rows on wide screens", () => {
  assert.equal(FOOTER_DESKTOP_ROWS, 2);
  assert.equal(footerDesktopColumns(DEVMINDS_PRODUCTS.length), 8);
  assert.equal(footerDesktopColumns(16) * FOOTER_DESKTOP_ROWS, 16);
  assert.equal(footerDesktopColumns(7), 4);
  assert.equal(footerDesktopColumns(0), 1);
});

test("Dari copy is used when the interface is not English", () => {
  const jobs = DEVMINDS_PRODUCTS[1];
  assert.equal(productCopy(jobs, true).name, jobs.name);
  assert.equal(productCopy(jobs, false).name, jobs.fa.name);
});

test("CMS merge refreshes names and descriptions by cmsSlug", () => {
  const merged = mergeCmsProducts(DEVMINDS_PRODUCTS, {
    liveProducts: [
      { slug: "jobs-devminds", title: "DevMinds Jobs & Education Hub", shortTitle: "Jobs Hub", summary: "Fresh summary." },
      { slug: "devminds-notes", title: "DevMinds Notes", summary: "Notes summary." },
    ],
  });
  const jobs = merged.find((p) => p.slug === "jobs");
  assert.equal(jobs?.name, "Jobs Hub");
  assert.equal(jobs?.description, "Fresh summary.");
  assert.equal(jobs?.url, "https://jobs.devminds.net/");
  assert.equal(merged.length, DEVMINDS_PRODUCTS.length);
  const notes = merged.find((p) => p.slug === "notes");
  assert.equal(notes?.name, DEVMINDS_PRODUCTS.find((p) => p.slug === "notes")?.name, "no shortTitle keeps the registry name");
  assert.equal(notes?.description, "Notes summary.");
});

test("CMS merge falls back to the registry for invalid payloads", () => {
  for (const payload of [null, "oops", 42, {}, { liveProducts: "nope" }, { liveProducts: [{ slug: 1 }] }]) {
    assert.deepEqual(mergeCmsProducts(DEVMINDS_PRODUCTS, payload), [...DEVMINDS_PRODUCTS]);
  }
});

test("CMS merge ignores unknown slugs, -copy duplicates and malformed items", () => {
  const merged = mergeCmsProducts(DEVMINDS_PRODUCTS, {
    liveProducts: [
      { slug: "ota-travel-platform", title: "OTA", summary: "Not deployed." },
      { slug: "marketplace-devminds-copy", title: "Copy", summary: "Duplicate." },
      { slug: "devminds-notes", shortTitle: "", summary: "Empty short title." },
    ],
  });
  const names: string[] = merged.map((p) => p.name);
  assert.ok(!names.includes("OTA") && !names.includes("Copy"));
  assert.deepEqual(merged, [...DEVMINDS_PRODUCTS]);
});

test("JSON-LD ItemList mirrors the registry", () => {
  const ld = devmindsProductsJsonLd(DEVMINDS_PRODUCTS);
  assert.equal(ld.itemListElement.length, DEVMINDS_PRODUCTS.length);
  assert.equal(ld.itemListElement[0].position, 1);
  assert.equal(ld.itemListElement[0].item.url, DEVMINDS_PRODUCTS[0].url);
});
