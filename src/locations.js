// Locations shown on the site.
// type: "district" = the 25 district capitals, "tourist" = popular visitor spots.
// Coordinates are rounded to 4 decimals (MET Norway rejects more precision).
// Sinhala/Tamil names are left for the i18n step: add `si` and `ta` fields here.

export const LOCATIONS = [
  // Western
  { id: "colombo", name: "Colombo", type: "district", province: "Western", lat: 6.9271, lon: 79.8612 },
  { id: "gampaha", name: "Gampaha", type: "district", province: "Western", lat: 7.0917, lon: 79.9999 },
  { id: "kalutara", name: "Kalutara", type: "district", province: "Western", lat: 6.5854, lon: 79.9607 },
  // Central
  { id: "kandy", name: "Kandy", type: "district", province: "Central", lat: 7.2906, lon: 80.6337 },
  { id: "matale", name: "Matale", type: "district", province: "Central", lat: 7.4675, lon: 80.6234 },
  { id: "nuwara-eliya", name: "Nuwara Eliya", type: "district", province: "Central", lat: 6.9497, lon: 80.7891 },
  // Southern
  { id: "galle", name: "Galle", type: "district", province: "Southern", lat: 6.0535, lon: 80.221 },
  { id: "matara", name: "Matara", type: "district", province: "Southern", lat: 5.9549, lon: 80.555 },
  { id: "hambantota", name: "Hambantota", type: "district", province: "Southern", lat: 6.1241, lon: 81.1185 },
  // Northern
  { id: "jaffna", name: "Jaffna", type: "district", province: "Northern", lat: 9.6615, lon: 80.0255 },
  { id: "kilinochchi", name: "Kilinochchi", type: "district", province: "Northern", lat: 9.3803, lon: 80.377 },
  { id: "mannar", name: "Mannar", type: "district", province: "Northern", lat: 8.981, lon: 79.9044 },
  { id: "vavuniya", name: "Vavuniya", type: "district", province: "Northern", lat: 8.7514, lon: 80.4971 },
  { id: "mullaitivu", name: "Mullaitivu", type: "district", province: "Northern", lat: 9.2671, lon: 80.8142 },
  // Eastern
  { id: "batticaloa", name: "Batticaloa", type: "district", province: "Eastern", lat: 7.731, lon: 81.6747 },
  { id: "ampara", name: "Ampara", type: "district", province: "Eastern", lat: 7.3018, lon: 81.6747 },
  { id: "trincomalee", name: "Trincomalee", type: "district", province: "Eastern", lat: 8.5874, lon: 81.2152 },
  // North Western
  { id: "kurunegala", name: "Kurunegala", type: "district", province: "North Western", lat: 7.4863, lon: 80.3647 },
  { id: "puttalam", name: "Puttalam", type: "district", province: "North Western", lat: 8.0362, lon: 79.8283 },
  // North Central
  { id: "anuradhapura", name: "Anuradhapura", type: "district", province: "North Central", lat: 8.3114, lon: 80.4037 },
  { id: "polonnaruwa", name: "Polonnaruwa", type: "district", province: "North Central", lat: 7.9403, lon: 81.0188 },
  // Uva
  { id: "badulla", name: "Badulla", type: "district", province: "Uva", lat: 6.9934, lon: 81.055 },
  { id: "monaragala", name: "Monaragala", type: "district", province: "Uva", lat: 6.8728, lon: 81.3507 },
  // Sabaragamuwa
  { id: "ratnapura", name: "Ratnapura", type: "district", province: "Sabaragamuwa", lat: 6.6828, lon: 80.3992 },
  { id: "kegalle", name: "Kegalle", type: "district", province: "Sabaragamuwa", lat: 7.2513, lon: 80.3464 },

  // Tourist spots
  { id: "sigiriya", name: "Sigiriya", type: "tourist", province: "Central", lat: 7.957, lon: 80.7603 },
  { id: "dambulla", name: "Dambulla", type: "tourist", province: "Central", lat: 7.8742, lon: 80.6511 },
  { id: "ella", name: "Ella", type: "tourist", province: "Uva", lat: 6.8667, lon: 81.0466 },
  { id: "horton-plains", name: "Horton Plains", type: "tourist", province: "Central", lat: 6.8022, lon: 80.8075 },
  { id: "sri-pada", name: "Sri Pada (Adam's Peak)", type: "tourist", province: "Sabaragamuwa", lat: 6.8096, lon: 80.4994 },
  { id: "mirissa", name: "Mirissa", type: "tourist", province: "Southern", lat: 5.9483, lon: 80.4716 },
  { id: "hikkaduwa", name: "Hikkaduwa", type: "tourist", province: "Southern", lat: 6.1395, lon: 80.1063 },
  { id: "bentota", name: "Bentota", type: "tourist", province: "Southern", lat: 6.421, lon: 79.998 },
  { id: "yala", name: "Yala National Park", type: "tourist", province: "Southern", lat: 6.3728, lon: 81.5216 },
  { id: "arugam-bay", name: "Arugam Bay", type: "tourist", province: "Eastern", lat: 6.84, lon: 81.836 },
  { id: "pasikudah", name: "Pasikudah", type: "tourist", province: "Eastern", lat: 7.929, lon: 81.561 },
];
