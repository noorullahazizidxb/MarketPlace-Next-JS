import assert from "node:assert/strict";
import test from "node:test";
import {
  NOMINATIM_MIN_INTERVAL_MS,
  PLACE_SEARCH_DEBOUNCE_MS,
  buildReverseUrl,
  buildSearchUrl,
  createRequestThrottle,
  isSearchableQuery,
  parseReverseResponse,
  parseSearchResponse,
  searchPlaces,
  type Clock,
} from "../src/lib/geo/nominatim";

test("search waits for 3 characters and a 600 ms pause, and sends at most 1 request per second", () => {
  assert.equal(isSearchableQuery("ka"), false);
  assert.equal(isSearchableQuery("  ka  "), false);
  assert.equal(isSearchableQuery("kab"), true);
  assert.ok(PLACE_SEARCH_DEBOUNCE_MS >= 600);
  assert.ok(NOMINATIM_MIN_INTERVAL_MS >= 1000);
});

test("search URL asks for 5 jsonv2 results in the reader's language", () => {
  const url = new URL(buildSearchUrl("  Shahr-e Naw, Kabul ", "fa", "af"));
  assert.equal(url.origin + url.pathname, "https://nominatim.openstreetmap.org/search");
  assert.equal(url.searchParams.get("format"), "jsonv2");
  assert.equal(url.searchParams.get("q"), "Shahr-e Naw, Kabul");
  assert.equal(url.searchParams.get("limit"), "5");
  assert.equal(url.searchParams.get("accept-language"), "fa,en");
  assert.equal(url.searchParams.get("countrycodes"), "af");
  const worldwide = new URL(buildSearchUrl("Dubai", "en"));
  assert.equal(worldwide.searchParams.get("accept-language"), "en");
  assert.equal(worldwide.searchParams.has("countrycodes"), false);
});

test("reverse URL carries the point and language", () => {
  const url = new URL(buildReverseUrl({ lat: 34.5553, lng: 69.2075 }, "en"));
  assert.equal(url.pathname, "/reverse");
  assert.equal(url.searchParams.get("lat"), "34.5553");
  assert.equal(url.searchParams.get("lon"), "69.2075");
  assert.equal(url.searchParams.get("format"), "jsonv2");
  assert.equal(url.searchParams.get("accept-language"), "en");
});

test("search responses are validated, rounded and stripped of unusable rows", () => {
  const results = parseSearchResponse([
    { place_id: 1, display_name: "Kabul, Afghanistan", lat: "34.5553123456", lon: "69.2075", extra: true },
    { place_id: 2, display_name: "Broken", lat: "north", lon: "69" },
    { place_id: 3, display_name: "", lat: "1", lon: "2" },
  ]);
  assert.deepEqual(results, [{ id: "1", label: "Kabul, Afghanistan", point: { lat: 34.555312, lng: 69.2075 } }]);
  assert.deepEqual(parseSearchResponse({ error: "bad" }), []);
});

test("reverse responses give the address or null", () => {
  assert.equal(parseReverseResponse({ display_name: "Kabul, Afghanistan" }), "Kabul, Afghanistan");
  assert.equal(parseReverseResponse({ error: "Unable to geocode" }), null);
  assert.equal(parseReverseResponse("nope"), null);
});

function fakeClock(start = 10_000) {
  let now = start;
  const sleeps: number[] = [];
  const clock: Clock = {
    now: () => now,
    sleep: async (ms) => {
      sleeps.push(ms);
      now += ms;
    },
  };
  return { clock, sleeps, advance: (ms: number) => (now += ms) };
}

test("the throttle spaces requests at least the interval apart, in call order", async () => {
  const { clock, sleeps, advance } = fakeClock();
  const wait = createRequestThrottle(1000, clock);
  await wait();
  assert.deepEqual(sleeps, []);
  await wait();
  assert.deepEqual(sleeps, [1000]);
  advance(400);
  await wait();
  assert.deepEqual(sleeps, [1000, 600]);
  advance(5000);
  await wait();
  assert.deepEqual(sleeps, [1000, 600]);
});

test("concurrent callers each get their own later slot", async () => {
  const { clock, sleeps } = fakeClock();
  const wait = createRequestThrottle(1000, { now: clock.now, sleep: async (ms) => void sleeps.push(ms) });
  await Promise.all([wait(), wait(), wait()]);
  assert.deepEqual(sleeps, [1000, 2000]);
});

test("an aborted caller never gets a slot", async () => {
  const { clock } = fakeClock();
  const wait = createRequestThrottle(1000, clock);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(wait(controller.signal), { name: "AbortError" });
});

test("search prefers Afghanistan and falls back to worldwide when nothing matches", async (t) => {
  const requested: string[] = [];
  const replies: unknown[] = [[], [{ place_id: 9, display_name: "Dubai, UAE", lat: "25.2", lon: "55.27" }]];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    requested.push(url);
    return new Response(JSON.stringify(replies.shift()), { status: 200 });
  });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const pending = searchPlaces("Dubai", "en");
  // Each call waits for its own one-second slot.
  for (let i = 0; i < 4; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
    t.mock.timers.tick(NOMINATIM_MIN_INTERVAL_MS);
  }
  const results = await pending;
  assert.equal(requested.length, 2);
  assert.equal(new URL(requested[0]).searchParams.get("countrycodes"), "af");
  assert.equal(new URL(requested[1]).searchParams.has("countrycodes"), false);
  assert.deepEqual(results, [{ id: "9", label: "Dubai, UAE", point: { lat: 25.2, lng: 55.27 } }]);
});
