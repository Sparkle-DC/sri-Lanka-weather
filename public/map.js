// A simplified outline of Sri Lanka and the few main cities shown on the home page.
// `side` says which side of its dot a city's label sits on, so labels never overlap.
const BOX = { west: 78.9, east: 82.5, north: 10.0, south: 5.75 };
export const MAIN_CITIES = {
  jaffna: "right", anuradhapura: "left", trincomalee: "right", batticaloa: "left", kandy: "left",
  colombo: "left", "nuwara-eliya": "right", galle: "left", hambantota: "right",
};
const ISLAND = [[80.25,9.83],[80.40,9.66],[80.58,9.46],[80.81,9.27],[80.93,9.02],[81.05,8.85],[81.20,8.67],[81.23,8.57],[81.34,8.51],[81.36,8.36],[81.42,8.15],[81.50,8.00],[81.58,7.92],[81.70,7.74],[81.79,7.50],[81.86,7.28],[81.88,7.00],[81.84,6.83],[81.77,6.63],[81.64,6.43],[81.50,6.30],[81.30,6.20],[81.12,6.11],[80.95,6.07],[80.78,6.03],[80.59,5.92],[80.45,5.95],[80.22,6.02],[80.09,6.14],[80.01,6.35],[79.97,6.55],[79.90,6.72],[79.85,6.93],[79.84,7.15],[79.80,7.35],[79.79,7.58],[79.81,7.80],[79.74,8.02],[79.72,8.22],[79.78,8.20],[79.83,8.03],[79.86,8.28],[79.93,8.55],[79.91,8.74],[79.97,8.93],[80.08,9.10],[80.13,9.30],[80.09,9.47],[80.20,9.53],[80.02,9.64],[79.87,9.70],[79.92,9.79],[80.05,9.82]];
const MANNAR = [[79.70,9.10],[79.80,9.09],[79.94,8.98],[79.88,8.97]];
const path = (pts) => `M${pts.map(([lon, lat]) => `${((lon - BOX.west) * 100).toFixed(0)} ${((BOX.north - lat) * 100).toFixed(0)}`).join("L")}Z`;
export const outline = `<svg viewBox="0 0 360 425" aria-hidden="true"><path d="${path(ISLAND)}${path(MANNAR)}"/></svg>`;
export const position = ({ lat, lon }) => ({
  x: ((lon - BOX.west) / (BOX.east - BOX.west)) * 100,
  y: ((BOX.north - lat) / (BOX.north - BOX.south)) * 100,
});
