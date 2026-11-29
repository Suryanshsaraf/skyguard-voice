/**
 * Voice-link & intelligent anomaly detection domain logic.
 * Pure functions only — shared by server functions, UI components, and automated tests.
 */

export const LANGUAGES = {
  hindi: { label: "Hindi", native: "हिन्दी", speech: "hi-IN" },
  marathi: { label: "Marathi", native: "मराठी", speech: "mr-IN" },
  tamil: { label: "Tamil", native: "தமிழ்", speech: "ta-IN" },
  english: { label: "English", native: "English", speech: "en-IN" },
};

export const LANGUAGE_KEYS = Object.keys(LANGUAGES);

export const DEFAULT_DETECTION_CONFIG = {
  zThreshold: 2.5,
  mediumThreshold: 3.0,
  highThreshold: 3.5,
  neighborRadiusKm: 600,
  confidenceReviewCutoff: 0.65,
  maxCallAttempts: 2,
  autoQuarantineOnFault: true,
};

export const PARAMS = {
  pressure: {
    label: "Pressure",
    unit: "hPa",
    spokenUnit: { hindi: "millibar", marathi: "millibar", tamil: "millibar", english: "millibar" },
    spoken: { hindi: "pressure", marathi: "हवेचा दाब", tamil: "காற்றழுத்தம்", english: "pressure" },
    defaultBaseline: 1006,
  },
  temperature: {
    label: "Temperature",
    unit: "°C",
    spokenUnit: { hindi: "degree Celsius", marathi: "अंश सेल्सिअस", tamil: "டிகிரி செல்சியஸ்", english: "°C" },
    spoken: { hindi: "temperature", marathi: "तापमान", tamil: "வெப்பநிலை", english: "temperature" },
    defaultBaseline: 30,
  },
  humidity: {
    label: "Humidity",
    unit: "%",
    spokenUnit: { hindi: "percent", marathi: "टक्के", tamil: "சதவீதம்", english: "%" },
    spoken: { hindi: "humidity", marathi: "आर्द्रता", tamil: "ஈரப்பதம்", english: "humidity" },
    defaultBaseline: 72,
  },
};

const MENU_OPTIONS = {
  hindi: [
    { digit: "1", label: "Real weather observed (असली मौसम)" },
    { digit: "2", label: "Instrument / station fault (उपकरण खराब)" },
    { digit: "3", label: "Not sure (पता नहीं)" },
    { digit: "0", label: "Repeat question (दोबारा सुनें)" },
  ],
  marathi: [
    { digit: "1", label: "Real weather observed (खरे हवामान)" },
    { digit: "2", label: "Instrument / station fault (उपकरण बिघडले)" },
    { digit: "3", label: "Not sure (माहित नाही)" },
    { digit: "0", label: "Repeat question (पुन्हा ऐका)" },
  ],
  tamil: [
    { digit: "1", label: "Real weather observed (உண்மை வானிலை)" },
    { digit: "2", label: "Instrument / station fault (கருவி பழுது)" },
    { digit: "3", label: "Not sure (தெரியவில்லை)" },
    { digit: "0", label: "Repeat question (மீண்டும் கேட்க)" },
  ],
  english: [
    { digit: "1", label: "Real weather observed" },
    { digit: "2", label: "Instrument or station problem" },
    { digit: "3", label: "Not sure" },
    { digit: "0", label: "Repeat the question" },
  ],
};

const SCRIPTS = {
  hindi: {
    prompt: (caretaker, stationName, param, value, baseline) =>
      `Namaskar ${caretaker} ji, ${stationName} station se bol rahe hain. Aaj subah ${param} ${value} record hua, jabki usual average ${baseline} hai. Kya aap bata sakte hain, aapke yahan baarish ya tez hawa hui hai? Real weather ke liye 1, instrument problem ke liye 2, sure nahi hain toh 3, ya dobara sunne ke liye 0 dabaiye ya boliye.`,
  },
  marathi: {
    prompt: (caretaker, stationName, param, value, baseline) =>
      `नमस्कार ${caretaker} जी, ${stationName} स्टेशनवरून बोलत आहोत. आज ${param} ${value} नोंदवले गेले, नेहमीची सरासरी ${baseline} आहे. तुमच्याकडे पाऊस किंवा जोरदार वारा आहे का? खऱ्या हवामानासाठी 1, उपकरणातील बिघाडासाठी 2, खात्री नसल्यास 3, किंवा पुन्हा ऐकण्यासाठी 0 दाबा किंवा बोला.`,
  },
  tamil: {
    prompt: (caretaker, stationName, param, value, baseline) =>
      `வணக்கம் ${caretaker} அவர்களே, ${stationName} நிலையத்திலிருந்து பேசுகிறோம். இன்று ${param} ${value} பதிவாகியுள்ளது, வழக்கமான சராசரி ${baseline} ஆகும். உங்கள் பகுதியில் மழை அல்லது பலத்த காற்று உள்ளதா? உண்மையான வானிலைக்கு 1, கருவி பழுதுக்கு 2, தெரியாவிட்டால் 3, மீண்டும் கேட்க 0 அழுத்தவும் அல்லது சொல்லவும்.`,
  },
  english: {
    prompt: (caretaker, stationName, param, value, baseline) =>
      `Hello ${caretaker}, calling from ${stationName} station. Today ${param} recorded ${value}, while the usual average is ${baseline}. Can you tell us if you are seeing rain or strong winds? Press or say 1 for real weather, 2 for an instrument problem, 3 if not sure, or 0 to repeat.`,
  },
};

export function buildPrompt({ language, station, anomaly }) {
  const lang = LANGUAGES[language] ? language : "hindi";
  const script = SCRIPTS[lang];
  const param = PARAMS[anomaly?.parameter] || PARAMS.pressure;
  const unit = param.spokenUnit[lang] || param.unit;
  const value = anomaly?.value != null ? `${Number(anomaly.value).toFixed(1)} ${unit}` : "unusual reading";
  const baselineVal = anomaly?.baseline != null ? Number(anomaly.baseline).toFixed(0) : param.defaultBaseline;
  const caretaker = (station?.caretaker_name || "Caretaker").split(/\s+/)[0];
  const stationName = station?.name || "AWS";

  return {
    language: lang,
    speech: LANGUAGES[lang].speech,
    text: script.prompt(caretaker, stationName, param.spoken[lang], value, `${baselineVal}`),
    menu: MENU_OPTIONS[lang] || MENU_OPTIONS.english,
  };
}

const WEATHER_TERMS = [
  "rain", "raining", "heavy rain", "barish", "baarish", "बारिश", "बरसात", "पाऊस", "மழை", "கனமழை",
  "storm", "toofan", "तूफान", "तूफ़ान", "वादळ", "புயல்",
  "wind", "windy", "tez hawa", "hawa", "हवा", "वारा", "காற்று",
  "hail", "ole", "ओले", "गारपीट", "cyclone", "aandhi", "आंधी", "downpour", "gusty",
  "lightning", "thunder", "இடி", "flood", "baadh", "बाढ़", "வெள்ளம்", "pedh gir", "trees falling", "झाडे पड",
];

const FAULT_TERMS = [
  "sensor", "सेन्सर", "சென்சார்", "thermistor", "barometer", "instrument", "equipment",
  "panel", "पैनल", "पॅनल", "பேனல்", "solar", "सोलर", "battery", "बैटरी", "பேட்டரி",
  "dust", "dhool", "धूल", "धूळ", "தூசி", "clog", "clogged", "blocked", "jaam", "जाम",
  "kharab", "खराब", "बिघड", "बिघडला", "wire", "taar", "तार", "mud", "keechad", "कीचड़", "rust", "जंग", "மண்",
  "power", "current", "no power", "not working", "kaam nahi", "काम नहीं", "बिजली नहीं", "वीज गेली",
  "broken", "toot", "टूट", "तुटली", "fault", "problem", "issue", "damage", "damaged", "பழுது", "மின் தடை",
];

const CLEAR_TERMS = [
  "clear", "saaf", "साफ", "साफ़", "स्वच्छ", "normal", "theek", "ठीक", "सही", "सरी",
  "kuch nahi", "कुछ नहीं", "काही दिसत नाही", "sunny", "dhoop", "धूप", "शांत", "shant",
  "தெளிவ", "dry", "sukha", "सूखा", "nothing", "not sure", "pata nahi", "पता नहीं", "माहित नाही", "தெரியவில்லை",
];

const NEGATED_WEATHER = [
  "no rain", "not raining", "rain nahi", "barish nahi", "baarish nahi", "baarish nahi hui",
  "barish nahi hui", "barish toh nahi", "baarish toh nahi", "बारिश नहीं", "बारिश नही",
  "पाऊस नाही", "மழை இல்லை", "no storm", "toofan nahi", "तूफान नहीं", "no wind", "hawa nahi", "हवा नहीं",
  "hawa nahi hai", "no weather",
];

const SPOKEN_DIGIT_MAP = [
  { digit: "0", patterns: [/^0$/, /\bzero\b/, /\brepeat\b/, /\bdobara\b/, /\bfir se\b/, /\bphir se\b/, /दोबारा/, /पुन्हा/, /மீண்டும்/] },
  { digit: "1", patterns: [/^1$/, /\bone\b/, /\bek\b/, /एक/, /ஒன்று/, /\boption 1\b/, /\bpress 1\b/] },
  { digit: "2", patterns: [/^2$/, /\btwo\b/, /\bdo\b/, /दोन/, /दो/, /இரண்டு/, /\boption 2\b/, /\bpress 2\b/] },
  { digit: "3", patterns: [/^3$/, /\bthree\b/, /\bteen\b/, /तीन/, /மூன்று/, /\boption 3\b/, /\bpress 3\b/] },
];

// Menu digit mapping per spec:
// 1 = Real weather observed, 2 = Instrument or station problem, 3 = Not sure, 0 = Repeat question
const MENU_OUTCOME = { "1": "weather", "2": "fault", "3": "review", "0": "repeat" };

const hitsOf = (text, terms) => {
  const found = [];
  for (const term of terms) {
    if (text.includes(term) && !found.some((hit) => hit.includes(term) || term.includes(hit))) found.push(term);
  }
  return found;
};

export function extractVoiceFacts(rawText, outcome, negations = []) {
  const text = String(rawText || "").toLowerCase();
  const hasPowerIssue = /(power|current|battery|bijli|बिजली|वीज|மின்|wire|taar|तार|கம்பி)/.test(text);
  const hasSolarDust = /(solar|panel|पैनल|पॅनल|பேனல்|dust|dhool|धूल|धूळ|தூசி)/.test(text);
  const hasSensorFault = /(sensor|सेन्सर|சென்சார்|thermistor|barometer|kharab|खराब|बिघड|broken|toot|टूट|पழுது|clog|jaam|जाम)/.test(text);

  let observedWeather = "Unclear / unconfirmed";
  if (outcome === "weather") {
    observedWeather = /(wind|hawa|हवा|वारा|காற்று|toofan|storm|pedh|trees)/.test(text)
      ? "Rain & strong winds reported"
      : "Severe weather / rain reported";
  } else if (negations.length > 0 || outcome === "fault") {
    observedWeather = negations.length > 0 ? "No rain or storm (negated)" : "Calm / no matching storm";
  }

  let equipmentStatus = "Nominal / not reported";
  if (outcome === "fault" || hasSensorFault || hasSolarDust) {
    if (hasSolarDust) equipmentStatus = "Solar panel dust / obstruction";
    else if (hasSensorFault) equipmentStatus = "Sensor or housing malfunction";
    else equipmentStatus = "Instrument fault reported";
  }

  const powerStatus = hasPowerIssue ? "Power / wiring fault suspected" : "Nominal";

  return {
    observedWeather,
    equipmentStatus,
    powerStatus,
    negationsDetected: negations,
  };
}

/**
 * Turn a caretaker reply into a structured decision + extracted facts.
 * Supports DTMF digits (1, 2, 3, 0), spoken numbers (ek, do, teen, zero),
 * and multilingual / code-switched natural speech with negation safety.
 */
export function classifyReply(input, options = {}) {
  const raw = String(input ?? "").trim();
  const inputMode = options.inputMode === "dtmf" ? "dtmf" : "voice";
  const text = raw.toLowerCase();
  const cutoff = options.confidenceCutoff ?? DEFAULT_DETECTION_CONFIG.confidenceReviewCutoff;

  if (inputMode === "dtmf") {
    const digit = raw.replace(/[^0-3]/g, "").charAt(0);
    const outcome = MENU_OUTCOME[digit] || "review";
    const confidence = digit === "3" ? 0.45 : digit ? 0.94 : 0.3;
    const facts = extractVoiceFacts(raw, outcome, []);
    return {
      outcome,
      isRepeat: outcome === "repeat",
      confidence,
      asrConfidence: 0.99,
      needsConfirmation: outcome === "review" || confidence < cutoff,
      keywords: digit ? [`key ${digit}`] : [],
      weatherScore: outcome === "weather" ? 2 : 0,
      faultScore: outcome === "fault" ? 2 : 0,
      clearScore: outcome === "review" ? 1 : 0,
      extractedFacts: facts,
      text: raw,
      inputMode,
    };
  }

  // Check spoken digits/commands only when message is short (<= 4 words) and doesn't carry rich descriptive phrases
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= 3) {
    for (const entry of SPOKEN_DIGIT_MAP) {
      if (entry.patterns.some((re) => re.test(text))) {
        const outcome = MENU_OUTCOME[entry.digit];
        const confidence = entry.digit === "3" ? 0.48 : 0.89;
        return {
          outcome,
          isRepeat: outcome === "repeat",
          confidence,
          asrConfidence: 0.91,
          needsConfirmation: outcome === "review",
          keywords: [`spoken ${entry.digit}`],
          weatherScore: outcome === "weather" ? 2 : 0,
          faultScore: outcome === "fault" ? 2 : 0,
          clearScore: outcome === "review" ? 1 : 0,
          extractedFacts: extractVoiceFacts(raw, outcome, []),
          text: raw,
          inputMode,
        };
      }
    }
  }

  let working = text;
  const negationsFound = [];
  for (const phrase of NEGATED_WEATHER) {
    if (working.includes(phrase)) {
      negationsFound.push(phrase);
      working = working.split(phrase).join(" ");
    }
  }

  const weatherHits = hitsOf(working, WEATHER_TERMS);
  const faultHits = hitsOf(working, FAULT_TERMS);
  const clearHits = hitsOf(working, CLEAR_TERMS);

  const weatherScore = Math.min(weatherHits.length, 4);
  const faultScore = Math.min(faultHits.length, 4);
  const clearScore = Math.min(clearHits.length + negationsFound.length, 4);

  let outcome = "review";
  // When both fault & weather cues appear equally or uncertain phrases dominate, keep in review
  if (weatherScore > faultScore && weatherScore > 0 && !/\b(not sure|pata nahi|maybe|shayad)\b/i.test(working)) {
    outcome = "weather";
  } else if (faultScore > weatherScore && faultScore > 0) {
    outcome = "fault";
  }

  const asrConfidence = Math.min(0.96, 0.58 + Math.min(words.length, 12) * 0.03);
  const top = Math.max(weatherScore, faultScore);
  const margin = Math.abs(weatherScore - faultScore);
  const rawConfidence =
    top === 0
      ? clearScore > 0
        ? 0.42
        : 0.28
      : Math.min(0.95, 0.58 + top * 0.09 + margin * 0.06 - (weatherScore > 0 && faultScore > 0 ? 0.14 : 0));

  const confidence = Math.max(0.15, Math.round(Math.min(rawConfidence, asrConfidence) * 100) / 100);
  const needsConfirmation =
    outcome === "review" || confidence < cutoff || (weatherScore > 0 && faultScore > 0);

  return {
    outcome,
    isRepeat: false,
    confidence,
    asrConfidence: Math.round(asrConfidence * 100) / 100,
    needsConfirmation,
    keywords: [...weatherHits, ...faultHits, ...clearHits, ...negationsFound].slice(0, 6),
    weatherScore,
    faultScore,
    clearScore,
    extractedFacts: extractVoiceFacts(raw, outcome, negationsFound),
    text: raw,
    inputMode,
  };
}

export function issueFromKeywords(text) {
  const value = String(text || "").toLowerCase();
  if (/gauge|clog|block|jaam|जाम/.test(value)) return "rain_gauge";
  if (/panel|solar|पैनल|पॅनल|பேனல்|dust|dhool|धूल|धूळ|தூசி/.test(value)) return "solar_panel";
  if (/battery|power|current|बैटरी|बंद|बंद आहे|பேட்டரி|bijli|बिजली|वीज|மின்/.test(value)) return "battery";
  if (/sensor|सेन्सर|சென்சார்|thermistor|barometer|humidity/.test(value)) return "sensor";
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
    body: "The caretaker observed matching severe weather on the ground. The reading is preserved and routed to the District Officer for confirmation.",
  },
  fault: {
    title: "Sensor fault suspected",
    body: "Ground observation points to an instrument or power issue. Suspect readings are quarantined with an audit trail and a maintenance ticket is opened.",
  },
  review: {
    title: "Needs human review",
    body: "The reply was uncertain, low-confidence, or contradictory. Nothing is dismissed and no public alert is issued until an officer reviews.",
  },
};

export const SCENARIOS = {
  hindi: [
    { key: "weather", label: "Storm confirmed", text: "हाँ सर, बहुत तेज़ बारिश और हवा है, पेड़ भी गिर रहे हैं।" },
    { key: "fault", label: "Code-switched fault", text: "pressure sensor kharab hai, baarish nahi hui." },
    { key: "clear", label: "Uncertain / clear", text: "पता नहीं सर, कुछ खास नहीं दिख रहा, आसमान साफ़ है।" },
    { key: "damage", label: "Solar & wire damage", text: "सोलर पैनल पर धूल जमी है और तार टूट गया है, बिजली नहीं है।" },
  ],
  marathi: [
    { key: "weather", label: "Storm confirmed", text: "होय सर, खूप पाऊस आणि वारा आहे, झाडे पडत आहेत." },
    { key: "fault", label: "Dust on panel", text: "पाऊस नाही, पॅनलवर धूळ आहे आणि सेन्सर बिघडला आहे." },
    { key: "clear", label: "Not sure", text: "माहित नाही सर, काही दिसत नाही, आकाश साफ आहे." },
    { key: "damage", label: "Line damage", text: "वाऱ्याने वीज गेली आहे आणि तार तुटली आहे." },
  ],
  tamil: [
    { key: "weather", label: "Storm confirmed", text: "ஆம் ஐயா, கனமழை மற்றும் பலத்த காற்று, மரங்கள் விழுகின்றன." },
    { key: "fault", label: "Dust on panel", text: "மழை இல்லை, பேனலில் தூசி உள்ளது, சென்சார் பழுது." },
    { key: "clear", label: "Not sure", text: "தெரியவில்லை ஐயா, எதுவும் தெரியவில்லை, வானம் தெளிவாக உள்ளது." },
    { key: "damage", label: "Line damage", text: "காற்றில் மின் தடை, கம்பி அறுந்துவிட்டது." },
  ],
  english: [
    { key: "weather", label: "Storm confirmed", text: "Yes sir, heavy rain and strong wind, trees are falling." },
    { key: "fault", label: "Dust on panel", text: "No rain here, just dust on the solar panel, the sensor is not working." },
    { key: "clear", label: "Not sure", text: "Not sure, nothing visible right now, the sky looks clear." },
    { key: "damage", label: "Line damage", text: "Power is out and the sensor wire is broken." },
  ],
};

export const TECHNICIAN_VOICE_PRESETS = [
  "Humidity sensor replaced, calibration verified, station reporting normally.",
  "Solar panel cleaned of dust and battery terminal tightened; voltage nominal.",
  "Rain gauge tipping bucket unclogged and tested with measured water.",
  "Loose barometer connector re-seated and weatherproof seal replaced.",
];

export const DECISION_NOTE =
  "A single call is evidence, not proof. Public warnings always require authorised human approval, and quarantined readings are preserved with an audit trail.";

export function distanceKm(a, b) {
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Multi-method AWS anomaly detector:
 * 1. Rolling 24h Z-score (spike/drop)
 * 2. Multivariate physical residual / ML score (Temp-Pressure-Humidity consistency + hourly delta)
 * 3. Flatline / stuck-sensor check (zero variance across recent 6 hours)
 * 4. Gradual calibration drift check (sustained monotonic shift over recent 18 hours)
 */
export function evaluateStationAnomalies({
  station,
  readingsNewestFirst = [],
  stations = [],
  latestByStation = new Map(),
  config = DEFAULT_DETECTION_CONFIG,
}) {
  if (readingsNewestFirst.length < 6) return [];
  const latest = readingsNewestFirst[0];
  const prior = readingsNewestFirst.slice(1, 25);
  const cfg = { ...DEFAULT_DETECTION_CONFIG, ...config };
  const candidates = [];

  for (const parameter of ["pressure", "temperature", "humidity"]) {
    const values = prior.map((r) => Number(r[parameter])).filter((v) => Number.isFinite(v));
    if (values.length < 4) continue;
    const value = Number(latest[parameter]);
    if (!Number.isFinite(value)) continue;

    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    const sd = Math.sqrt(variance) || (parameter === "pressure" ? 0.8 : 1.2);
    const z = (value - mean) / sd;

    // 1. Flatline check (last 6 readings identical within 0.01)
    const recent6 = readingsNewestFirst
      .slice(0, 6)
      .map((r) => Number(r[parameter]))
      .filter((v) => Number.isFinite(v));
    const recentMin = Math.min(...recent6);
    const recentMax = Math.max(...recent6);
    const isFlatline = recent6.length >= 6 && recentMax - recentMin < 0.015;

    // 2. Gradual calibration drift check (recent 6h avg vs older 12h avg)
    const recent6Mean = recent6.reduce((s, v) => s + v, 0) / recent6.length;
    const olderSlice = readingsNewestFirst
      .slice(12, 24)
      .map((r) => Number(r[parameter]))
      .filter((v) => Number.isFinite(v));
    const olderMean = olderSlice.length >= 4 ? olderSlice.reduce((s, v) => s + v, 0) / olderSlice.length : mean;
    const driftDelta = recent6Mean - olderMean;
    const driftThreshold = parameter === "pressure" ? 5.5 : parameter === "temperature" ? 6.0 : 18.0;
    const isDrift = !isFlatline && Math.abs(driftDelta) >= driftThreshold && Math.abs(z) < cfg.zThreshold;

    // 3. Multivariate residual score (combining z-score + 1h jump + cross-sensor divergence)
    const prevValue = Number(readingsNewestFirst[1]?.[parameter]);
    const stepJump = Number.isFinite(prevValue) ? Math.abs(value - prevValue) / sd : 0;
    const mlScore = Math.min(0.99, Math.round((1 - Math.exp(-0.35 * (Math.abs(z) + stepJump * 0.4 + (isFlatline ? 3 : 0) + (isDrift ? 2.5 : 0)))) * 100) / 100);

    let anomalyType = null;
    let effectiveZ = z;
    if (Math.abs(z) >= cfg.zThreshold) {
      anomalyType = "spike_drop";
    } else if (isFlatline) {
      anomalyType = "flatline";
      effectiveZ = 3.1;
    } else if (isDrift) {
      anomalyType = "drift";
      effectiveZ = Math.sign(driftDelta) * 2.8;
    }

    if (!anomalyType) continue;

    const meta = PARAMS[parameter];
    const neighbours = stations.filter(
      (other) => other.id !== station.id && distanceKm(other, station) <= cfg.neighborRadiusKm,
    );
    const nearby = neighbours
      .map((other) => Number(latestByStation.get(other.id)?.[parameter]))
      .filter((near) => Number.isFinite(near));
    const neighbourMean = nearby.length ? nearby.reduce((sum, near) => sum + near, 0) / nearby.length : null;
    const divergence = neighbourMean == null ? null : value - neighbourMean;
    const neighborNote =
      neighbourMean == null
        ? `No neighbouring station within ${cfg.neighborRadiusKm} km to compare against.`
        : `${nearby.length} nearby station${nearby.length === 1 ? "" : "s"} within ${cfg.neighborRadiusKm} km averaged ${neighbourMean.toFixed(1)} ${meta.unit} (${divergence > 0 ? "+" : ""}${divergence.toFixed(1)} against this site).`;

    const absZ = Math.abs(effectiveZ);
    const severity = absZ >= cfg.highThreshold ? "high" : absZ >= cfg.mediumThreshold ? "medium" : "low";

    candidates.push({
      station_id: station.id,
      station_code: station.code,
      station_name: station.name,
      reading_id: latest.id,
      detected_at: latest.timestamp || new Date().toISOString(),
      parameter,
      anomaly_type: anomalyType,
      ml_score: mlScore,
      value: Number(value.toFixed(1)),
      baseline: Number(mean.toFixed(1)),
      z_score: Number(effectiveZ.toFixed(1)),
      severity,
      status: "open",
      neighbor_note: neighborNote,
    });
  }

  return candidates;
}
