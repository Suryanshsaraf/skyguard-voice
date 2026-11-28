/**
 * Voice-link domain logic: call scripts, caretaker reply parsing and decision rules.
 * Pure functions only — shared by the server pipeline and the console UI.
 */

export const LANGUAGES = {
  hindi: { label: "Hindi", native: "हिन्दी", speech: "hi-IN" },
  marathi: { label: "Marathi", native: "मराठी", speech: "mr-IN" },
  tamil: { label: "Tamil", native: "தமிழ்", speech: "ta-IN" },
  english: { label: "English", native: "English", speech: "en-IN" },
};

export const LANGUAGE_KEYS = Object.keys(LANGUAGES);

export const PARAMS = {
  pressure: {
    label: "Pressure",
    unit: "hPa",
    spoken: { hindi: "हवा का दबाव", marathi: "हवेचा दाब", tamil: "காற்றழுத்தம்", english: "pressure" },
  },
  temperature: {
    label: "Temperature",
    unit: "°C",
    spoken: { hindi: "तापमान", marathi: "तापमान", tamil: "வெப்பநிலை", english: "temperature" },
  },
  humidity: {
    label: "Humidity",
    unit: "%",
    spoken: { hindi: "नमी", marathi: "आर्द्रता", tamil: "ஈரப்பதம்", english: "humidity" },
  },
};

const SCRIPTS = {
  hindi: {
    prompt: (station, param, value) =>
      `नमस्ते, यह SkyGuard है। आपके स्टेशन ${station.code}, ${station.name} पर ${param} असामान्य है — ${value} दर्ज हुआ। बाहर क्या दिख रहा है? बारिश या तेज़ हवा हो तो 1 दबाइए, मौसम साफ़ हो तो 2, उपकरण खराब लगे तो 3। आप बोलकर भी बता सकते हैं।`,
    menu: [
      { digit: "1", label: "बारिश या तेज़ हवा" },
      { digit: "2", label: "मौसम साफ़ है" },
      { digit: "3", label: "उपकरण खराब है" },
    ],
  },
  marathi: {
    prompt: (station, param, value) =>
      `नमस्कार, हे SkyGuard आहे. तुमच्या स्टेशन ${station.code}, ${station.name} वर ${param} असामान्य आहे — ${value} नोंद झाली. बाहेर काय दिसत आहे? पाऊस किंवा वारा असेल तर 1 दाबा, हवामान ठीक असेल तर 2, उपकरण बिघडले असेल तर 3. तुम्ही बोलूनही सांगू शकता.`,
    menu: [
      { digit: "1", label: "पाऊस किंवा वारा" },
      { digit: "2", label: "हवामान ठीक आहे" },
      { digit: "3", label: "उपकरण बिघडले आहे" },
    ],
  },
  tamil: {
    prompt: (station, param, value) =>
      `வணக்கம், இது SkyGuard. உங்கள் நிலையம் ${station.code}, ${station.name} இல் ${param} அசாதாரணமாக உள்ளது — ${value} பதிவாகியுள்ளது. வெளியே என்ன நடக்கிறது? மழை அல்லது பலத்த காற்று என்றால் 1 அழுத்தவும், வானம் தெளிவாக இருந்தால் 2, கருவி பழுது என்றால் 3. நீங்கள் பேசியும் சொல்லலாம்.`,
    menu: [
      { digit: "1", label: "மழை அல்லது காற்று" },
      { digit: "2", label: "வானம் தெளிவு" },
      { digit: "3", label: "கருவி பழுது" },
    ],
  },
  english: {
    prompt: (station, param, value) =>
      `Hello, this is SkyGuard. Station ${station.code}, ${station.name}, reports unusual ${param} — ${value}. What do you see outside? Press 1 for heavy rain or strong wind, 2 for clear weather, 3 if the equipment looks faulty. You can also just describe it.`,
    menu: [
      { digit: "1", label: "Heavy rain or wind" },
      { digit: "2", label: "Clear weather" },
      { digit: "3", label: "Equipment faulty" },
    ],
  },
};

export function buildPrompt({ language, station, anomaly }) {
  const lang = LANGUAGES[language] ? language : "hindi";
  const script = SCRIPTS[lang];
  const param = PARAMS[anomaly?.parameter] || PARAMS.pressure;
  const value = anomaly?.value != null ? `${Number(anomaly.value).toFixed(1)} ${param.unit}` : "—";
  return {
    language: lang,
    speech: LANGUAGES[lang].speech,
    text: script.prompt(station || { code: "AWS", name: "station" }, param.spoken[lang], value),
    menu: script.menu,
  };
}

const WEATHER_TERMS = [
  "rain", "raining", "barish", "baarish", "बारिश", "बरसात", "पाऊस", "மழை",
  "storm", "toofan", "तूफान", "तूफ़ान", "वादळ", "புயல்",
  "wind", "windy", "hawa", "हवा", "वारा", "காற்று",
  "hail", "ole", "ओले", "गारपीट",
  "lightning", "बिजली गिर", "thunder", "இடி",
  "flood", "baadh", "बाढ़", "வெள்ளம்", "cyclone", "aandhi", "आंधी", "downpour", "gusty",
];

const FAULT_TERMS = [
  "sensor", "सेन्सर", "சென்சார்", "thermistor", "panel", "पैनल", "पॅनल", "பேனல்",
  "solar", "सोलर", "battery", "बैटरी", "பேட்டரி", "dust", "dhool", "धूल", "धूळ", "தூசி",
  "clog", "clogged", "blocked", "jaam", "जाम", "band", "बंद", "kharab", "खराब", "बिघड",
  "wire", "taar", "तार", "mud", "keechad", "कीचड़", "rust", "जंग", "மண்",
  "power", "current", "no power", "not working", "kaam nahi", "काम नहीं", "बिजली नहीं",
  "broken", "toot", "टूट", "fault", "பழுது", "மின்",
];

const CLEAR_TERMS = [
  "clear", "saaf", "साफ", "साफ़", "स्वच्छ", "normal", "theek", "ठीक", "kuch nahi", "कुछ नहीं",
  "sunny", "dhoop", "धूप", "शांत", "shant", "தெளிவ", "dry", "sukha", "सूखा", "nothing",
];

const NEGATED_WEATHER = [
  "no rain", "rain nahi", "barish nahi", "baarish nahi", "बारिश नहीं", "बारिश नही",
  "पाऊस नाही", "மழை இல்லை", "no storm", "toofan nahi", "तूफान नहीं", "no wind", "hawa nahi", "हवा नहीं",
];

const DTMF_OUTCOME = { "1": "weather", "2": "review", "3": "fault" };

const hitsOf = (text, terms) => {
  const found = [];
  for (const term of terms) {
    if (text.includes(term) && !found.some((hit) => hit.includes(term) || term.includes(hit))) found.push(term);
  }
  return found;
};

/**
 * Turn a caretaker reply into a decision. Menu digits are treated as high-confidence
 * answers; free speech is scored on weather / equipment keyword families, with simple
 * negation handling ("barish nahi") and a confidence ceiling that mimics ASR quality.
 */
export function classifyReply(input, options = {}) {
  const raw = String(input ?? "").trim();
  const inputMode = options.inputMode === "dtmf" ? "dtmf" : "voice";
  const text = raw.toLowerCase();

  if (inputMode === "dtmf") {
    const digit = raw.replace(/[^1-3]/g, "").charAt(0);
    const outcome = DTMF_OUTCOME[digit] || "review";
    return {
      outcome,
      confidence: digit ? 0.94 : 0.3,
      keywords: digit ? [`menu ${digit}`] : [],
      weatherScore: outcome === "weather" ? 2 : 0,
      faultScore: outcome === "fault" ? 2 : 0,
      asrConfidence: 0.99,
      text: raw,
      inputMode,
    };
  }

  let working = text;
  let negations = 0;
  for (const phrase of NEGATED_WEATHER) {
    if (working.includes(phrase)) {
      negations += 1;
      working = working.split(phrase).join(" ");
    }
  }

  const weatherHits = hitsOf(working, WEATHER_TERMS);
  const faultHits = hitsOf(working, FAULT_TERMS);
  const clearHits = hitsOf(working, CLEAR_TERMS);

  const weatherScore = Math.min(weatherHits.length, 4);
  const faultScore = Math.min(faultHits.length, 4);
  const clearScore = Math.min(clearHits.length + negations, 4);

  let outcome = "review";
  if (weatherScore > faultScore && weatherScore > 0) outcome = "weather";
  else if (faultScore > weatherScore && faultScore > 0) outcome = "fault";

  const wordCount = raw.split(/\s+/).filter(Boolean).length;
  const asrConfidence = Math.min(0.96, 0.6 + Math.min(wordCount, 12) * 0.028);
  const top = Math.max(weatherScore, faultScore);
  const margin = Math.abs(weatherScore - faultScore);
  const rawConfidence =
    top === 0 ? (clearScore > 0 ? 0.38 : 0.3) : Math.min(0.95, 0.58 + top * 0.09 + margin * 0.05);

  return {
    outcome,
    confidence: Math.round(Math.min(rawConfidence, asrConfidence) * 100) / 100,
    keywords: [...weatherHits, ...faultHits, ...clearHits].slice(0, 5),
    weatherScore,
    faultScore,
    clearScore,
    asrConfidence: Math.round(asrConfidence * 100) / 100,
    text: raw,
    inputMode,
  };
}

export function issueFromKeywords(text) {
  const value = String(text || "").toLowerCase();
  if (/gauge|clog|block|jaam|जाम/.test(value)) return "rain_gauge";
  if (/panel|solar|पैनल|पॅनल|पேனல்|dust|धूल|धूळ|தூசி/.test(value)) return "solar_panel";
  if (/battery|power|current|बैटरी|बंद|बंद आहे|பேட்டரி/.test(value)) return "battery";
  if (/sensor|सेन्सर|சென்சார்|thermistor/.test(value)) return "sensor";
  return "other";
}

export const ISSUE_LABELS = {
  rain_gauge: "Rain gauge",
  sensor: "Sensor",
  solar_panel: "Solar panel",
  battery: "Battery / power",
  telemetry: "Telemetry link",
  other: "Other",
};

export const OUTCOME_COPY = {
  weather: {
    title: "Real weather event",
    body: "The caretaker saw the same thing the instrument did. The reading stands and the district officer is alerted for human confirmation.",
  },
  fault: {
    title: "Sensor fault suspected",
    body: "No matching weather on the ground. The reading is quarantined from analytics and a repair ticket is opened.",
  },
  review: {
    title: "Needs human review",
    body: "The answer was unclear or contradicts the instrument. Nothing is dismissed and no alert is issued until an officer checks it.",
  },
};

export const SCENARIOS = {
  hindi: [
    { key: "weather", label: "Storm confirmed", text: "हाँ सर, बहुत तेज़ बारिश और हवा है, पेड़ भी गिर रहे हैं।" },
    { key: "fault", label: "Dust on panel", text: "नहीं, मौसम ठीक है। पैनल पर धूल जमी है और सेन्सर काम नहीं कर रहा।" },
    { key: "clear", label: "Nothing visible", text: "कुछ नहीं दिख रहा, आसमान साफ़ है।" },
    { key: "damage", label: "Line damage", text: "तेज़ हवा से बिजली गई है और तार टूट गया है।" },
  ],
  marathi: [
    { key: "weather", label: "Storm confirmed", text: "होय सर, खूप पाऊस आणि वारा आहे, झाडे पडत आहेत." },
    { key: "fault", label: "Dust on panel", text: "नाही, हवामान ठीक आहे. पॅनलवर धूळ आहे आणि सेन्सर बिघडला आहे." },
    { key: "clear", label: "Nothing visible", text: "काही दिसत नाही, आकाश साफ आहे." },
    { key: "damage", label: "Line damage", text: "वाऱ्याने वीज गेली आहे आणि तार तुटली आहे." },
  ],
  tamil: [
    { key: "weather", label: "Storm confirmed", text: "ஆம் ஐயா, கனமழை மற்றும் பலத்த காற்று, மரங்கள் விழுகின்றன." },
    { key: "fault", label: "Dust on panel", text: "இல்லை, வானிலை சரி. பேனலில் தூசி உள்ளது, சென்சார் பழுது." },
    { key: "clear", label: "Nothing visible", text: "எதுவும் தெரியவில்லை, வானம் தெளிவாக உள்ளது." },
    { key: "damage", label: "Line damage", text: "காற்றில் மின் தடை, கம்பி அறுந்துவிட்டது." },
  ],
  english: [
    { key: "weather", label: "Storm confirmed", text: "Yes sir, heavy rain and strong wind, trees are falling." },
    { key: "fault", label: "Dust on panel", text: "No weather here, just dust on the solar panel, the sensor is not working." },
    { key: "clear", label: "Nothing visible", text: "Nothing visible, the sky is clear." },
    { key: "damage", label: "Line damage", text: "The wind brought the power line down, the wire is broken." },
  ],
};

export const DECISION_NOTE =
  "A single call is evidence, not proof. Public alerts always wait for officer confirmation, and quarantined readings are kept, never deleted.";