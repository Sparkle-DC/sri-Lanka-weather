// Offline tests: the real APIs are replaced with fake responses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOCATIONS } from "../src/locations.js";
import { buildOpenMeteoUrl, HOURS, DAYS } from "../src/openmeteo.js";
import { dueLocations, MAX_PER_RUN, userAgent } from "../src/metno.js";
import worker from "../src/index.js";
import { refreshOpenMeteo, refreshMetNo, KEY_OPENMETEO, KEY_METNO, CRON_OPENMETEO, CRON_METNO } from "../src/jobs.js";

function memoryKv() {
  const m = new Map();
  let writes = 0;
  return {
    get: async (k, type) => (m.has(k) ? (type === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null),
    put: async (k, v) => { writes++; m.set(k, v); },
    get writes() { return writes; },
    map: m,
  };
}

function fakeOpenMeteoLocation() {
  const hourlyTime = Array.from({ length: HOURS }, (_, i) => `2026-12-14T${String(i % 24).padStart(2, "0")}:00`);
  const dailyTime = Array.from({ length: DAYS }, (_, i) => `2026-12-${String(14 + i).padStart(2, "0")}`);
  const h = (v) => hourlyTime.map(() => v);
  const d = (v) => dailyTime.map(() => v);
  return {
    elevation: 5,
    current: { time: "2026-12-14T04:00", temperature_2m: 29, apparent_temperature: 33, relative_humidity_2m: 78, precipitation: 0, weather_code: 2, wind_speed_10m: 12 },
    hourly: { time: hourlyTime, temperature_2m: h(28), precipitation_probability: h(40), precipitation: h(0.2), weather_code: h(80), wind_speed_10m: h(10), uv_index: h(5) },
    daily: { time: dailyTime, weather_code: d(80), temperature_2m_max: d(31), temperature_2m_min: d(24), precipitation_sum: d(6), precipitation_probability_max: d(70), uv_index_max: d(9), wind_speed_10m_max: d(20) },
  };
}

function fakeMetNo() {
  return {
    properties: {
      timeseries: Array.from({ length: 90 }, (_, i) => ({
        time: new Date(Date.UTC(2026, 11, 14, i)).toISOString(),
        data: { instant: { details: { air_temperature: 27, wind_speed: 3, relative_humidity: 80 } }, next_1_hours: { summary: { symbol_code: "rainshowers_day" }, details: { precipitation_amount: 0.4 } } },
      })),
    },
  };
}

test("location list: 25 district capitals, unique ids, inside Sri Lanka", () => {
  assert.equal(LOCATIONS.filter((l) => l.type === "district").length, 25);
  assert.equal(new Set(LOCATIONS.map((l) => l.id)).size, LOCATIONS.length);
  for (const l of LOCATIONS) {
    assert.ok(l.lat > 5.8 && l.lat < 9.9 && l.lon > 79.5 && l.lon < 82, l.id);
  }
  // MET Norway: one subrequest per location must stay well under 50
  assert.ok(LOCATIONS.length < 45);
});

test("Open-Meteo: one batched URL for every location", () => {
  const url = new URL(buildOpenMeteoUrl(LOCATIONS));
  assert.equal(url.searchParams.get("latitude").split(",").length, LOCATIONS.length);
  assert.equal(url.searchParams.get("timezone"), "Asia/Colombo");
});

test("refreshOpenMeteo stores one compact blob with 1 fetch and 1 KV write", async () => {
  const kv = memoryKv();
  let calls = 0;
  const fakeFetch = async () => { calls++; return Response.json(LOCATIONS.map(fakeOpenMeteoLocation)); };
  await refreshOpenMeteo({ WEATHER_KV: kv }, fakeFetch);
  assert.equal(calls, 1);
  assert.equal(kv.writes, 1);
  const blob = JSON.parse(kv.map.get(KEY_OPENMETEO));
  assert.equal(Object.keys(blob.locations).length, LOCATIONS.length);
  assert.equal(blob.hourlyTime.length, HOURS);
  assert.equal(blob.locations.colombo.current.temp, 29);
  assert.equal(blob.locations.kandy.daily.tmax.length, DAYS);
});

test("Open-Meteo can be switched off for commercial use", async () => {
  const kv = memoryKv();
  await refreshOpenMeteo({ WEATHER_KV: kv, ENABLE_OPENMETEO: "false" }, async () => { throw new Error("should not fetch"); });
  assert.equal(kv.writes, 0);
});

test("MET Norway is skipped while the contact email is a placeholder", async () => {
  const kv = memoryKv();
  const r = await refreshMetNo({ WEATHER_KV: kv, CONTACT_EMAIL: "you@example.com" }, async () => { throw new Error("should not fetch"); });
  assert.match(r, /skipped/);
});

test("MET Norway: batches stalest locations, sends User-Agent, respects 3 h minimum", async () => {
  const kv = memoryKv();
  const env = { WEATHER_KV: kv, CONTACT_EMAIL: "me@mysite.lk", APP_NAME: "SriLankaWeather/0.1" };
  const seen = [];
  const fakeFetch = async (url, init) => {
    seen.push({ url, ua: init.headers["User-Agent"] });
    return Response.json(fakeMetNo(), { headers: { Expires: new Date(Date.now() + 3600e3).toUTCString(), "Last-Modified": new Date().toUTCString() } });
  };
  const t0 = Date.UTC(2026, 11, 14, 0, 35);
  await refreshMetNo(env, fakeFetch, t0);
  assert.equal(seen.length, MAX_PER_RUN);
  assert.equal(seen[0].ua, "SriLankaWeather/0.1 me@mysite.lk");
  assert.match(seen[0].url, /lat=6\.9271&lon=79\.8612/);
  const blob = JSON.parse(kv.map.get(KEY_METNO));
  assert.equal(blob.locations.colombo.temp.length, 48);
  assert.equal(blob.locations.colombo.wind[0], 10.8); // 3 m/s -> km/h

  // Next runs pick up the rest; refreshed ones are not refetched within 3 h
  seen.length = 0;
  await refreshMetNo(env, fakeFetch, t0 + 3600e3);
  await refreshMetNo(env, fakeFetch, t0 + 2 * 3600e3);
  assert.equal(Object.keys(JSON.parse(kv.map.get(KEY_METNO)).locations).length, LOCATIONS.length);
  assert.ok(!seen.some((s) => s.url.includes("lat=6.9271&")), "Colombo refetched too early");
  assert.equal(dueLocations(LOCATIONS, JSON.parse(kv.map.get(KEY_METNO)), t0 + 2 * 3600e3).length, 0);
  assert.equal(userAgent(env), "SriLankaWeather/0.1 me@mysite.lk");
});

test("cron routing calls the right fetcher", async () => {
  const kv = memoryKv();
  const real = globalThis.fetch;
  const hit = [];
  globalThis.fetch = async (url) => {
    hit.push(String(url));
    return String(url).includes("open-meteo") ? Response.json(LOCATIONS.map(fakeOpenMeteoLocation)) : Response.json(fakeMetNo());
  };
  try {
    await worker.scheduled({ cron: CRON_OPENMETEO }, { WEATHER_KV: kv, CONTACT_EMAIL: "me@mysite.lk" }, {});
    assert.ok(hit.every((u) => u.includes("open-meteo")) && hit.length === 1);
    hit.length = 0;
    await worker.scheduled({ cron: CRON_METNO }, { WEATHER_KV: kv, CONTACT_EMAIL: "me@mysite.lk" }, {});
    assert.ok(hit.every((u) => u.includes("api.met.no")) && hit.length === MAX_PER_RUN);
  } finally {
    globalThis.fetch = real;
  }
});
