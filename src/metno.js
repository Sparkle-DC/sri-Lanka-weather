// MET Norway Locationforecast 2.0 fetcher (commercial use allowed, CC BY 4.0).
// Terms we follow (https://api.met.no/doc/TermsOfService):
//  - identifying User-Agent with app name + contact (CONTACT_EMAIL env var)
//  - at most 4 decimals in coordinates
//  - honour Expires / If-Modified-Since, and refresh a location no more often
//    than every MIN_REFRESH_HOURS (they ask >= 3 h for non-Nordic locations)
// The API is one location per request, so each run only refreshes the stalest
// few locations (MAX_PER_RUN). That keeps us far under the 50-subrequest and
// 10 ms CPU limits of the Workers free plan.

const BASE = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
export const MIN_REFRESH_HOURS = 3;
export const MAX_PER_RUN = 12;
const KEEP_STEPS = 48; // hourly steps kept per location

export function userAgent(env) {
  return `${env.APP_NAME || "SriLankaWeather/0.1"} ${env.CONTACT_EMAIL}`;
}

export function hasValidContact(env) {
  const c = env.CONTACT_EMAIL || "";
  return /.+@.+\..+/.test(c) && !c.endsWith("@example.com");
}

// Pick the locations due for refresh, oldest first.
export function dueLocations(locations, prev, now = Date.now(), max = MAX_PER_RUN) {
  const minAge = MIN_REFRESH_HOURS * 3600 * 1000;
  return locations
    .map((loc) => ({ loc, entry: prev?.locations?.[loc.id] }))
    .filter(({ entry }) => {
      if (!entry) return true;
      const fetched = Date.parse(entry.fetched || 0);
      const expires = Date.parse(entry.expires || 0);
      return now - fetched >= minAge && now >= expires;
    })
    .sort((a, b) => Date.parse(a.entry?.fetched || 0) - Date.parse(b.entry?.fetched || 0))
    .slice(0, max)
    .map(({ loc }) => loc);
}

function trim(json) {
  const series = json.properties.timeseries.slice(0, KEEP_STEPS);
  return {
    time: series.map((s) => s.time),
    temp: series.map((s) => s.data.instant.details.air_temperature),
    wind: series.map((s) => round1((s.data.instant.details.wind_speed ?? 0) * 3.6)), // m/s -> km/h
    humidity: series.map((s) => s.data.instant.details.relative_humidity),
    symbol: series.map((s) => (s.data.next_1_hours || s.data.next_6_hours)?.summary?.symbol_code ?? null),
    precip: series.map((s) => s.data.next_1_hours?.details?.precipitation_amount ?? null),
  };
}

const round1 = (n) => Math.round(n * 10) / 10;

// Refresh the due locations and return the merged blob (or null if nothing changed).
export async function fetchMetNo(locations, prev, env, fetchImpl = fetch, now = Date.now()) {
  const due = dueLocations(locations, prev, now);
  if (due.length === 0) return null;

  const blob = { source: "met-norway", updated: new Date(now).toISOString(), locations: { ...(prev?.locations || {}) } };
  const headers = { "User-Agent": userAgent(env), Accept: "application/json" };

  const results = await Promise.allSettled(
    due.map(async (loc) => {
      const old = blob.locations[loc.id];
      const h = { ...headers };
      if (old?.lastModified) h["If-Modified-Since"] = old.lastModified;
      const res = await fetchImpl(`${BASE}?lat=${loc.lat.toFixed(4)}&lon=${loc.lon.toFixed(4)}`, { headers: h });
      const meta = {
        fetched: new Date(now).toISOString(),
        expires: res.headers.get("Expires") ? new Date(res.headers.get("Expires")).toISOString() : null,
        lastModified: res.headers.get("Last-Modified") || old?.lastModified || null,
      };
      if (res.status === 304 && old) {
        blob.locations[loc.id] = { ...old, ...meta };
        return;
      }
      if (!res.ok) throw new Error(`MET Norway ${loc.id} HTTP ${res.status}`);
      blob.locations[loc.id] = { ...meta, ...trim(await res.json()) };
    }),
  );
  for (const r of results) if (r.status === "rejected") console.warn(String(r.reason));
  return blob;
}
