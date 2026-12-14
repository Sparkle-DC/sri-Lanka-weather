// English, Sinhala and Tamil. Every language must have the same keys (checked by the tests).
const TEXT = {
  en: {
    site: "Sri Lanka Weather", loading: "Loading…", search: "Search a city or place", locate: "Use my location",
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], today: "Today", now: "Now", day: "Day",
    latest: "Latest", pause: "Pause news", home: "Home", all: "All places", browse: "All places by province",
    province: "{0} Province", feels: "Feels like", humidity: "Humidity", wind: "Wind", uv: "UV today", kmh: "km/h", mm: "mm",
    hours24: "Next 24 hours", nextDays: "Next {0} days", chance: "chance of rain", updated: "Updated {0} (Sri Lanka time)",
    old: "This forecast may be out of date.",
    waitTitle: "Getting the latest weather", waitText: "This page updates by itself.",
    failTitle: "Could not load the forecast", failText: "Please check your connection.", retry: "Try again",
    none: "No place found", finding: "Finding you…", noGeo: "Could not get your location. Please search instead.",
    outside: "You seem to be outside Sri Lanka. Please search for a place.",
    official: "For official forecasts and warnings:", metdept: "Department of Meteorology", source: "Data:", adapted: "reformatted",
    dry: "Mostly dry across the island.", wetAll: "Rain likely across the island.", wetMost: "Rain likely in most provinces.",
    wetOne: "Rain likely in {0} Province.", wetSome: "Rain likely in {0} provinces.", range: "Highs from {0}° to {1}°.",
    nNow: "{0} now: {1}°, {2}", nRain: "Rain likely in the next 6 hours: {0}", nNoRain: "Rain is unlikely in the main cities for the next 6 hours",
    nStorm: "Thunderstorms possible today: {0}", nWarm: "Warmest now: {0} {1}°. Coolest: {2} {3}°", nTomorrow: "Tomorrow: {0}",
    and: " and ",
    sky: { clear: "Clear sky", mostlyClear: "Mostly clear", partly: "Partly cloudy", overcast: "Cloudy", fog: "Fog", drizzle: "Drizzle", lightRain: "Light rain", rain: "Rain", heavyRain: "Heavy rain", lightShowers: "Light showers", showers: "Showers", heavyShowers: "Heavy showers", thunder: "Thunderstorm", unknown: "Unknown" },
  },
  si: {
    site: "ශ්‍රී ලංකා කාලගුණය", loading: "පූරණය වෙමින්…", search: "නගරයක් හෝ ස්ථානයක් සොයන්න", locate: "මගේ ස්ථානය යොදන්න",
    days: ["ඉරිදා", "සඳුදා", "අඟහ", "බදාදා", "බ්‍රහස්", "සිකු", "සෙන"], today: "අද", now: "දැන්", day: "දිනය",
    latest: "නවතම", pause: "පුවත් නවත්වන්න", home: "මුල් පිටුව", all: "සියලු ස්ථාන", browse: "පළාත් අනුව සියලු ස්ථාන",
    province: "{0} පළාත", feels: "දැනෙන උණුසුම", humidity: "ආර්ද්‍රතාව", wind: "සුළඟ", uv: "අද UV", kmh: "km/h", mm: "mm",
    hours24: "ඉදිරි පැය 24", nextDays: "ඉදිරි දින {0}", chance: "වැසි ඇතිවීමේ සම්භාවිතාව", updated: "යාවත්කාලීන කළේ {0} (ශ්‍රී ලංකා වේලාව)",
    old: "මෙම අනාවැකිය යල් පැන ගොස් තිබිය හැක.",
    waitTitle: "නවතම කාලගුණය ලබා ගනිමින්", waitText: "මෙම පිටුව ස්වයංක්‍රීයව යාවත්කාලීන වේ.",
    failTitle: "අනාවැකිය පූරණය කළ නොහැකි විය", failText: "ඔබගේ අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න.", retry: "නැවත උත්සාහ කරන්න",
    none: "ස්ථානයක් හමු නොවීය", finding: "ඔබ සිටින ස්ථානය සොයමින්…", noGeo: "ඔබගේ ස්ථානය ලබා ගත නොහැකි විය. කරුණාකර සොයන්න.",
    outside: "ඔබ ශ්‍රී ලංකාවෙන් පිටත සිටින බව පෙනේ. කරුණාකර ස්ථානයක් සොයන්න.",
    official: "නිල අනාවැකි සහ අනතුරු ඇඟවීම්:", metdept: "කාලගුණ විද්‍යා දෙපාර්තමේන්තුව", source: "දත්ත:", adapted: "නැවත සකසන ලද",
    dry: "දිවයින පුරා බොහෝ දුරට වැසි රහිතයි.", wetAll: "දිවයින පුරා වැසි අපේක්ෂිතයි.", wetMost: "පළාත් බොහොමයක වැසි අපේක්ෂිතයි.",
    wetOne: "{0} පළාතේ වැසි අපේක්ෂිතයි.", wetSome: "{0} පළාත්වල වැසි අපේක්ෂිතයි.", range: "උපරිම උෂ්ණත්වය {0}° – {1}°.",
    nNow: "{0} දැන්: {1}°, {2}", nRain: "ඉදිරි පැය 6 තුළ වැසි අපේක්ෂිතයි: {0}", nNoRain: "ඉදිරි පැය 6 තුළ ප්‍රධාන නගරවල වැසි ඇතිවීමේ ඉඩකඩ අඩුයි",
    nStorm: "අද ගිගුරුම් සහිත වැසි ඇති විය හැක: {0}", nWarm: "දැන් උණුසුම්ම ස්ථානය: {0} {1}°. සිසිල්ම ස්ථානය: {2} {3}°", nTomorrow: "හෙට: {0}",
    and: " සහ ",
    sky: { clear: "පැහැදිලි අහස", mostlyClear: "බොහෝ දුරට පැහැදිලි", partly: "තරමක් වලාකුළු සහිතයි", overcast: "වලාකුළු සහිතයි", fog: "මීදුම", drizzle: "පොද වැසි", lightRain: "සැහැල්ලු වැසි", rain: "වැසි", heavyRain: "තද වැසි", lightShowers: "සුළු වැසි", showers: "විටින් විට වැසි", heavyShowers: "විටින් විට තද වැසි", thunder: "ගිගුරුම් සහිත වැසි", unknown: "නොදනී" },
  },
  ta: {
    site: "இலங்கை வானிலை", loading: "ஏற்றப்படுகிறது…", search: "இடத்தைத் தேடுங்கள்", locate: "எனது இருப்பிடத்தைப் பயன்படுத்து",
    days: ["ஞாயி", "திங்", "செவ்", "புத", "வியா", "வெள்", "சனி"], today: "இன்று", now: "இப்போது", day: "நாள்",
    latest: "அண்மை", pause: "செய்திகளை நிறுத்து", home: "முகப்பு", all: "எல்லா இடங்களும்", browse: "மாகாண வாரியாக எல்லா இடங்களும்",
    province: "{0} மாகாணம்", feels: "உணரும் வெப்பம்", humidity: "ஈரப்பதன்", wind: "காற்று", uv: "இன்று UV", kmh: "km/h", mm: "mm",
    hours24: "அடுத்த 24 மணிநேரம்", nextDays: "அடுத்த {0} நாட்கள்", chance: "மழைக்கான வாய்ப்பு", updated: "புதுப்பிக்கப்பட்டது {0} (இலங்கை நேரம்)",
    old: "இந்த முன்னறிவிப்பு பழையதாக இருக்கலாம்.",
    waitTitle: "அண்மைய வானிலை பெறப்படுகிறது", waitText: "இந்தப் பக்கம் தானாகவே புதுப்பிக்கப்படும்.",
    failTitle: "முன்னறிவிப்பை ஏற்ற முடியவில்லை", failText: "உங்கள் இணைய இணைப்பைச் சரிபார்க்கவும்.", retry: "மீண்டும் முயற்சிக்கவும்",
    none: "இடம் கிடைக்கவில்லை", finding: "உங்கள் இருப்பிடம் தேடப்படுகிறது…", noGeo: "உங்கள் இருப்பிடத்தைப் பெற முடியவில்லை. தயவுசெய்து தேடுங்கள்.",
    outside: "நீங்கள் இலங்கைக்கு வெளியே இருப்பதாகத் தெரிகிறது. ஓர் இடத்தைத் தேடுங்கள்.",
    official: "அதிகாரபூர்வ முன்னறிவிப்புகளும் எச்சரிக்கைகளும்:", metdept: "வளிமண்டலவியல் திணைக்களம்", source: "தரவு:", adapted: "மறுவடிவமைக்கப்பட்டது",
    dry: "நாடு முழுவதும் பெரும்பாலும் மழையற்ற வானிலை.", wetAll: "நாடு முழுவதும் மழைக்கு வாய்ப்பு உள்ளது.", wetMost: "பெரும்பாலான மாகாணங்களில் மழைக்கு வாய்ப்பு உள்ளது.",
    wetOne: "{0} மாகாணத்தில் மழைக்கு வாய்ப்பு உள்ளது.", wetSome: "{0} மாகாணங்களில் மழைக்கு வாய்ப்பு உள்ளது.", range: "அதிகபட்ச வெப்பநிலை {0}° – {1}°.",
    nNow: "{0} இப்போது: {1}°, {2}", nRain: "அடுத்த 6 மணிநேரத்தில் மழைக்கு வாய்ப்பு: {0}", nNoRain: "அடுத்த 6 மணிநேரத்தில் முக்கிய நகரங்களில் மழைக்கு வாய்ப்பு குறைவு",
    nStorm: "இன்று இடியுடன் கூடிய மழை பெய்யக்கூடும்: {0}", nWarm: "இப்போது அதிக வெப்பம்: {0} {1}°. குறைந்த வெப்பம்: {2} {3}°", nTomorrow: "நாளை: {0}",
    and: " மற்றும் ",
    sky: { clear: "தெளிவான வானம்", mostlyClear: "பெரும்பாலும் தெளிவு", partly: "ஓரளவு மேகமூட்டம்", overcast: "மேகமூட்டம்", fog: "மூடுபனி", drizzle: "தூறல்", lightRain: "லேசான மழை", rain: "மழை", heavyRain: "கனமழை", lightShowers: "லேசான மழை", showers: "அவ்வப்போது மழை", heavyShowers: "அவ்வப்போது கனமழை", thunder: "இடியுடன் கூடிய மழை", unknown: "தெரியவில்லை" },
  },
};

// [Sinhala, Tamil]
const PLACES = {
  colombo: ["කොළඹ", "கொழும்பு"], gampaha: ["ගම්පහ", "கம்பஹா"], kalutara: ["කළුතර", "களுத்துறை"],
  kandy: ["මහනුවර", "கண்டி"], matale: ["මාතලේ", "மாத்தளை"], "nuwara-eliya": ["නුවරඑළිය", "நுவரெலியா"],
  galle: ["ගාල්ල", "காலி"], matara: ["මාතර", "மாத்தறை"], hambantota: ["හම්බන්තොට", "அம்பாந்தோட்டை"],
  jaffna: ["යාපනය", "யாழ்ப்பாணம்"], kilinochchi: ["කිලිනොච්චිය", "கிளிநொச்சி"], mannar: ["මන්නාරම", "மன்னார்"],
  vavuniya: ["වවුනියාව", "வவுனியா"], mullaitivu: ["මුලතිව්", "முல்லைத்தீவு"],
  batticaloa: ["මඩකලපුව", "மட்டக்களப்பு"], ampara: ["අම්පාර", "அம்பாறை"], trincomalee: ["ත්‍රිකුණාමලය", "திருகோணமலை"],
  kurunegala: ["කුරුණෑගල", "குருநாகல்"], puttalam: ["පුත්තලම", "புத்தளம்"],
  anuradhapura: ["අනුරාධපුරය", "அனுராதபுரம்"], polonnaruwa: ["පොළොන්නරුව", "பொலன்னறுவை"],
  badulla: ["බදුල්ල", "பதுளை"], monaragala: ["මොණරාගල", "மொனராகலை"], ratnapura: ["රත්නපුරය", "இரத்தினபுரி"], kegalle: ["කෑගල්ල", "கேகாலை"],
  sigiriya: ["සීගිරිය", "சிகிரியா"], dambulla: ["දඹුල්ල", "தம்புள்ளை"], ella: ["ඇල්ල", "எல்ல"],
  "horton-plains": ["හෝර්ටන් තැන්න", "ஹோர்டன் சமவெளி"], "sri-pada": ["ශ්‍රී පාදය", "சிவனொளிபாத மலை"],
  mirissa: ["මිරිස්ස", "மிரிஸ்ஸ"], hikkaduwa: ["හික්කඩුව", "ஹிக்கடுவை"], bentota: ["බෙන්තොට", "பெந்தோட்டை"],
  yala: ["යාල ජාතික වනෝද්‍යානය", "யால தேசிய பூங்கா"], "arugam-bay": ["ආරුගම්බේ", "அறுகம் குடா"], pasikudah: ["පාසිකුඩා", "பாசிக்குடா"],
};
const PROVINCES = {
  Western: ["බස්නාහිර", "மேல்"], Central: ["මධ්‍යම", "மத்திய"], Southern: ["දකුණු", "தென்"], Northern: ["උතුරු", "வட"],
  Eastern: ["නැගෙනහිර", "கிழக்கு"], "North Western": ["වයඹ", "வடமேல்"], "North Central": ["උතුරු මැද", "வடமத்திய"],
  Uva: ["ඌව", "ஊவா"], Sabaragamuwa: ["සබරගමුව", "சப்ரகமுவ"],
};

export const LANGS = Object.keys(TEXT);
export const _all = { TEXT, PLACES, PROVINCES }; // for the tests

export function translator(lang) {
  const dict = TEXT[lang] || TEXT.en;
  const n = LANGS.indexOf(lang) - 1; // -1 for English
  const t = (key, ...args) => dict[key].replace(/\{(\d)\}/g, (_, i) => args[i]);
  t.lang = lang;
  t.days = dict.days;
  t.sky = (key) => dict.sky[key];
  t.place = (loc) => PLACES[loc.id]?.[n] || loc.name;
  t.province = (name) => PROVINCES[name]?.[n] || name;
  t.list = (items) => (items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + dict.and + items.at(-1));
  return t;
}
// Every spelling of a place, so search works in any language.
export const spellings = (loc) => [loc.name, ...(PLACES[loc.id] || [])];

// Saved choice first, then the browser's own language, then English.
export function pickLang(saved, preferred = []) {
  if (LANGS.includes(saved)) return saved;
  return preferred.map((l) => l.slice(0, 2).toLowerCase()).find((l) => LANGS.includes(l)) || "en";
}
