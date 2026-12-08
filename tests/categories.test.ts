import assert from "node:assert/strict";
import test from "node:test";
import { CATEGORY_INDENT_CLASSES, categoryIndentClass } from "../src/lib/category-tree.ts";
import { formatMessage, translations } from "../src/lib/i18n.ts";

test("category rows indent with logical (RTL-safe) padding, capped at the deepest step", () => {
  assert.equal(categoryIndentClass(0), "");
  assert.equal(categoryIndentClass(1), "ps-3");
  assert.equal(categoryIndentClass(5), "ps-15");
  assert.equal(categoryIndentClass(12), "ps-15");
  assert.equal(categoryIndentClass(-1), "");
  assert.equal(categoryIndentClass(Number.NaN), "");
  for (const cls of CATEGORY_INDENT_CLASSES) assert.doesNotMatch(cls, /\b(pl|pr|ml|mr)-/);
});

test("formatMessage fills named placeholders and leaves unknown ones", () => {
  assert.equal(formatMessage("Delete {name}", { name: "Phones" }), "Delete Phones");
  assert.equal(formatMessage("{n} sub-categories", { n: 3 }), "3 sub-categories");
  assert.equal(formatMessage("{a} and {b}", { a: "x" }), "x and {b}");
});

test("the category delete flow has confirm copy in English and Dari", () => {
  const keys = ["deleteCategory", "deleteCategoryTitle", "deleteCategoryBody", "expandCategory", "toggleCategoryActive"] as const;
  for (const locale of ["en", "fa"] as const) {
    const messages = translations[locale] as Record<string, string>;
    for (const key of keys) assert.ok(messages[key], `${locale}.${key}`);
    assert.match(messages.deleteCategoryBody, /\{name\}/, `${locale} body names the category`);
  }
  assert.notEqual(translations.en.deleteCategoryTitle, translations.fa.deleteCategoryTitle);
});
