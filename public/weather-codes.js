// Map weather codes to an icon kind (see icons.js) and a label key (see i18n.js).
// Open-Meteo uses WMO codes; MET Norway uses symbol codes like "rainshowers_day".
// Codes for snow and freezing rain are shown as rain: they do not occur in Sri Lanka.
const SKY = {
  clear: "sun", mostlyClear: "partly", partly: "partly", overcast: "cloud", fog: "fog",
  drizzle: "drizzle", lightRain: "drizzle", rain: "rain", heavyRain: "rain",
  lightShowers: "drizzle", showers: "rain", heavyShowers: "rain", thunder: "storm", unknown: "cloud",
};
const WMO = {
  0: "clear", 1: "mostlyClear", 2: "partly", 3: "overcast", 45: "fog", 48: "fog",
  51: "drizzle", 53: "drizzle", 55: "drizzle", 56: "drizzle", 57: "drizzle",
  61: "lightRain", 63: "rain", 65: "heavyRain", 66: "lightRain", 67: "heavyRain",
  71: "lightRain", 73: "rain", 75: "heavyRain", 77: "lightRain",
  80: "lightShowers", 81: "showers", 82: "heavyShowers", 85: "lightShowers", 86: "heavyShowers",
  95: "thunder", 96: "thunder", 99: "thunder",
};
export const SKY_KEYS = Object.keys(SKY);
const describe = (sky) => ({ sky, kind: SKY[sky] });
export const describeWmo = (code) => describe(WMO[code] || "unknown");

export function describeMetSymbol(symbol) {
  const s = (symbol || "").replace(/_.*$/, "");
  const wet = /rain|snow|sleet/.test(s);
  const size = s.startsWith("heavy") ? "heavy" : s.startsWith("light") ? "light" : "";
  if (s.includes("thunder")) return describe("thunder");
  if (wet && s.includes("showers")) return describe(size ? `${size}Showers` : "showers");
  if (wet) return describe(size ? `${size}Rain` : "rain");
  return describe({ fog: "fog", cloudy: "overcast", partlycloudy: "partly", fair: "mostlyClear", clearsky: "clear" }[s] || "unknown");
}
