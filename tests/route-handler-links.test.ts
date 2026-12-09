import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

/** Opening `<Link ...>` tags (props may span lines). */
function linkTags(source: string): string[] {
  return [...source.matchAll(/<Link\b[^>]*>/g)].map((match) => match[0]);
}

const ROUTE_HANDLER_HREF = /href=\{?\s*["'`]\/api\//;
const OAUTH_HREF = /href=\{\s*[\w.]*(AuthUrl|googleUrl|facebookUrl)\b/;

test("route handlers (/api/*) and OAuth entry points are never linked with next/link", () => {
  // next/link prefetches its href in the background and navigates client-side.
  // For /api/auth/* that fetch follows the 307 to Google/Facebook and fails CORS.
  const offenders = tsxFiles(SRC).flatMap((file) =>
    linkTags(readFileSync(file, "utf8"))
      .filter((tag) => ROUTE_HANDLER_HREF.test(tag) || OAUTH_HREF.test(tag))
      .map((tag) => `${relative(SRC, file)}: ${tag.replace(/\s+/g, " ")}`),
  );
  assert.deepEqual(offenders, []);
});

test("the social auth buttons use plain anchors to the provider routes", () => {
  const source = readFileSync(join(SRC, "components/auth/SocialAuthButtons.tsx"), "utf8");
  assert.doesNotMatch(source, /from "next\/link"/);
  assert.equal(source.match(/<a href=\{googleUrl\}/g)?.length, 2);
  assert.equal(source.match(/<a href=\{facebookUrl\}/g)?.length, 2);
});
