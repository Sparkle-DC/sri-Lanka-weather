// Sri Lanka Weather — frontend. No build step: plain ES modules + Leaflet.
import { describeWmo, describeMetSymbol } from "./weather-codes.js";

const state = { locations: [], data: null, markers: {} };
const el = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? "–" : Number(n).toFixed(d));

// ---------- data ----------
async function load() {
  const [locs, data] = await Promise.all([
    fetch("/api/locations").then((r) => r.json()),
    fetch("/api/forecast").then((r) => r.json()),
  ]);
  state.locations = locs;
  state.data = data;
}

// Prefer Open-Meteo; fall back to MET Norway (e.g. if Open-Meteo is switched off for commercial use).
function currentFor(id) {
  const om = state.data?.openmeteo?.locations?.[id];
  if (om) return { temp: om.current.temp, ...describeWmo(om.current.code) };
  const met = state.data?.metno?.locations?.[id];
  if (met) return { temp: met.temp[0], ...describeMetSymbol(met.symbol[0]) };
  return null;
}

// ---------- map ----------
function initMap() {
  const map = L.map("map", { zoomSnap: 0.25 }).setView([7.85, 80.7], 7.5);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  for (const loc of state.locations) {
    const now = currentFor(loc.id);
    const label = now ? `${now.icon} ${fmt(now.temp)}°` : esc(loc.name);
    const icon = L.divIcon({ className: "", html: `<div class="temp-marker ${loc.type}" data-id="${loc.id}">${label}</div>`, iconSize: null });
    const m = L.marker([loc.lat, loc.lon], { icon, title: loc.name, keyboard: true }).addTo(map);
    m.bindTooltip(loc.name, { direction: "top", offset: [0, -8] });
    m.on("click", () => (location.hash = `#/${loc.id}`));
    state.markers[loc.id] = m;
  }
  state.map = map;
}

function highlight(id) {
  document.querySelectorAll(".temp-marker.selected").forEach((n) => n.classList.remove("selected"));
  const n = document.querySelector(`.temp-marker[data-id="${id}"]`);
  if (n) n.classList.add("selected");
}

// ---------- views ----------
function renderList() {
  const group = (type, title) => {
    const items = state.locations
      .filter((l) => l.type === type)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((l) => {
        const now = currentFor(l.id);
        return `<li><a href="#/${l.id}"><span>${esc(l.name)}</span><span>${now ? `${now.icon} ${fmt(now.temp)}°C` : "–"}</span></a></li>`;
      })
      .join("");
    return `<h3>${title}</h3><ul class="list">${items}</ul>`;
  };
  const updated = state.data?.openmeteo?.updated || state.data?.metno?.updated;
  el("panel").innerHTML = `
    <h2>Forecasts across Sri Lanka</h2>
    <p class="muted">${updated ? `Updated ${new Date(updated).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })} (Sri Lanka time)` : "No forecast stored yet: the first scheduled run will fill this in."}</p>
    ${group("district", "District capitals")}
    ${group("tourist", "Travel spots")}`;
  highlight(null);
}

function renderCity(id) {
  const loc = state.locations.find((l) => l.id === id);
  if (!loc) return renderList();
  const om = state.data?.openmeteo;
  const d = om?.locations?.[id];
  const met = state.data?.metno?.locations?.[id];
  let html = `<div class="city"><a href="#/">← All locations</a><h2>${esc(loc.name)}</h2><p class="muted">${esc(loc.province)} Province${d ? ` · ${fmt(d.elevation)} m` : ""}</p>`;

  if (d) {
    const c = d.current;
    const w = describeWmo(c.code);
    html += `<div class="now"><div class="big" aria-label="${fmt(c.temp)} degrees">${w.icon} ${fmt(c.temp)}°</div>
      <dl><dt>Conditions</dt><dd>${w.label}</dd><dt>Feels like</dt><dd>${fmt(c.feels)}°C</dd>
      <dt>Humidity</dt><dd>${fmt(c.humidity)}%</dd><dt>Wind</dt><dd>${fmt(c.wind)} km/h</dd></dl></div>`;
    html += `<div class="chart" id="c-temp"><h3>Temperature, next 48 hours (°C)</h3></div>`;
    html += `<div class="chart" id="c-rain"><h3>Rain, next 48 hours (mm per hour)</h3></div>`;
    html += dailyTable(om.dailyTime, d.daily);
  } else if (met) {
    html += `<p>Showing MET Norway data only.</p>`;
  } else {
    html += `<p class="muted">No forecast stored for this location yet.</p>`;
  }

  if (met) {
    const next = met.temp.slice(0, 24);
    const sym = describeMetSymbol(met.symbol[0]);
    html += `<h3>Second opinion: MET Norway</h3><p class="second">Next 24 h: ${sym.icon} ${sym.label}, ${fmt(Math.min(...next))}–${fmt(Math.max(...next))}°C,
      ${fmt(met.precip.slice(0, 24).reduce((a, b) => a + (b || 0), 0), 1)} mm rain.</p>`;
  }
  html += `</div>`;
  el("panel").innerHTML = html;

  if (d) {
    const times = om.hourlyTime;
    lineChart(el("c-temp"), times, d.hourly.temp, (v) => `${fmt(v, 1)}°C`);
    barChart(el("c-rain"), times, d.hourly.precip, (v, i) => `${fmt(v, 1)} mm · ${fmt(d.hourly.pop[i])}% chance`);
  }
  highlight(id);
  state.map?.panTo([loc.lat, loc.lon]);
}

function dailyTable(days, daily) {
  const rows = days
    .map((day, i) => {
      const w = describeWmo(daily.code[i]);
      const name = new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Colombo" });
      return `<tr><td>${name}</td><td title="${w.label}">${w.icon}</td><td>${fmt(daily.tmax[i])}° / ${fmt(daily.tmin[i])}°</td>
        <td>${fmt(daily.precip[i], 1)} mm</td><td>${fmt(daily.pop[i])}%</td><td>${fmt(daily.uv[i], 0)}</td></tr>`;
    })
    .join("");
  return `<h3>${days.length}-day forecast</h3><table class="days"><thead><tr><th>Day</th><th><span class="sr-only">Sky</span></th><th>High / low</th><th>Rain</th><th>Chance</th><th>UV</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// ---------- charts (tiny SVG, one series each, hover tooltip) ----------
const W = 380, H = 140, PAD = { l: 30, r: 8, t: 8, b: 20 };

function frame(container, times, values, { zeroBase }) {
  const nums = values.filter((v) => v != null);
  let lo = zeroBase ? 0 : Math.floor(Math.min(...nums) - 1);
  let hi = Math.ceil(Math.max(...nums, zeroBase ? 1 : -Infinity) + (zeroBase ? 0 : 1));
  if (hi === lo) hi = lo + 1;
  const x = (i) => PAD.l + (i * (W - PAD.l - PAD.r)) / Math.max(times.length - 1, 1);
  const y = (v) => H - PAD.b - ((v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  const grid = ticks.map((t) => `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${y(t)}" y2="${y(t)}"/>`).join("");
  const yl = ticks.map((t) => `<text x="${PAD.l - 4}" y="${y(t) + 3}" text-anchor="end">${fmt(t, hi - lo < 3 ? 1 : 0)}</text>`).join("");
  const xl = times
    .map((t, i) => [t, i])
    .filter(([t]) => t.endsWith("T00:00") || t.endsWith("T12:00"))
    .map(([t, i]) => `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${t.endsWith("T00:00") ? new Date(`${t}:00+05:30`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Colombo" }) : "12:00"}</text>`)
    .join("");
  return { x, y, svgHead: `<svg viewBox="0 0 ${W} ${H}" role="img"><g class="grid">${grid}</g><g class="axis">${yl}${xl}</g>` };
}

function attachHover(container, svg, times, values, x, y, describe, showDot) {
  const tip = document.createElement("div");
  tip.className = "tooltip";
  tip.hidden = true;
  container.appendChild(tip);
  const cross = svg.querySelector(".cross");
  const dot = svg.querySelector(".dot");
  const move = (evt) => {
    const r = svg.getBoundingClientRect();
    const px = ((evt.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(times.length - 1, Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (times.length - 1))));
    cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.style.display = "";
    if (showDot && values[i] != null) { dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(values[i])); dot.style.display = ""; }
    tip.hidden = false;
    tip.textContent = `${times[i].slice(11, 16)} ${new Date(`${times[i]}:00+05:30`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Colombo" })} · ${describe(values[i], i)}`;
    tip.style.left = `${(x(i) / W) * r.width}px`;
    tip.style.top = `${((showDot && values[i] != null ? y(values[i]) : PAD.t + 10) / H) * r.height + container.querySelector("svg").offsetTop}px`;
  };
  const leave = () => { tip.hidden = true; cross.style.display = "none"; if (dot) dot.style.display = "none"; };
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerleave", leave);
}

function lineChart(container, times, values, describe) {
  const { x, y, svgHead } = frame(container, times, values, { zeroBase: false });
  const path = values.map((v, i) => (v == null ? "" : `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)).join("");
  container.insertAdjacentHTML("beforeend", `${svgHead}<path class="line" d="${path}"/><line class="cross" y1="${PAD.t}" y2="${H - PAD.b}" style="display:none"/><circle class="dot" r="4" style="display:none"/><rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg>`);
  attachHover(container, container.querySelector("svg"), times, values, x, y, describe, true);
}

function barChart(container, times, values, describe) {
  const { x, y, svgHead } = frame(container, times, values, { zeroBase: true });
  const bw = Math.max(1, (W - PAD.l - PAD.r) / times.length - 2); // 2px gap between bars
  const bars = values
    .map((v, i) => (v ? `<rect class="bar" x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" rx="1.5"/>` : ""))
    .join("");
  container.insertAdjacentHTML("beforeend", `${svgHead}${bars}<line class="cross" y1="${PAD.t}" y2="${H - PAD.b}" style="display:none"/><rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg>`);
  attachHover(container, container.querySelector("svg"), times, values, x, y, describe, false);
}

// ---------- routing ----------
function route() {
  const id = location.hash.replace(/^#\/?/, "");
  if (id) renderCity(id);
  else renderList();
}

async function main() {
  try {
    await load();
  } catch (err) {
    el("panel").innerHTML = `<p>Could not load forecasts. Please try again later.</p>`;
    console.error(err);
    return;
  }
  if (state.data?.banner) {
    el("banner").textContent = state.data.banner;
    el("banner").hidden = false;
  }
  initMap();
  window.addEventListener("hashchange", route);
  route();
}

main();
