// Small weather icons, drawn inline so they look the same on every device.
const CLOUD = '<path class="i-cloud" d="M10 25a6 6 0 0 1-.4-12 8 8 0 0 1 15.300 1.700A5.200 5.200 0 0 1 24.500 25z"/>';
const UP = '<path class="i-cloud" d="M10 20a5.500 5.500 0 0 1-.4-11 8 8 0 0 1 15.300 1.700A4.700 4.700 0 0 1 24.500 20z"/>';
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M16 3.500v3" transform="rotate(${a} 16 16)"/>`).join("");
const MOON = '<path class="i-moon" d="M21.500 19.500A9 9 0 0 1 12.500 7a9.500 9.500 0 1 0 9 12.500z"/>';
const drops = (xs) => xs.map((x) => `<path class="i-rain" d="M${x} 23.500l-1.500 4"/>`).join("");
const ART = {
  sun: `<g class="i-ray">${RAYS}</g><circle class="i-sun" cx="16" cy="16" r="6.500"/>`,
  moon: MOON,
  partly: `<circle class="i-sun" cx="20.500" cy="11" r="6"/>${CLOUD}`,
  "partly-night": `<g transform="translate(9 -1) scale(.7)">${MOON}</g>${CLOUD}`,
  cloud: CLOUD,
  fog: `${UP}<path class="i-fog" d="M7 24h18M10 28h12"/>`,
  drizzle: `${UP}${drops([13, 20])}`,
  rain: `${UP}${drops([10.500, 16, 21.500])}`,
  storm: `${UP}<path class="i-bolt" d="M17.500 18l-4.500 6h3.500l-1.500 5 5-7h-3.500z"/>`,
};
export function icon(kind, night = false, label = "") {
  const k = night && kind === "sun" ? "moon" : night && kind === "partly" ? "partly-night" : kind;
  return `<svg class="icon" viewBox="0 0 32 32" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${ART[k] || ART.cloud}</svg>`;
}
