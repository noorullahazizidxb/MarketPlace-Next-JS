import assert from "node:assert/strict";
import test from "node:test";
import { LISTING_CREATE_STEP_TITLE_KEYS } from "../src/lib/listing-create-steps";
import { formatMessage, translations } from "../src/lib/i18n";

const STEP_TITLE_KEY = /^listingsCreateStep\d+Title$/;

test("every create-listing step title is translated in English and Dari", () => {
  for (const locale of ["en", "fa"] as const) {
    const messages = translations[locale] as Record<string, string>;
    for (const key of LISTING_CREATE_STEP_TITLE_KEYS) {
      assert.ok(messages[key], `${locale}.${key}`);
      assert.notEqual(messages[key], key, `${locale}.${key} is not the raw key`);
    }
    const localeStepKeys = Object.keys(messages).filter((key) => STEP_TITLE_KEY.test(key));
    assert.deepEqual([...localeStepKeys].sort(), [...LISTING_CREATE_STEP_TITLE_KEYS].sort(), `${locale} step keys match the wizard`);
  }
  assert.notEqual(translations.en.listingsCreateStep4Title, translations.fa.listingsCreateStep4Title);
});

test("the create-listing step progress is localized with its placeholders", () => {
  for (const locale of ["en", "fa"] as const) {
    const template = translations[locale].listingsCreateStepProgress;
    assert.match(template, /\{step\}/);
    assert.match(template, /\{total\}/);
    assert.doesNotMatch(formatMessage(template, { step: 4, total: 4 }), /\{\w+\}/);
  }
  assert.equal(formatMessage(translations.en.listingsCreateStepProgress, { step: 4, total: 4 }), "Step 4 of 4");
});
