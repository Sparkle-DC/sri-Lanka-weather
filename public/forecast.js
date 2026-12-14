// Pure data helpers (no DOM), so they can be tested in Node.
import { describeWmo, describeMetSymbol } from "./weather-codes.js";
import { spellings } from "./i18n.js";

const HOUR = 3600e3;
const SL_OFFSET = 5.5 * HOUR; // Sri Lanka is UTC+5:30 all year

// Sri Lanka wall-clock string "YYYY-MM-DDTHH:MM" for a timestamp.
export const slTime = (ms) => new Date(ms + SL_OFFSET).toISOString().slice(0, 16);
const isNight = (time) => { const h = Number(time.slice(11, 13)); return h < 6 || h >= 18; };

// One shape for both sources: { hours: [...], days: [...] }.
// Past hours and days are dropped, so stored data never shows as "now" once it is old.
export function forecastFor(data, id, now = Date.now()) {
  const thisHour = slTime(now).slice(0, 13);
  const today = thisHour.slice(0, 10);
  let hours = [], days = [];

  const om = data?.openmeteo;
  const o = om?.locations?.[id];
  if (o) {
    hours = om.hourlyTime.map((time, i) => ({
      time, temp: o.hourly.temp[i], feels: o.hourly.feels?.[i], humidity: o.hourly.humidity?.[i],
      wind: o.hourly.wind[i], pop: o.hourly.pop[i], precip: o.hourly.precip[i],
      ...describeWmo(o.hourly.code[i]), night: isNight(time),
    }));
    days = om.dailyTime.map((date, i) => ({
      date, max: o.daily.tmax[i], min: o.daily.tmin[i], pop: o.daily.pop[i],
      precip: o.daily.precip[i], uv: o.daily.uv[i], ...describeWmo(o.daily.code[i]),
    }));
  }
  const live = () => {
    hours = hours.filter((h) => h.time.slice(0, 13) >= thisHour);
    days = days.filter((d) => d.date >= today);
  };
  live();

  const m = data?.metno?.locations?.[id];
  if (!hours.length && m) {
    // MET steps are UTC. Hour-long steps only; later ones are 6 h apart.
    // Round down to the Sri Lankan hour the step falls in.
    hours = m.time.map((t, i) => {
      const time = slTime(Date.parse(t)).slice(0, 13) + ":00";
      return { time, temp: m.temp[i], humidity: m.humidity[i], wind: m.wind[i], precip: m.precip[i],
        ...describeMetSymbol(m.symbol[i]), night: isNight(time) };
    });
    live();
    const byDay = Map.groupBy ? Map.groupBy(hours, (h) => h.time.slice(0, 10)) : group(hours);
    days = [...byDay].filter(([, hs]) => hs.length >= 6).map(([date, hs]) => {
      const temps = hs.map((h) => h.temp);
      const noon = hs.reduce((a, b) => (Math.abs(b.time.slice(11, 13) - 13) < Math.abs(a.time.slice(11, 13) - 13) ? b : a));
      return { date, max: Math.max(...temps), min: Math.min(...temps), precip: hs.reduce((s, h) => s + (h.precip || 0), 0), kind: noon.kind, sky: noon.sky };
    });
  }
  // Current-conditions values (15-minute model data) beat the hourly forecast while they are recent.
  const c = o?.current;
  if (c && hours[0]?.time.startsWith(thisHour) && Math.abs(now - Date.parse(`${c.time}:00+05:30`)) < HOUR) {
    hours[0] = { ...hours[0], temp: c.temp, feels: c.feels, humidity: c.humidity, wind: c.wind, ...describeWmo(c.code), night: isNight(slTime(now)) };
  }
  return hours.length || days.length ? { hours, days } : null;
}

function group(hours) {
  const map = new Map();
  for (const h of hours) { const k = h.time.slice(0, 10); map.set(k, [...(map.get(k) || []), h]); }
  return map;
}

// One plain sentence for the whole island on a given date.
export function summarise(locations, data, date, t, now = Date.now()) {
  const wet = new Map();
  const highs = [];
  for (const loc of locations) {
    const d = forecastFor(data, loc.id, now)?.days.find((x) => x.date === date);
    if (!d) continue;
    highs.push(d.max);
    const w = wet.get(loc.province) || { n: 0, wet: 0 };
    w.n++;
    if (d.precip >= 2 && (d.pop ?? 100) >= 50) w.wet++;
    wet.set(loc.province, w);
  }
  if (!highs.length) return "";
  const names = [...wet].filter(([, w]) => w.wet * 2 >= w.n).map(([name]) => name).sort();
  const rain = !names.length ? t("dry") : names.length === wet.size ? t("wetAll") : names.length > 4 ? t("wetMost")
    : t(names.length === 1 ? "wetOne" : "wetSome", t.list(names.map(t.province)));
  return `${rain} ${t("range", Math.round(Math.min(...highs)), Math.round(Math.max(...highs)))}`;
}

// Headlines for the news bar, written from the forecast data itself.
export function headlines(locations, data, mainIds, t, now = Date.now()) {
  const all = locations.map((loc) => ({ loc, f: forecastFor(data, loc.id, now) })).filter(({ f }) => f?.hours.length);
  if (!all.length) return [];
  const main = all.filter(({ loc }) => mainIds.includes(loc.id));
  const today = slTime(now).slice(0, 10);
  const out = [];
  const colombo = main.find(({ loc }) => loc.id === "colombo");
  if (colombo) { const h = colombo.f.hours[0]; out.push(t("nNow", t.place(colombo.loc), Math.round(h.temp), t.sky(h.sky))); }

  const storms = main.filter(({ f }) => f.days.some((d) => d.date === today && d.kind === "storm"));
  if (storms.length) out.push(t("nStorm", t.list(storms.slice(0, 4).map(({ loc }) => t.place(loc)))));

  if (main.some(({ f }) => f.hours[0].pop != null)) {
    const soon = main.map(({ loc, f }) => ({ loc, pop: Math.max(...f.hours.slice(0, 6).map((h) => h.pop ?? 0)) }))
      .filter(({ pop }) => pop >= 50).sort((a, b) => b.pop - a.pop).slice(0, 4);
    out.push(soon.length ? t("nRain", soon.map(({ loc, pop }) => `${t.place(loc)} ${Math.round(pop)}%`).join(", ")) : t("nNoRain"));
  }
  const byTemp = [...all].sort((a, b) => b.f.hours[0].temp - a.f.hours[0].temp);
  const hot = byTemp[0], cool = byTemp.at(-1);
  if (hot !== cool) out.push(t("nWarm", t.place(hot.loc), Math.round(hot.f.hours[0].temp), t.place(cool.loc), Math.round(cool.f.hours[0].temp)));

  const tomorrow = summarise(locations, data, slTime(now + 24 * HOUR).slice(0, 10), t, now);
  if (tomorrow) out.push(t("nTomorrow", tomorrow));
  return out;
}

// Matches English, Sinhala and Tamil names, whichever language is showing.
export function searchPlaces(locations, query) {
  const q = query.trim().toLowerCase().normalize("NFC");
  if (!q) return [];
  const score = (l) => Math.min(...spellings(l).map((s) => {
    const n = s.toLowerCase().normalize("NFC");
    return n.startsWith(q) ? 0 : n.includes(` ${q}`) || n.includes(`(${q}`) ? 1 : n.includes(q) ? 2 : 9;
  }), l.province.toLowerCase().startsWith(q) ? 3 : 9);
  return locations.map((l) => [score(l), l]).filter(([s]) => s < 9)
    .sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).slice(0, 6).map(([, l]) => l);
}

// Nearest listed place, with distance in km.
export function nearest(locations, lat, lon) {
  const rad = Math.PI / 180;
  return locations.map((loc) => {
    const x = (loc.lon - lon) * rad * Math.cos(((loc.lat + lat) / 2) * rad);
    const y = (loc.lat - lat) * rad;
    return { loc, km: 6371 * Math.hypot(x, y) };
  }).sort((a, b) => a.km - b.km)[0];
}
