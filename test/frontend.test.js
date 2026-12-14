// Tests for the browser-side data helpers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOCATIONS } from "../src/locations.js";
import worker from "../src/index.js";
import { liveOpenMeteo, updatedAt } from "../src/jobs.js";
import { forecastFor, summarise, headlines, searchPlaces, nearest } from "../public/forecast.js";
import { MAIN_CITIES } from "../public/map.js";
import { translator, pickLang, LANGS, _all } from "../public/i18n.js";
import { SKY_KEYS } from "../public/weather-codes.js";
const en = translator("en");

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
  assert.equal(f.hours[0].sky, "lightShowers");
  assert.equal(f.days[0].max, 27);
});
test("summary names the wet provinces", () => {
  const now = Date.parse("2026-12-14T08:00:00+05:30");
  const locs = LOCATIONS.filter((l) => l.id === "colombo" || l.id === "kandy");
  assert.match(summarise(locs, data, "2026-12-14", en, now), /Rain likely across the island/);
  assert.match(summarise(locs, data, "2026-12-15", en, now), /Mostly dry/);
});
test("search and nearest place", () => {
  assert.equal(searchPlaces(LOCATIONS, "kan")[0].id, "kandy");
  assert.equal(searchPlaces(LOCATIONS, "adam")[0].id, "sri-pada");
  assert.equal(searchPlaces(LOCATIONS, "මහනුවර")[0].id, "kandy");
  assert.equal(searchPlaces(LOCATIONS, "யாழ்")[0].id, "jaffna");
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
  const res = await worker.fetch(new Request("https://x.test/api/forecast"), { WEATHER_KV: { get: async () => null }, ENABLE_OPENMETEO: "false" }, { waitUntil() {} });
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  delete globalThis.caches;
});
test("live data: fresh is served as is, missing is fetched while the visitor waits, failures fall back", async () => {
  const now = Date.now();
  const blob = (age) => JSON.stringify({ source: "open-meteo", updated: new Date(now - age).toISOString(), locations: {} });
  const kv = (value) => ({ WEATHER_KV: { get: async () => value, put: async (k, v) => { value = v; } } });
  const ctx = { waitUntil() {} };
  const one = { elevation: 1, current: {}, hourly: { time: [] }, daily: { time: [] } };
  let calls = 0;
  const ok = async () => { calls++; return Response.json(LOCATIONS.map(() => one)); };
  const fail = async () => { calls++; throw new Error("down"); };

  const fresh = blob(5 * 60e3);
  assert.equal(await liveOpenMeteo(kv(fresh), ctx, ok, now), fresh);
  assert.equal(calls, 0);
  const both = await Promise.all([liveOpenMeteo(kv(null), ctx, ok, now), liveOpenMeteo(kv(null), ctx, ok, now)]);
  assert.ok(both.every((x) => updatedAt(x) > 0));
  assert.equal(calls, 1, "visitors at the same moment share one fetch");
  const old = blob(5 * 3600e3);
  const later = now + 120e3;
  assert.equal(await liveOpenMeteo(kv(old), ctx, fail, later), old);
  assert.equal(await liveOpenMeteo(kv(old), ctx, fail, later + 1000), old);
  assert.equal(calls, 2, "no second try within a minute");
});
test("current conditions are used only while recent", () => {
  const d = structuredClone(data);
  d.openmeteo.locations.colombo.current = { time: "2026-12-14T10:30", temp: 33.3, feels: 40, humidity: 60, wind: 9, code: 0 };
  assert.equal(forecastFor(d, "colombo", Date.parse("2026-12-14T10:40:00+05:30")).hours[0].temp, 33.3);
  assert.equal(forecastFor(d, "colombo", Date.parse("2026-12-14T13:40:00+05:30")).hours[0].temp, 13);
});
test("all three languages are complete", () => {
  const { TEXT, PLACES, PROVINCES } = _all;
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(TEXT[lang]).sort(), Object.keys(TEXT.en).sort(), lang);
    assert.deepEqual(Object.keys(TEXT[lang].sky).sort(), [...SKY_KEYS].sort(), lang);
    assert.equal(TEXT[lang].days.length, 7);
    for (const [k, v] of Object.entries(TEXT.en)) if (typeof v === "string") {
      assert.deepEqual((TEXT[lang][k].match(/\{\d\}/g) || []).sort(), (v.match(/\{\d\}/g) || []).sort(), `${lang}.${k}`);
    }
  }
  const si = /[\u0D80-\u0DFF]/, ta = /[\u0B80-\u0BFF]/;
  for (const l of LOCATIONS) {
    assert.ok(si.test(PLACES[l.id][0]) && ta.test(PLACES[l.id][1]), l.id);
    assert.ok(si.test(PROVINCES[l.province][0]) && ta.test(PROVINCES[l.province][1]), l.province);
  }
});
test("language choice: saved, then browser, then English", () => {
  assert.equal(pickLang("ta", ["si-LK"]), "ta");
  assert.equal(pickLang(null, ["fr", "si-LK"]), "si");
  assert.equal(pickLang("xx", ["fr"]), "en");
});
test("news bar writes headlines in every language, and none without data", () => {
  const now = Date.parse("2026-12-14T08:00:00+05:30");
  for (const lang of LANGS) {
    const h = headlines(LOCATIONS, data, Object.keys(MAIN_CITIES), translator(lang), now);
    assert.ok(h.length >= 3);
    assert.ok(h.every((x) => !/undefined|NaN|\{/.test(x)), h.join("|"));
  }
  assert.deepEqual(headlines(LOCATIONS, {}, [], en, now), []);
});
