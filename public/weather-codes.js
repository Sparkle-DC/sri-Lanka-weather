// Map weather codes to an icon + English label.
// Open-Meteo uses WMO codes; MET Norway uses symbol codes like "rainshowers_day".
// When Sinhala/Tamil are added, turn the labels into i18n keys.

const WMO = {
  0: ["☀️", "Clear sky"],
  1: ["🌤️", "Mainly clear"],
  2: ["⛅", "Partly cloudy"],
  3: ["☁️", "Overcast"],
  45: ["🌫️", "Fog"],
  48: ["🌫️", "Rime fog"],
  51: ["🌦️", "Light drizzle"],
  53: ["🌦️", "Drizzle"],
  55: ["🌧️", "Heavy drizzle"],
  56: ["🌧️", "Freezing drizzle"],
  57: ["🌧️", "Freezing drizzle"],
  61: ["🌦️", "Light rain"],
  63: ["🌧️", "Rain"],
  65: ["🌧️", "Heavy rain"],
  66: ["🌧️", "Freezing rain"],
  67: ["🌧️", "Freezing rain"],
  71: ["🌨️", "Light snow"],
  73: ["🌨️", "Snow"],
  75: ["🌨️", "Heavy snow"],
  77: ["🌨️", "Snow grains"],
  80: ["🌦️", "Light showers"],
  81: ["🌧️", "Showers"],
  82: ["⛈️", "Violent showers"],
  85: ["🌨️", "Snow showers"],
  86: ["🌨️", "Snow showers"],
  95: ["⛈️", "Thunderstorm"],
  96: ["⛈️", "Thunderstorm with hail"],
  99: ["⛈️", "Thunderstorm with hail"],
};

export function describeWmo(code) {
  const [icon, label] = WMO[code] || ["❔", "Unknown"];
  return { icon, label };
}

export function describeMetSymbol(symbol) {
  if (!symbol) return { icon: "❔", label: "Unknown" };
  const base = symbol.replace(/_(day|night|polartwilight)$/, "");
  const icon =
    base.includes("thunder") ? "⛈️" :
    base.includes("snow") || base.includes("sleet") ? "🌨️" :
    base.includes("heavyrain") ? "🌧️" :
    base.includes("rain") ? "🌦️" :
    base === "fog" ? "🌫️" :
    base === "cloudy" ? "☁️" :
    base === "partlycloudy" ? "⛅" :
    base === "fair" ? "🌤️" :
    base === "clearsky" ? "☀️" : "❔";
  const label = base.replace(/heavy|light/g, (m) => `${m} `).replace(/showers/, " showers").replace(/andthunder/, " and thunder").replace(/clearsky/, "clear sky").replace(/partlycloudy/, "partly cloudy");
  return { icon, label: label.charAt(0).toUpperCase() + label.slice(1) };
}
