import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import ReactDOMServer from "react-dom/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStatusRow,
} from "../src/components/ui/atoms/shadcn/table";

const h = React.createElement;
const { renderToStaticMarkup } = ReactDOMServer;

function render(body: React.ReactNode, label?: string): string {
  return renderToStaticMarkup(
    h(
      Table,
      { label },
      h(TableHeader, null, h(TableRow, null, h(TableHead, null, "Name"), h(TableHead, null, "Email"))),
      h(TableBody, null, body),
    ),
  );
}

test("a labelled table is a named, keyboard-focusable scroll region using the table radius", () => {
  const html = render(h(TableRow, null, h(TableCell, null, "Ada"), h(TableCell, null, "ada@example.test")), "Users");
  assert.match(html, /^<section[^>]*data-slot="table-container"/);
  assert.match(html, /aria-label="Users"/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /rounded-\(--radius-table\)/);
  assert.match(html, /overflow-auto/);
  assert.match(html, /focus-visible:ring-2/);
});

test("the header row sticks while the body scrolls", () => {
  const html = render(null, "Users");
  assert.match(html, /<thead[^>]*data-slot="table-header"[^>]*class="[^"]*sticky top-0/);
});

test("empty and error rows span every column and announce the message in an <output>", () => {
  const empty = render(h(TableStatusRow, { colSpan: 2, status: "empty" }, "No users yet"));
  assert.match(empty, /<td[^>]*colSpan="2"/i);
  assert.match(empty, /<output aria-live="polite" class="[^"]*text-muted-foreground[^"]*">No users yet<\/output>/);
  assert.doesNotMatch(empty, /role="status"/);

  const error = render(h(TableStatusRow, { colSpan: 2, status: "error" }, "Could not load users"));
  assert.match(error, /<output aria-live="polite" class="[^"]*text-destructive[^"]*">Could not load users<\/output>/);
});

test("loading renders hidden placeholder rows plus one announced message", () => {
  const html = render(h(TableStatusRow, { colSpan: 3, status: "loading", rows: 4 }, "Loading users…"));
  assert.equal(html.match(/<tr[^>]*aria-hidden="true"/g)?.length, 4);
  assert.equal(html.match(/<output/g)?.length, 1);
  assert.match(html, /<tr class="sr-only"><td colSpan="3"><output aria-live="polite">Loading users…<\/output>/i);
  assert.match(html, /motion-reduce:animate-none/);
});

test("loading defaults to three placeholder rows", () => {
  const html = render(h(TableStatusRow, { colSpan: 1, status: "loading" }, "Loading"));
  assert.equal(html.match(/<tr[^>]*aria-hidden="true"/g)?.length, 3);
});
