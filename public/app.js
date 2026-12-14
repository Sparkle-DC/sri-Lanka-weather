// Sri Lanka Weather — frontend. No build step, no dependencies.
import { forecastFor, summarise, headlines, searchPlaces, nearest, slTime } from "./forecast.js";
import { icon } from "./icons.js";
import { MAIN_CITIES, outline, position } from "./map.js";
import { translator, pickLang } from "./i18n.js";

// Private browsing can block storage: the choice then lasts for this visit only.
const store = { get: () => { try { return localStorage.getItem("lang"); } catch { return null; } }, set: (v) => { try { localStorage.setItem("lang", v); } catch { /* not saved */ } } };
let t = translator(pickLang(store.get(), navigator.languages || []));

const state = { locations: [], data: null, day: null, loadedAt: 0 };
const el = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const deg = (n) => (n == null ? "–" : `${Math.round(n)}°`);
const pct = (n) => (n == null ? "" : `${Math.round(n)}%`);
const dayName = (d) => (d === slTime(Date.now()).slice(0, 10) ? t("today") : t.days[new Date(`${d}T00:00:00Z`).getUTCDay()]);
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
  const time = Date.parse(state.data?.openmeteo?.updated || state.data?.metno?.updated);
  if (!time) return "";
  const [date, clock] = slTime(time).split("T");
  const text = t("updated", date === slTime(Date.now()).slice(0, 10) ? clock : `${dayName(date)} ${clock}`);
  return `<p class="updated">${text}${Date.now() - time > 3 * 3600e3 ? `<br>${t("old")}` : ""}</p>`;
}
const empty = () => `<div class="empty"><h2>${t("waitTitle")}</h2><p class="muted">${t("waitText")}</p></div>`;

// ---------- news bar ----------
let newsText = "";
function renderNews() {
  const items = headlines(state.locations, state.data, Object.keys(MAIN_CITIES), t);
  el("news").hidden = !items.length;
  const html = items.map((x) => `<span>${esc(x)}</span>`).join("");
  if (html === newsText) return; // do not restart the scroll when nothing changed
  newsText = html;
  const track = el("news-track");
  // Two copies make the loop seamless; screen readers get only the first.
  track.innerHTML = `<div>${html}</div><div aria-hidden="true">${html}</div>`;
  track.style.animationDuration = `${Math.max(15, track.firstChild.offsetWidth / 45)}s`;
}
el("news-pause").addEventListener("click", (e) => {
  const paused = el("news").classList.toggle("paused");
  e.currentTarget.setAttribute("aria-pressed", paused);
});

// ---------- language ----------
function applyLang() {
  document.documentElement.lang = t.lang;
  document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = t(n.dataset.t); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === t.lang));
  el("q").placeholder = t("search");
  el("q").setAttribute("aria-label", t("search"));
  el("locate").title = t("locate");
  el("locate").setAttribute("aria-label", t("locate"));
  el("news-tag").textContent = t("latest");
  el("news-pause").setAttribute("aria-label", t("pause"));
}
document.querySelector(".lang").addEventListener("click", (e) => {
  const b = e.target.closest("[data-lang]");
  if (!b) return;
  store.set(b.dataset.lang);
  t = translator(b.dataset.lang);
  applyLang();
  notice("");
  closeSearch();
  if (state.data) render();
});

// ---------- home: day tabs, one sentence, a few main cities ----------
function renderHome() {
  document.title = t("site");
  const forecasts = new Map(state.locations.map((l) => [l.id, forecastFor(state.data, l.id)]));
  const dates = (forecasts.get("colombo")?.days || []).slice(0, 7).map((d) => d.date);
  const browse = `<a class="browse" href="#/places">${t("browse")}</a>`;
  if (!dates.length) { el("view").innerHTML = empty() + browse; return; }
  if (!dates.includes(state.day)) state.day = dates[0];

  const tabs = dates.map((d) => `<button type="button" data-day="${d}" aria-pressed="${d === state.day}"><span>${dayName(d)}</span><b>${dayNumber(d)}</b></button>`).join("");
  const pins = state.locations.filter((l) => MAIN_CITIES[l.id]).map((l) => {
    const f = forecasts.get(l.id);
    const d = f?.days.find((x) => x.date === state.day);
    if (!d) return "";
    // Today shows the weather right now; other days show the high and low.
    const now = state.day === dates[0] && f.hours[0];
    const sky = now || d;
    const { x, y } = position(l);
    return `<a class="pin ${MAIN_CITIES[l.id]}" href="#/${l.id}" style="left:${x}%;top:${y}%">
      <span class="label">${icon(sky.kind, !!now?.night, t.sky(sky.sky))}<span><span class="name">${esc(t.place(l))}</span><span class="temps">${now ? `<b class="live">${deg(now.temp)}</b>` : `<b>${deg(d.max)}</b> ${deg(d.min)}`}</span></span></span></a>`;
  }).join("");

  el("view").innerHTML = `<h1 class="sr-only">${t("site")}</h1>
    <div class="tabs" role="group" aria-label="${t("day")}">${tabs}</div>
    <p class="summary">${esc(summarise(state.locations, state.data, state.day, t))}</p>
    <div class="map">${outline}${pins}</div>
    ${browse}${updatedLine()}`;
}

// ---------- all places, grouped by province ----------
function renderPlaces() {
  document.title = `${t("all")} · ${t("site")}`;
  const provinces = [...new Set(state.locations.map((l) => l.province))].sort();
  el("view").innerHTML = `<a class="back" href="#/">‹ ${t("home")}</a><h1>${t("all")}</h1>${provinces.map((p) => `
    <details><summary>${esc(t("province", t.province(p)))}</summary><ul>${state.locations.filter((l) => l.province === p).sort((a, b) => t.place(a).localeCompare(t.place(b), t.lang)).map((l) => {
      const d = forecastFor(state.data, l.id)?.days[0];
      return `<li><a href="#/${l.id}"><span>${esc(t.place(l))}</span>${d ? `<span class="temps">${icon(d.kind, false, t.sky(d.sky))}<b>${deg(d.max)}</b> ${deg(d.min)}</span>` : ""}</a></li>`;
    }).join("")}</ul></details>`).join("")}`;
}

// ---------- one place: now, next 24 hours, next days ----------
function renderPlace(loc) {
  document.title = `${t.place(loc)} · ${t("site")}`;
  const f = forecastFor(state.data, loc.id);
  const head = `<a class="back" href="#/">‹ ${t("home")}</a><h1>${esc(t.place(loc))}</h1><p class="muted">${esc(t("province", t.province(loc.province)))}</p>`;
  if (!f) { el("view").innerHTML = head + empty(); return; }

  const now = f.hours[0];
  const today = f.days[0];
  const facts = now ? [[t("feels"), now.feels == null ? "" : deg(now.feels)], [t("humidity"), pct(now.humidity)],
    [t("wind"), now.wind == null ? "" : `${Math.round(now.wind)} ${t("kmh")}`], [t("uv"), today?.uv == null ? "" : Math.round(today.uv)]].filter(([, v]) => v !== "") : [];
  const nowHtml = now ? `<section class="now">${icon(now.kind, now.night)}<div><div class="big">${deg(now.temp)}</div><div>${t.sky(now.sky)}</div></div></section>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : "";

  const hours = f.hours.slice(0, 24).map((h, i) => `<li><span class="t">${i === 0 ? t("now") : h.time.slice(11, 16)}</span>${icon(h.kind, h.night, t.sky(h.sky))}<b>${deg(h.temp)}</b><span class="rain">${h.pop == null ? (h.precip ? `${h.precip.toFixed(1)} ${t("mm")}` : "") : h.pop >= 10 ? pct(h.pop) : ""}</span></li>`).join("");

  const lo = Math.min(...f.days.map((d) => d.min)), hi = Math.max(...f.days.map((d) => d.max));
  const at = (v) => ((v - lo) / (hi - lo || 1)) * 100;
  const days = f.days.map((d) => `<li><span class="d">${dayName(d.date)} <small>${dayNumber(d.date)}</small></span>${icon(d.kind, false, t.sky(d.sky))}
    <span class="rain">${d.pop == null ? `${d.precip.toFixed(0)} ${t("mm")}` : d.pop >= 10 ? pct(d.pop) : ""}</span><span class="min">${deg(d.min)}</span>
    <span class="bar"><i style="left:${at(d.min)}%;right:${100 - at(d.max)}%"></i></span><b>${deg(d.max)}</b></li>`).join("");

  el("view").innerHTML = `${head}${nowHtml}
    ${hours ? `<h2>${t("hours24")}</h2><ol class="hours" tabindex="0" aria-label="${t("hours24")}">${hours}</ol>` : ""}
    ${days ? `<h2>${t("nextDays", f.days.length)}</h2><ol class="days">${days}</ol>` : ""}
    <p class="key"><span class="rain">%</span> ${t("chance")}</p>${updatedLine()}`;
}

// ---------- search and location ----------
function notice(text) { el("notice").textContent = text; el("notice").hidden = !text; }
function showResults() {
  const q = el("q").value;
  const found = searchPlaces(state.locations, q);
  el("results").hidden = !q.trim();
  el("results").innerHTML = found.length ? found.map((l) => `<li><a href="#/${l.id}">${esc(t.place(l))} <small>${esc(t.province(l.province))}</small></a></li>`).join("") : `<li class="none">${t("none")}</li>`;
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
  if (!navigator.geolocation) return notice(t("noGeo"));
  notice(t("finding"));
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const hit = nearest(state.locations, coords.latitude, coords.longitude);
    if (!hit || hit.km > 100) return notice(t("outside"));
    notice("");
    location.hash = `#/${hit.loc.id}`;
  }, () => notice(t("noGeo")), { timeout: 10000, maximumAge: 600000 });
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
  renderNews();
  const id = location.hash.replace(/^#\/?/, "");
  const loc = state.locations.find((l) => l.id === id);
  if (loc) renderPlace(loc);
  else if (id === "places") renderPlaces();
  else renderHome();
}
window.addEventListener("hashchange", () => { if (!state.data) return; closeSearch(); notice(""); render(); window.scrollTo(0, 0); });

// Keep an open page live: refetch every 5 minutes, every 20 s while there is no data yet,
// and straight away when the visitor comes back to the tab.
let refreshing = false;
async function refresh() {
  if (refreshing || !state.data || document.visibilityState !== "visible") return;
  const has = state.data.openmeteo || state.data.metno;
  if (Date.now() - state.loadedAt < (has ? 5 * 60e3 : 20e3)) return;
  refreshing = true;
  try {
    await load();
    const open = [...document.querySelectorAll("details")].map((d) => d.open);
    const hours = document.querySelector(".hours")?.scrollLeft;
    render();
    document.querySelectorAll("details").forEach((d, i) => { d.open = open[i]; });
    if (hours) document.querySelector(".hours")?.scrollTo(hours, 0);
  } catch (err) { console.warn(err); state.loadedAt = Date.now(); } finally { refreshing = false; }
}
document.addEventListener("visibilitychange", refresh);
setInterval(refresh, 10e3);

async function start() {
  try { await load(); render(); } catch (err) {
    console.error(err);
    el("view").innerHTML = `<div class="empty"><h2>${t("failTitle")}</h2><p class="muted">${t("failText")}</p><button type="button" id="retry">${t("retry")}</button></div>`;
    el("retry").addEventListener("click", start);
  }
}
applyLang();
start();
