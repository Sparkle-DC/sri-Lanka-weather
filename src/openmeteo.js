// Open-Meteo forecast fetcher.
// One request covers every location (comma-separated coordinates), so a run
// costs 1 subrequest. Free tier is NON-COMMERCIAL only: switch it off with
// ENABLE_OPENMETEO="false" if the site starts earning money.
// Licence: CC BY 4.0 — attribution shown in the site footer.

const BASE = "https://api.open-meteo.com/v1/forecast";

const HOURLY = ["temperature_2m", "apparent_temperature", "relative_humidity_2m", "precipitation_probability", "precipitation", "weather_code", "wind_speed_10m", "uv_index"];
const DAILY = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "precipitation_probability_max",
  "uv_index_max",
  "wind_speed_10m_max",
];
const CURRENT = ["temperature_2m", "apparent_temperature", "relative_humidity_2m", "precipitation", "weather_code", "wind_speed_10m"];

export const HOURS = 48;
export const DAYS = 10;

export function buildOpenMeteoUrl(locations) {
  const p = new URLSearchParams({
    latitude: locations.map((l) => l.lat).join(","),
    longitude: locations.map((l) => l.lon).join(","),
    current: CURRENT.join(","),
    hourly: HOURLY.join(","),
    daily: DAILY.join(","),
    forecast_hours: String(HOURS),
    forecast_days: String(DAYS),
    timezone: "Asia/Colombo",
    wind_speed_unit: "kmh",
  });
  return `${BASE}?${p}`;
}

// Fetch + reshape into one compact blob: times are stored once at the top
// (every location shares the same timezone and steps), values per location.
export async function fetchOpenMeteo(locations, fetchImpl = fetch) {
  const res = await fetchImpl(buildOpenMeteoUrl(locations));
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  let data = await res.json();
  if (!Array.isArray(data)) data = [data]; // single-location responses are an object
  if (data.length !== locations.length) throw new Error(`Open-Meteo returned ${data.length} results for ${locations.length} locations`);

  const first = data[0];
  const out = {
    source: "open-meteo",
    updated: new Date().toISOString(),
    hourlyTime: first.hourly.time,
    dailyTime: first.daily.time,
    locations: {},
  };
  locations.forEach((loc, i) => {
    const d = data[i];
    out.locations[loc.id] = {
      elevation: d.elevation,
      current: {
        time: d.current.time,
        temp: d.current.temperature_2m,
        feels: d.current.apparent_temperature,
        humidity: d.current.relative_humidity_2m,
        precip: d.current.precipitation,
        code: d.current.weather_code,
        wind: d.current.wind_speed_10m,
      },
      hourly: {
        temp: d.hourly.temperature_2m,
        feels: d.hourly.apparent_temperature,
        humidity: d.hourly.relative_humidity_2m,
        pop: d.hourly.precipitation_probability,
        precip: d.hourly.precipitation,
        code: d.hourly.weather_code,
        wind: d.hourly.wind_speed_10m,
        uv: d.hourly.uv_index,
      },
      daily: {
        code: d.daily.weather_code,
        tmax: d.daily.temperature_2m_max,
        tmin: d.daily.temperature_2m_min,
        precip: d.daily.precipitation_sum,
        pop: d.daily.precipitation_probability_max,
        uv: d.daily.uv_index_max,
        wind: d.daily.wind_speed_10m_max,
      },
    };
  });
  return out;
}
