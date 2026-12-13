# Sri Lanka Weather

A weather forecast site for Sri Lanka: all 25 district capitals plus popular travel spots, on a map with hourly and 10-day forecasts.
It runs entirely on the **Cloudflare Workers free plan**.

- **Data:** [Open-Meteo](https://open-meteo.com/) (primary) and [MET Norway Locationforecast 2.0](https://api.met.no/) (second opinion / commercial-safe fallback). Both CC BY 4.0, credited in the site footer.
- **Backend:** one Worker. Two cron triggers fetch forecasts and save **one JSON blob per source** in Workers KV.
- **Frontend:** plain HTML/JS + [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles, served as Worker static assets. No build step.

## How it works

| Piece | File | What it does |
|---|---|---|
| Locations | `src/locations.js` | 25 district capitals + 11 tourist spots (lat/lon) |
| Open-Meteo fetcher | `src/openmeteo.js` | **One request for all locations**, 48 h hourly + 10 days daily, every 3 h |
| MET Norway fetcher | `src/metno.js` | One request per location (their API), so each hourly run refreshes only the ~12 stalest. Sends the required User-Agent, honours `Expires`/`If-Modified-Since`, never refetches a location within 3 h |
| Cron + KV | `src/jobs.js` | Writes `forecast:openmeteo` and `forecast:metno` |
| API + assets | `src/index.js` | `GET /api/forecast`, `GET /api/locations`, `POST /api/admin/refresh`; everything else is served from `public/` |
| Frontend | `public/` | Map, location list, city view with charts and a 10-day table |

### Free-plan budget

| Limit (free) | Usage |
|---|---|
| KV writes: 1,000/day | ~32/day (8 Open-Meteo + 24 MET Norway) |
| KV reads: 100,000/day | 3 per uncached `/api/forecast`; responses are edge-cached for 10 min on a custom domain |
| Subrequests: 50/invocation | 1 (Open-Meteo) or ≤12 (MET Norway) |
| CPU: 10 ms/invocation | Responses are trimmed to 48 steps; `/api/forecast` stitches stored strings without parsing them |
| Open-Meteo: <10,000 calls/day, non-commercial | ~300/day (36 locations × 8 runs) |

## Run it locally

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars     # then put your real contact email in it
npm run dev                         # http://localhost:8787
```

The local KV store starts empty. To fill it, trigger the crons in another terminal:

```bash
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=5+*/3+*+*+*"    # Open-Meteo
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=35+*+*+*+*"     # MET Norway (12 locations per call)
```

Run the offline tests with `npm test`.

## Deploy automatically from GitHub

`.github/workflows/deploy.yml` deploys on every push to `main` (and from the Actions tab via "Run workflow").
One-time setup:

1. In Cloudflare, create an API token: [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) → Create Token → **Edit Cloudflare Workers** template → Create.
2. In GitHub, add it as a repository secret named `CLOUDFLARE_API_TOKEN`: repo Settings → Secrets and variables → Actions → New repository secret.
3. Run the workflow (Actions → Deploy to Cloudflare → Run workflow) or merge to `main`.

## Deploy to Cloudflare by hand (first time)

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Log in from this folder:
   ```bash
   npx wrangler login
   ```
3. Create the KV namespace and copy the `id` it prints into `wrangler.jsonc` (replace `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`):
   ```bash
   npx wrangler kv namespace create WEATHER_KV
   ```
4. Set your contact email for MET Norway. Either edit `CONTACT_EMAIL` in `wrangler.jsonc`, or keep the placeholder there and set it in the dashboard (Workers → sri-lanka-weather → Settings → Variables). Until it is a real address, MET Norway fetching is skipped and the site uses Open-Meteo only.
5. Optional: set an admin token so you can fill the forecasts right away instead of waiting for the cron:
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   ```
6. Deploy:
   ```bash
   npm run deploy
   ```
   Wrangler prints your URL, e.g. `https://sri-lanka-weather.<your-subdomain>.workers.dev`.
7. Fill the forecasts now (or wait up to 3 hours for the first cron run):
   ```bash
   curl -X POST -H "Authorization: Bearer <your ADMIN_TOKEN>" https://sri-lanka-weather.<your-subdomain>.workers.dev/api/admin/refresh
   ```

Later deploys are just `npm run deploy`. Cron logs are under Workers → sri-lanka-weather → Logs.

> The 10-minute edge cache on `/api/forecast` only works on a custom domain, not on `*.workers.dev`. On `workers.dev` every page view costs 3 KV reads, which is still fine up to ~30,000 views/day.

## Warning banner

There is no official API for Department of Meteorology warnings, and we should not scrape their site without permission. For now the banner is set by hand:

```bash
npx wrangler kv key put --binding WEATHER_KV --remote banner "Heavy rain warning for Western and Sabaragamuwa provinces (Dept. of Meteorology)"
npx wrangler kv key delete --binding WEATHER_KV --remote banner      # remove it
```

## If the site starts earning money

Open-Meteo's free API is for non-commercial use only. Set `ENABLE_OPENMETEO` to `"false"` in `wrangler.jsonc`. The frontend then falls back to MET Norway data (which allows commercial use), or switch to a paid Open-Meteo plan.

## Not done yet

- Sinhala and Tamil (language buttons are placeholders; add `si`/`ta` names in `src/locations.js`)
- Monsoon rainfall view, sea conditions for fishermen (Open-Meteo Marine API), UV detail
- Official Met Dept warnings (needs their permission)
- Full city pages with their own URLs for SEO (currently `/#/colombo`)

## Credits

- Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Weather data from [MET Norway](https://api.met.no/) (CC BY 4.0)
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), map library [Leaflet](https://leafletjs.com/) (BSD-2, vendored in `public/vendor/leaflet`)
