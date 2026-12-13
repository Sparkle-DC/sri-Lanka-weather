// Sri Lanka Weather — frontend. No build step, no dependencies.
import { forecastFor, summarise, searchPlaces, nearest, slTime } from "./forecast.js";
import { icon } from "./icons.js";
import { MAIN_CITIES, outline, position } from "./map.js";

const state = { locations: [], data: null, day: null, loadedAt: 0 };
const el = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const deg = (n) => (n == null ? "–" : `${Math.round(n)}°`);
const pct = (n) => (n == null ? "" : `${Math.round(n)}%`);
const dateOf = (d) => new Date(`${d}T12:00:00+05:30`);
const dayName = (d, weekday = "short") => {
  const today = slTime(Date.now()).slice(0, 10);
  return d === today ? "Today" : dateOf(d).toLocaleDateString("en-GB", { weekday, timeZone: "Asia/Colombo" });
};
const dayNumber = (d) => Number(d.slice(8));

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}`);
  return r.json();
}
async function load() {
  const [locations, data] = await Promise.all([state.locations.length ? state.locations : getJson("/api/locations"), getJson("/api/forecast")]);
  Object.assign(state, { locations, data, loadedAt: Date.now() });
  el("banner").textContent = data.banner || "";
  el("banner").hidden = !data.banner;
}

function updatedLine() {
  const t = state.data?.openmeteo?.updated || state.data?.metno?.updated;
  return t ? `<p class="updated">Updated ${slTime(Date.parse(t)).slice(11)}, ${dayName(slTime(Date.parse(t)).slice(0, 10)).replace("Today", "today")} (Sri Lanka time)</p>` : "";
}
const empty = `<div class="empty"><h2>Forecasts are on their way</h2><p class="muted">New data arrives every few hours. Please check back shortly.</p></div>`;

// ---------- home: day tabs, one sentence, a few main cities ----------
function renderHome() {
  document.title = "Sri Lanka Weather";
  const forecasts = new Map(state.locations.map((l) => [l.id, forecastFor(state.data, l.id)]));
  const dates = (forecasts.get("colombo")?.days || []).slice(0, 7).map((d) => d.date);
  const browse = `<a class="browse" href="#/places">All places by province</a>`;
  if (!dates.length) { el("view").innerHTML = empty + browse; return; }
  if (!dates.includes(state.day)) state.day = dates[0];

  const tabs = dates.map((d) => `<button type="button" data-day="${d}" aria-pressed="${d === state.day}"><span>${dayName(d)}</span><b>${dayNumber(d)}</b></button>`).join("");
  const pins = state.locations.filter((l) => MAIN_CITIES[l.id]).map((l) => {
    const d = forecasts.get(l.id)?.days.find((x) => x.date === state.day);
    if (!d) return "";
    const { x, y } = position(l);
    return `<a class="pin ${MAIN_CITIES[l.id]}" href="#/${l.id}" style="left:${x}%;top:${y}%">
      <span class="label">${icon(d.kind, false, d.label)}<span><span class="name">${esc(l.name)}</span><span class="temps"><b>${deg(d.max)}</b> ${deg(d.min)}</span></span></span></a>`;
  }).join("");

  el("view").innerHTML = `<h1 class="sr-only">Weather in Sri Lanka</h1>
    <div class="tabs" role="group" aria-label="Day">${tabs}</div>
    <p class="summary">${esc(summarise(state.locations, state.data, state.day))}</p>
    <div class="map">${outline}${pins}</div>
    ${browse}${updatedLine()}`;
}

// ---------- all places, grouped by province ----------
function renderPlaces() {
  document.title = "All places · Sri Lanka Weather";
  const provinces = [...new Set(state.locations.map((l) => l.province))].sort();
  el("view").innerHTML = `<a class="back" href="#/">‹ Home</a><h1>All places</h1>${provinces.map((p) => `
    <details><summary>${esc(p)}</summary><ul>${state.locations.filter((l) => l.province === p).sort((a, b) => a.name.localeCompare(b.name)).map((l) => {
      const d = forecastFor(state.data, l.id)?.days[0];
      return `<li><a href="#/${l.id}"><span>${esc(l.name)}</span>${d ? `<span class="temps">${icon(d.kind, false, d.label)}<b>${deg(d.max)}</b> ${deg(d.min)}</span>` : ""}</a></li>`;
    }).join("")}</ul></details>`).join("")}`;
}

// ---------- one place: now, next 24 hours, next days ----------
function renderPlace(loc) {
  document.title = `${loc.name} weather · Sri Lanka Weather`;
  const f = forecastFor(state.data, loc.id);
  const head = `<a class="back" href="#/">‹ Home</a><h1>${esc(loc.name)}</h1><p class="muted">${esc(loc.province)} Province</p>`;
  if (!f) { el("view").innerHTML = head + empty; return; }

  const now = f.hours[0];
  const today = f.days[0];
  const facts = now ? [["Feels like", now.feels == null ? "" : deg(now.feels)], ["Humidity", pct(now.humidity)],
    ["Wind", now.wind == null ? "" : `${Math.round(now.wind)} km/h`], ["UV today", today?.uv == null ? "" : Math.round(today.uv)]].filter(([, v]) => v !== "") : [];
  const nowHtml = now ? `<section class="now">${icon(now.kind, now.night)}<div><div class="big">${deg(now.temp)}</div><div>${esc(now.label)}</div></div></section>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : "";

  const hours = f.hours.slice(0, 24).map((h, i) => `<li><span class="t">${i === 0 ? "Now" : h.time.slice(11, 16)}</span>${icon(h.kind, h.night, h.label)}<b>${deg(h.temp)}</b><span class="rain">${h.pop == null ? (h.precip ? `${h.precip.toFixed(1)} mm` : "") : h.pop >= 10 ? pct(h.pop) : ""}</span></li>`).join("");

  const lo = Math.min(...f.days.map((d) => d.min)), hi = Math.max(...f.days.map((d) => d.max));
  const at = (v) => ((v - lo) / (hi - lo || 1)) * 100;
  const days = f.days.map((d) => `<li><span class="d">${dayName(d.date)} <small>${dayNumber(d.date)}</small></span>${icon(d.kind, false, d.label)}
    <span class="rain">${d.pop == null ? `${d.precip.toFixed(0)} mm` : d.pop >= 10 ? pct(d.pop) : ""}</span><span class="min">${deg(d.min)}</span>
    <span class="bar"><i style="left:${at(d.min)}%;right:${100 - at(d.max)}%"></i></span><b>${deg(d.max)}</b></li>`).join("");

  el("view").innerHTML = `${head}${nowHtml}
    ${hours ? `<h2>Next 24 hours</h2><ol class="hours" tabindex="0" aria-label="Hourly forecast">${hours}</ol>` : ""}
    ${days ? `<h2>Next ${f.days.length} days</h2><ol class="days">${days}</ol>` : ""}
    <p class="key"><span class="rain">%</span> chance of rain</p>${updatedLine()}`;
}

// ---------- search and location ----------
function notice(text) { el("notice").textContent = text; el("notice").hidden = !text; }
function showResults() {
  const q = el("q").value;
  const found = searchPlaces(state.locations, q);
  el("results").hidden = !q.trim();
  el("results").innerHTML = found.length ? found.map((l) => `<li><a href="#/${l.id}">${esc(l.name)} <small>${esc(l.province)}</small></a></li>`).join("") : `<li class="none">No place found</li>`;
  return found;
}
function closeSearch() { el("q").value = ""; el("results").hidden = true; }

el("q").addEventListener("input", showResults);
el("q").addEventListener("focus", showResults);
el("search").addEventListener("submit", (e) => {
  e.preventDefault();
  const [first] = showResults();
  if (first) { el("q").blur(); closeSearch(); location.hash = `#/${first.id}`; }
});
el("search").addEventListener("keydown", (e) => { if (e.key === "Escape") closeSearch(); });
// A result for the page already open does not fire hashchange, so close here too.
el("results").addEventListener("click", (e) => { if (e.target.closest("a")) closeSearch(); });
document.addEventListener("click", (e) => { if (!e.target.closest("#search")) el("results").hidden = true; });

// The position stays in the browser: it only picks the nearest listed place.
el("locate").addEventListener("click", () => {
  if (!navigator.geolocation) return notice("Your browser cannot share a location. Please search instead.");
  notice("Finding you…");
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const hit = nearest(state.locations, coords.latitude, coords.longitude);
    if (!hit || hit.km > 100) return notice("You seem to be outside Sri Lanka. Please search for a place.");
    notice("");
    location.hash = `#/${hit.loc.id}`;
  }, () => notice("Could not get your location. Please search instead."), { timeout: 10000, maximumAge: 600000 });
});

el("view").addEventListener("click", (e) => {
  const b = e.target.closest("[data-day]");
  if (!b) return;
  const left = b.parentElement.scrollLeft;
  state.day = b.dataset.day;
  renderHome();
  const tabs = document.querySelector(".tabs");
  tabs.scrollLeft = left;
  tabs.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});

// ---------- routing ----------
function render() {
  const id = location.hash.replace(/^#\/?/, "");
  const loc = state.locations.find((l) => l.id === id);
  if (loc) renderPlace(loc);
  else if (id === "places") renderPlaces();
  else renderHome();
}
window.addEventListener("hashchange", () => { if (!state.data) return; closeSearch(); notice(""); render(); window.scrollTo(0, 0); });

// Coming back to a tab left open: fetch again if the data is old.
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || !state.data || Date.now() - state.loadedAt < 15 * 60e3) return;
  try { await load(); render(); } catch (err) { console.warn(err); }
});

async function start() {
  try { await load(); render(); } catch (err) {
    console.error(err);
    el("view").innerHTML = `<div class="empty"><h2>Could not load the forecast</h2><p class="muted">Please check your connection.</p><button type="button" id="retry">Try again</button></div>`;
    el("retry").addEventListener("click", start);
  }
}
start();
