// Tests for the browser-side data helpers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOCATIONS } from "../src/locations.js";
import worker from "../src/index.js";
import { refreshOpenMeteoIfStale } from "../src/jobs.js";
import { forecastFor, summarise, searchPlaces, nearest } from "../public/forecast.js";
import { MAIN_CITIES } from "../public/map.js";

const hourlyTime = Array.from({ length: 48 }, (_, i) => `2026-12-${14 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`);
const dailyTime = ["2026-12-14", "2026-12-15", "2026-12-16"];
const place = () => ({
  hourly: Object.fromEntries(["temp", "feels", "humidity", "wind", "pop", "precip", "code"].map((k) => [k, hourlyTime.map((_, i) => i)])),
  daily: { tmax: [30, 31, 32], tmin: [24, 24, 24], pop: [80, 10, 10], precip: [9, 0, 0], uv: [9, 9, 9], code: [95, 1, 1] },
});
const data = { openmeteo: { hourlyTime, dailyTime, locations: { colombo: place(), kandy: place() } } };

test("'now' is the current Sri Lanka hour, not the hour the data was fetched", () => {
  const f = forecastFor(data, "colombo", Date.parse("2026-12-14T10:40:00+05:30"));
  assert.equal(f.hours[0].time, "2026-12-14T10:00");
  assert.equal(f.hours[0].temp, 10);
});
test("yesterday is dropped after midnight in Sri Lanka", () => {
  const f = forecastFor(data, "colombo", Date.parse("2026-12-15T00:10:00+05:30"));
  assert.equal(f.days[0].date, "2026-12-15");
});
test("missing or fully expired data gives null", () => {
  assert.equal(forecastFor({ openmeteo: null, metno: null }, "colombo"), null);
  assert.equal(forecastFor(data, "colombo", Date.parse("2027-01-10T00:00:00Z")), null);
});
test("MET Norway alone still gives a full page", () => {
  const n = 48, fill = (v) => Array(n).fill(v);
  const met = { time: Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 14, i)).toISOString()), temp: fill(27), humidity: fill(80), wind: fill(10), precip: fill(0.5), symbol: fill("lightrainshowers_day") };
  const f = forecastFor({ metno: { locations: { colombo: met } } }, "colombo", Date.UTC(2026, 11, 14, 2));
  assert.equal(f.hours[0].time, "2026-12-14T07:00");
  assert.equal(f.hours[0].label, "Light rain showers");
  assert.equal(f.days[0].max, 27);
});
test("summary names the wet provinces", () => {
  const now = Date.parse("2026-12-14T08:00:00+05:30");
  const locs = LOCATIONS.filter((l) => l.id === "colombo" || l.id === "kandy");
  assert.match(summarise(locs, data, "2026-12-14", now), /Rain likely across the island/);
  assert.match(summarise(locs, data, "2026-12-15", now), /Mostly dry/);
});
test("search and nearest place", () => {
  assert.equal(searchPlaces(LOCATIONS, "kan")[0].id, "kandy");
  assert.equal(searchPlaces(LOCATIONS, "adam")[0].id, "sri-pada");
  assert.deepEqual(searchPlaces(LOCATIONS, "zzz"), []);
  assert.equal(nearest(LOCATIONS, 6.93, 79.85).loc.id, "colombo");
  assert.ok(nearest(LOCATIONS, 52.4, 4.9).km > 1000);
});
test("home page shows only a few cities, all of them real places", () => {
  const ids = Object.keys(MAIN_CITIES);
  assert.ok(ids.length <= 10);
  for (const id of ids) assert.ok(LOCATIONS.some((l) => l.id === id), id);
});
test("an empty forecast is never cached", async () => {
  globalThis.caches = { default: { match: async () => undefined, put: async () => assert.fail("cached") } };
  const res = await worker.fetch(new Request("https://x.test/api/forecast"), { WEATHER_KV: { get: async () => null } }, { waitUntil() {} });
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  delete globalThis.caches;
});
test("hourly safety net skips fresh data and retries stale data", async () => {
  const now = Date.now();
  const env = (age) => ({ WEATHER_KV: { get: async () => ({ updated: new Date(now - age).toISOString() }) } });
  const boom = async () => { throw new Error("fetched"); };
  assert.match(await refreshOpenMeteoIfStale(env(3600e3), boom, now), /fresh/);
  await assert.rejects(refreshOpenMeteoIfStale(env(5 * 3600e3), boom, now), /fetched/);
});
