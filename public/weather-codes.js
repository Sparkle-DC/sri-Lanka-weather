// Map weather codes to an icon kind (see icons.js) + English label.
// Open-Meteo uses WMO codes; MET Norway uses symbol codes like "rainshowers_day".
// When Sinhala/Tamil are added, turn the labels into i18n keys.

const WMO = {
  0: ["sun", "Clear sky"],
  1: ["partly", "Mainly clear"],
  2: ["partly", "Partly cloudy"],
  3: ["cloud", "Overcast"],
  45: ["fog", "Fog"],
  48: ["fog", "Rime fog"],
  51: ["drizzle", "Light drizzle"],
  53: ["drizzle", "Drizzle"],
  55: ["rain", "Heavy drizzle"],
  56: ["rain", "Freezing drizzle"],
  57: ["rain", "Freezing drizzle"],
  61: ["drizzle", "Light rain"],
  63: ["rain", "Rain"],
  65: ["rain", "Heavy rain"],
  66: ["rain", "Freezing rain"],
  67: ["rain", "Freezing rain"],
  71: ["rain", "Light snow"],
  73: ["rain", "Snow"],
  75: ["rain", "Heavy snow"],
  77: ["rain", "Snow grains"],
  80: ["drizzle", "Light showers"],
  81: ["rain", "Showers"],
  82: ["rain", "Violent showers"],
  85: ["rain", "Snow showers"],
  86: ["rain", "Snow showers"],
  95: ["storm", "Thunderstorm"],
  96: ["storm", "Thunderstorm with hail"],
  99: ["storm", "Thunderstorm with hail"],
};

export function describeWmo(code) {
  const [kind, label] = WMO[code] || ["cloud", "Unknown"];
  return { kind, label };
}

export function describeMetSymbol(symbol) {
  if (!symbol) return { kind: "cloud", label: "Unknown" };
  const base = symbol.replace(/_(day|night|polartwilight)$/, "");
  const kind =
    base.includes("thunder") ? "storm" :
    base.includes("snow") || base.includes("sleet") ? "rain" :
    base.includes("heavyrain") ? "rain" :
    base.includes("rain") ? "drizzle" :
    base === "fog" ? "fog" :
    base === "cloudy" ? "cloud" :
    base === "partlycloudy" ? "partly" :
    base === "fair" ? "partly" :
    base === "clearsky" ? "sun" : "cloud";
  const label = base.replace(/heavy|light/g, (m) => `${m} `).replace(/(?<=\S)showers/, " showers").replace(/andthunder/, " and thunder").replace(/clearsky/, "clear sky").replace(/partlycloudy/, "partly cloudy");
  return { kind, label: label.charAt(0).toUpperCase() + label.slice(1) };
}
