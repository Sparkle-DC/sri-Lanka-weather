// Sri Lanka Weather — Cloudflare Worker entry.
//  - scheduled(): cron triggers fetch forecasts and store ONE JSON blob per source in KV
//  - fetch(): serves /api/* ; everything else is a static asset from ./public
//
// KV keys (all writes come from cron, so ~32 writes/day vs the 1,000/day free limit):
//   forecast:openmeteo  — every location, refreshed every 3 h (1 subrequest)
//   forecast:metno      — every location, stalest few refreshed hourly
//   banner              — optional warning text, set by hand (see README)

import {
  refreshOpenMeteo, refreshOpenMeteoIfStale, refreshMetNo, openMeteoEnabled,
  KEY_OPENMETEO, KEY_METNO, KEY_BANNER, CRON_OPENMETEO, CRON_METNO,
} from "./jobs.js";
import { LOCATIONS } from "./locations.js";

const API_CACHE_SECONDS = 600;

function json(body, init = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json; charset=utf-8", ...(init.headers || {}) },
  });
}

async function handleForecast(request, env, ctx) {
  // Edge cache (works on custom domains; a no-op on *.workers.dev) keeps KV reads low.
  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;

  const [om, met, banner] = await Promise.all([
    openMeteoEnabled(env) ? env.WEATHER_KV.get(KEY_OPENMETEO) : null,
    env.WEATHER_KV.get(KEY_METNO),
    env.WEATHER_KV.get(KEY_BANNER),
  ]);
  // Stitch the stored strings together without parsing them: saves CPU time.
  const body = `{"openmeteo":${om || "null"},"metno":${met || "null"},"banner":${JSON.stringify(banner || null)}}`;
  // Never cache an empty answer, or visitors keep seeing "no forecast" after data arrives.
  if (!om && !met) return json(body, { headers: { "Cache-Control": "no-store" } });
  const res = json(body, { headers: { "Cache-Control": `public, max-age=${API_CACHE_SECONDS}` } });
  ctx.waitUntil(cache.put(request, res.clone()));
  return res;
}

async function handleRefresh(request, env) {
  // Manual refresh for the first deploy / debugging. Disabled unless ADMIN_TOKEN secret is set.
  if (!env.ADMIN_TOKEN || request.headers.get("Authorization") !== `Bearer ${env.ADMIN_TOKEN}`) {
    return json({ error: "unauthorized" }, { status: 401 });
  }
  const results = await Promise.allSettled([refreshOpenMeteo(env), refreshMetNo(env)]);
  return json(results.map((r) => (r.status === "fulfilled" ? r.value : `error: ${r.reason}`)));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/locations") {
      return json(LOCATIONS, { headers: { "Cache-Control": "public, max-age=86400" } });
    }
    if (url.pathname === "/api/forecast" && request.method === "GET") {
      return handleForecast(request, env, ctx);
    }
    if (url.pathname === "/api/admin/refresh" && request.method === "POST") {
      return handleRefresh(request, env);
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "not found" }, { status: 404 });
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const jobs = [];
    if (event.cron === CRON_OPENMETEO) jobs.push(refreshOpenMeteo(env));
    if (event.cron === CRON_METNO) jobs.push(refreshMetNo(env), refreshOpenMeteoIfStale(env));
    if (jobs.length === 0) console.warn(`Unknown cron "${event.cron}"`);
    const results = await Promise.allSettled(jobs);
    for (const r of results) {
      if (r.status === "rejected") console.error(String(r.reason));
      else console.log(r.value);
    }
  },
};
