import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import ReactDOMServer from "react-dom/server";
import { describedBy, domOnlyValues, toInputValue, unsyncedDomValue } from "../src/lib/forms/input-value.ts";
import { TextInputField } from "../src/components/ui/atoms/shadcn/TextInputField.tsx";

const { renderToStaticMarkup } = ReactDOMServer;

function noop(): void {}

test("toInputValue keeps a controlled input controlled for empty and numeric values", () => {
  assert.equal(toInputValue(undefined), "");
  assert.equal(toInputValue(null), "");
  assert.equal(toInputValue(""), "");
  assert.equal(toInputValue(0), "0");
  assert.equal(toInputValue(42.5), "42.5");
  assert.equal(toInputValue("  keep spaces "), "  keep spaces ", "the value is never trimmed or reformatted");
});

test("unsyncedDomValue reports values written outside React and nothing else", () => {
  assert.equal(unsyncedDomValue("abc", "abc"), null);
  assert.equal(unsyncedDomValue("", undefined), null);
  assert.equal(unsyncedDomValue("7", 7), null);
  assert.equal(unsyncedDomValue("+93700123456", ""), "+93700123456", "autofilled value is adopted");
  assert.equal(unsyncedDomValue("", "typed"), "", "a cleared DOM value is adopted too");
});

test("describedBy joins only real ids", () => {
  assert.equal(describedBy(undefined, false, null, ""), undefined);
  assert.equal(describedBy("a-error"), "a-error");
  assert.equal(describedBy("a-error", undefined, "rules"), "a-error rules");
});

test("a controlled field whose value is still undefined renders an empty controlled value", () => {
  const props = { id: "name", label: "Name", value: undefined as unknown as string, onChange: noop };
  const html = renderToStaticMarkup(React.createElement(TextInputField, props));
  assert.match(html, /<input[^>]*value=""/);
});

test("an uncontrolled (register-style) field renders no value attribute and keeps defaultValue", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextInputField, { id: "email", name: "email", label: "Email", onChange: noop }),
  );
  assert.doesNotMatch(html, /<input[^>]*\svalue=/);
  const withDefault = renderToStaticMarkup(
    React.createElement(TextInputField, { id: "city", label: "City", defaultValue: "Kabul" }),
  );
  assert.match(withDefault, /<input[^>]*value="Kabul"/);
});

test("the field links its label, error and caller description, and floats the label with CSS only", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextInputField, {
      id: "pw",
      label: "Password",
      required: true,
      error: "Too short",
      "aria-describedby": "pw-rules",
      value: "",
      onChange: noop,
    }),
  );
  assert.match(html, /<label[^>]*for="pw"/);
  assert.match(html, /aria-describedby="pw-error pw-rules"/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /<p id="pw-error"[^>]*role="alert"[^>]*>Too short<\/p>/);
  assert.match(html, /placeholder=" "/);
  assert.match(html, /peer-\[:not\(:placeholder-shown\)\]:top-/);
  assert.match(html, /peer-autofill:top-/);
  const empty = renderToStaticMarkup(React.createElement(TextInputField, { id: "e", label: "E", value: "", onChange: noop }));
  const filled = renderToStaticMarkup(React.createElement(TextInputField, { id: "e", label: "E", value: "typed", onChange: noop }));
  const styleOf = (markup: string) => /<input[^>]*style="([^"]*)"/.exec(markup)?.[1];
  assert.match(styleOf(empty) ?? "", /padding-block-start:var\(--text-input-padding-block-start\)/);
  assert.equal(styleOf(empty), styleOf(filled), "geometry is fixed, not toggled by the value");
});

test("a field without an id still gets a unique, linked id", () => {
  const html = renderToStaticMarkup(
    React.createElement("div", null,
      React.createElement(TextInputField, { label: "Same", value: "", onChange: noop }),
      React.createElement(TextInputField, { label: "Same", value: "", onChange: noop }),
    ),
  );
  const ids = [...html.matchAll(/<input[^>]*id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
  for (const id of ids) assert.ok(html.includes(`for="${id}"`));
});

test("domOnlyValues returns only fields the DOM shows but the form state lacks", () => {
  const state: Record<string, string> = { email: "", password: "Secret1!", phone: "" };
  const dom: Record<string, string | null> = { email: "a@b.co", password: "Secret1!", phone: null };
  const names = ["email", "password", "phone"] as const;
  assert.deepEqual(
    domOnlyValues(names, (name) => state[name], (name) => dom[name]),
    [["email", "a@b.co"]],
  );
});
