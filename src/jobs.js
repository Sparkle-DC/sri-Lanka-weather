// Cron jobs: fetch forecasts and store ONE JSON blob per source in KV.
// Kept out of index.js because the Workers runtime treats named exports of the
// entry module as entrypoints.

import { LOCATIONS } from "./locations.js";
import { fetchOpenMeteo } from "./openmeteo.js";
import { fetchMetNo, hasValidContact } from "./metno.js";

export const KEY_OPENMETEO = "forecast:openmeteo";
export const KEY_METNO = "forecast:metno";
export const KEY_BANNER = "banner";

// Must match "triggers.crons" in wrangler.jsonc
export const CRON_OPENMETEO = "*/15 * * * *";
export const CRON_METNO = "35 * * * *";

export const openMeteoEnabled = (env) => String(env.ENABLE_OPENMETEO ?? "true") !== "false";

export async function refreshOpenMeteo(env, fetchImpl = fetch) {
  if (!openMeteoEnabled(env)) return "open-meteo disabled";
  const blob = await fetchOpenMeteo(LOCATIONS, fetchImpl);
  await env.WEATHER_KV.put(KEY_OPENMETEO, JSON.stringify(blob));
  return `open-meteo: ${Object.keys(blob.locations).length} locations`;
}

// The cron keeps data fresh. If it was missed, a visitor's request triggers a fetch instead.
const STALE_MS = 25 * 60e3;   // one missed cron run: refresh in the background
const TOO_OLD_MS = 60 * 60e3; // older than this: the visitor waits for new data
const RETRY_MS = 60e3;        // at most one try per minute per Worker instance
const WAIT_MS = 8e3;
let lastTry = -Infinity;
let running = null;

export const updatedAt = (text) => Date.parse(text?.slice(0, 200).match(/"updated":"([^"]+)"/)?.[1] ?? "") || 0;

export async function liveOpenMeteo(env, ctx, fetchImpl = fetch, now = Date.now()) {
  if (!openMeteoEnabled(env)) return null;
  const stored = await env.WEATHER_KV.get(KEY_OPENMETEO);
  const age = now - updatedAt(stored);
  if (age < STALE_MS) return stored;
  if (!running && now - lastTry >= RETRY_MS) {
    lastTry = now;
    running = (async () => {
      const text = JSON.stringify(await fetchOpenMeteo(LOCATIONS, fetchImpl));
      await env.WEATHER_KV.put(KEY_OPENMETEO, text);
      return text;
    })().catch((err) => { console.error(String(err)); return null; }).finally(() => { running = null; });
    ctx.waitUntil(running);
  }
  if (!running || age < TOO_OLD_MS) return stored;
  const timeout = new Promise((done) => setTimeout(done, WAIT_MS, null));
  return (await Promise.race([running, timeout])) || stored;
}

export async function refreshMetNo(env, fetchImpl = fetch, now = Date.now()) {
  if (!hasValidContact(env)) {
    console.warn("MET Norway skipped: set CONTACT_EMAIL to a real address (their terms require it)");
    return "met-norway skipped (no contact)";
  }
  const prev = await env.WEATHER_KV.get(KEY_METNO, "json");
  const blob = await fetchMetNo(LOCATIONS, prev, env, fetchImpl, now);
  if (!blob) return "met-norway: nothing due";
  await env.WEATHER_KV.put(KEY_METNO, JSON.stringify(blob));
  return `met-norway: ${Object.keys(blob.locations).length} locations stored`;
}

