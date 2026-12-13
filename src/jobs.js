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
export const CRON_OPENMETEO = "5 */3 * * *";
export const CRON_METNO = "35 * * * *";

export const openMeteoEnabled = (env) => String(env.ENABLE_OPENMETEO ?? "true") !== "false";

export async function refreshOpenMeteo(env, fetchImpl = fetch) {
  if (!openMeteoEnabled(env)) return "open-meteo disabled";
  const blob = await fetchOpenMeteo(LOCATIONS, fetchImpl);
  await env.WEATHER_KV.put(KEY_OPENMETEO, JSON.stringify(blob));
  return `open-meteo: ${Object.keys(blob.locations).length} locations`;
}

// Safety net, run hourly: refetch if the 3-hourly run failed or never happened.
export async function refreshOpenMeteoIfStale(env, fetchImpl = fetch, now = Date.now()) {
  if (!openMeteoEnabled(env)) return "open-meteo disabled";
  const prev = await env.WEATHER_KV.get(KEY_OPENMETEO, "json");
  if (prev && now - Date.parse(prev.updated) < 3.25 * 3600e3) return "open-meteo: fresh";
  return refreshOpenMeteo(env, fetchImpl);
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

