import assert from "node:assert/strict";
import test from "node:test";
import {
  LOCATION_LABEL_MAX_LENGTH,
  clampLocationLabel,
  locationLabelSchema,
} from "../src/lib/geo/location-label";

test("short labels are only trimmed", () => {
  assert.equal(clampLocationLabel("  Shahr-e Naw, Kabul  "), "Shahr-e Naw, Kabul");
  assert.equal(clampLocationLabel(""), "");
});

test("a label at the cap is kept whole", () => {
  const exact = "a".repeat(LOCATION_LABEL_MAX_LENGTH);
  assert.equal(clampLocationLabel(exact), exact);
});

test("long labels are cut at the cap without a dangling separator", () => {
  const cutAtComma = `${"a".repeat(LOCATION_LABEL_MAX_LENGTH - 2)}, Kabul`;
  assert.equal(clampLocationLabel(cutAtComma), "a".repeat(LOCATION_LABEL_MAX_LENGTH - 2));
  const dari = `${"ب".repeat(LOCATION_LABEL_MAX_LENGTH - 1)}، کابل`;
  assert.equal(clampLocationLabel(dari), "ب".repeat(LOCATION_LABEL_MAX_LENGTH - 1));
});

test("a cut never splits a surrogate pair", () => {
  const emoji = "\u{1F3E0}";
  const label = `${"a".repeat(LOCATION_LABEL_MAX_LENGTH - 1)}${emoji}tail`;
  const clamped = clampLocationLabel(label);
  assert.equal(clamped, "a".repeat(LOCATION_LABEL_MAX_LENGTH - 1));
  assert.ok(clamped.isWellFormed());
});

test("the form schema turns missing into empty and clamps instead of failing", () => {
  assert.equal(locationLabelSchema.parse(undefined), "");
  const parsed = locationLabelSchema.safeParse("x".repeat(500));
  assert.equal(parsed.success, true);
  assert.equal(parsed.success && parsed.data.length, LOCATION_LABEL_MAX_LENGTH);
});
