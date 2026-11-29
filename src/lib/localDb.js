const DEMO_USERS = {
  admin: {
    id: "usr-admin",
    email: "admin@skyguard.in",
    full_name: "Aarav Deshmukh",
    role: "admin",
    staff_role: "admin",
  },
  officer: {
    id: "usr-officer",
    email: "officer@skyguard.in",
    full_name: "Meera Krishnan",
    role: "user",
    staff_role: "officer",
  },
  technician: {
    id: "usr-tech",
    email: "tech@skyguard.in",
    full_name: "Vikram Patel",
    role: "user",
    staff_role: "technician",
  },
  caretaker: {
    id: "usr-caretaker",
    email: "caretaker@skyguard.in",
    full_name: "Ramesh Sawant",
    role: "user",
    staff_role: "caretaker",
  },
};

function createSeedState() {
  const now = Date.now();
  const hourMs = 3600 * 1000;

  const stations = [
    {
      id: "stn-rat",
      code: "RAT-01",
      name: "Ratnagiri Coast",
      district: "Ratnagiri, Maharashtra",
      latitude: 16.9902,
      longitude: 73.312,
      caretaker_name: "Ramesh Sawant",
      caretaker_contact: "+91 98204 11201",
      language: "marathi",
      status: "watch",
    },
    {
      id: "stn-pun",
      code: "PUN-02",
      name: "Pune Hills",
      district: "Pune, Maharashtra",
      latitude: 18.5204,
      longitude: 73.8567,
      caretaker_name: "Sunita Kulkarni",
      caretaker_contact: "+91 98221 33410",
      language: "marathi",
      status: "normal",
    },
    {
      id: "stn-che",
      code: "CHE-03",
      name: "Chennai Coastal",
      district: "Chennai, Tamil Nadu",
      latitude: 13.0827,
      longitude: 80.2707,
      caretaker_name: "Karthik Subramanian",
      caretaker_contact: "+91 98401 77812",
      language: "tamil",
      status: "alert",
    },
    {
      id: "stn-thj",
      code: "THJ-04",
      name: "Thanjavur Delta",
      district: "Thanjavur, Tamil Nadu",
      latitude: 10.787,
      longitude: 79.1378,
      caretaker_name: "Lakshmi Narayanan",
      caretaker_contact: "+91 94431 55209",
      language: "tamil",
      status: "normal",
    },
    {
      id: "stn-var",
      code: "VAR-05",
      name: "Varanasi Plains",
      district: "Varanasi, Uttar Pradesh",
      latitude: 25.3176,
      longitude: 82.9739,
      caretaker_name: "Rajesh Tiwari",
      caretaker_contact: "+91 94152 66104",
      language: "hindi",
      status: "maintenance",
    },
    {
      id: "stn-shm",
      code: "SHM-06",
      name: "Shimla Ridge",
      district: "Shimla, Himachal Pradesh",
      latitude: 31.1048,
      longitude: 77.1734,
      caretaker_name: "Deepak Thakur",
      caretaker_contact: "+91 98160 44982",
      language: "hindi",
      status: "normal",
    },
    {
      id: "stn-bhj",
      code: "BHJ-07",
      name: "Bhuj Arid",
      district: "Kachchh, Gujarat",
      latitude: 23.242,
      longitude: 69.6669,
      caretaker_name: "Harish Jadeja",
      caretaker_contact: "+91 98250 91234",
      language: "english",
      status: "normal",
    },
    {
      id: "stn-dib",
      code: "DIB-08",
      name: "Dibrugarh Valley",
      district: "Dibrugarh, Assam",
      latitude: 27.4728,
      longitude: 94.912,
      caretaker_name: "Bikash Gogoi",
      caretaker_contact: "+91 94350 28910",
      language: "english",
      status: "normal",
    },
  ];

  const baseProfiles = {
    "stn-rat": { temp: 29.4, press: 1006.2, hum: 78, rain: 0.4 },
    "stn-pun": { temp: 26.8, press: 1009.5, hum: 62, rain: 0.0 },
    "stn-che": { temp: 31.2, press: 1004.8, hum: 84, rain: 2.1 },
    "stn-thj": { temp: 30.5, press: 1006.1, hum: 76, rain: 0.8 },
    "stn-var": { temp: 32.1, press: 1008.0, hum: 54, rain: 0.0 },
    "stn-shm": { temp: 16.4, press: 1014.2, hum: 58, rain: 0.2 },
    "stn-bhj": { temp: 35.6, press: 1007.4, hum: 34, rain: 0.0 },
    "stn-dib": { temp: 25.9, press: 1009.1, hum: 86, rain: 1.5 },
  };

  const readings = [];
  for (const st of stations) {
    const p = baseProfiles[st.id];
    for (let i = 35; i >= 0; i--) {
      const ts = new Date(now - i * hourMs).toISOString();
      const wave = Math.sin(i * 0.45);
      let temperature = Number((p.temp + wave * 1.4).toFixed(1));
      let pressure = Number((p.press + Math.cos(i * 0.35) * 0.9).toFixed(1));
      let humidity = Number(Math.min(99, Math.max(20, p.hum + wave * 3.5)).toFixed(1));
      let rainfall = Number(Math.max(0, p.rain + (i % 6 === 0 ? 0.6 : 0)).toFixed(1));
      let anomaly_flag = false;
      let sensor_status = "ok";

      if (st.id === "stn-rat" && i === 0) {
        pressure = 998.4;
        rainfall = 14.2;
        anomaly_flag = true;
        sensor_status = "suspect";
      } else if (st.id === "stn-che" && i === 0) {
        pressure = 995.8;
        rainfall = 28.5;
        humidity = 96.0;
        anomaly_flag = true;
        sensor_status = "ok";
      } else if (st.id === "stn-var" && i === 0) {
        temperature = 54.8;
        anomaly_flag = true;
        sensor_status = "quarantined";
      }

      readings.push({
        id: `rd-${st.id}-${36 - i}`,
        station_id: st.id,
        timestamp: ts,
        temperature,
        pressure,
        humidity,
        rainfall,
        anomaly_flag,
        sensor_status,
      });
    }
  }

  const ratLatest = readings.find((r) => r.id === "rd-stn-rat-36");
  const cheLatest = readings.find((r) => r.id === "rd-stn-che-36");
  const varLatest = readings.find((r) => r.id === "rd-stn-var-36");

  const anomalies = [
    {
      id: "anom-1",
      station_id: "stn-rat",
      station_code: "RAT-01",
      station_name: "Ratnagiri Coast",
      reading_id: ratLatest.id,
      detected_at: ratLatest.timestamp,
      parameter: "pressure",
      value: 998.4,
      baseline: 1006.2,
      z_score: -4.1,
      anomaly_type: "spike_drop",
      ml_score: 0.89,
      severity: "high",
      status: "open",
      neighbor_note: "1 nearby station within 600 km averaged 1009.4 hPa (-11.0 against this site).",
      note: "Awaiting caretaker voice verification.",
    },
    {
      id: "anom-2",
      station_id: "stn-che",
      station_code: "CHE-03",
      station_name: "Chennai Coastal",
      reading_id: cheLatest.id,
      detected_at: cheLatest.timestamp,
      parameter: "pressure",
      value: 995.8,
      baseline: 1004.8,
      z_score: -4.6,
      anomaly_type: "spike_drop",
      ml_score: 0.93,
      severity: "high",
      status: "confirmed_weather",
      neighbor_note: "1 nearby station within 600 km averaged 1005.9 hPa (-10.1 against this site).",
      note: "Caretaker confirmed heavy rain and gusty wind.",
    },
    {
      id: "anom-3",
      station_id: "stn-var",
      station_code: "VAR-05",
      station_name: "Varanasi Plains",
      reading_id: varLatest.id,
      detected_at: varLatest.timestamp,
      parameter: "temperature",
      value: 54.8,
      baseline: 32.1,
      z_score: 6.2,
      anomaly_type: "spike_drop",
      ml_score: 0.96,
      severity: "high",
      status: "confirmed_fault",
      neighbor_note: "No neighbouring station within 600 km to compare against.",
      note: "Caretaker reported damaged thermistor shield.",
    },
  ];

  const incidents = [
    {
      id: "inc-1",
      reference: "INC-2041",
      station_id: "stn-che",
      station_code: "CHE-03",
      station_name: "Chennai Coastal",
      anomaly_id: "anom-2",
      detected_at: new Date(now - 2 * hourMs).toISOString(),
      category: "weather",
      status: "open",
      title: "Pressure anomaly confirmed on the ground · CHE-03",
      description: "Weather evidence recorded. Officer review required before any public advisory.",
      evidence_text: "மழை மற்றும் பலத்த காற்று உள்ளது (Heavy rain and strong wind observed)",
      confidence: 0.91,
      language: "tamil",
      input_mode: "voice",
      keywords: ["மழை", "காற்று"],
      assigned_to: "Meera Krishnan",
      timeline: [
        "20:05 · Anomaly detected at CHE-03 (Pressure 995.8 hPa)",
        "20:08 · Voice call placed in Tamil",
        "20:09 · Caretaker replied by speech · confidence 91%",
      ],
    },
    {
      id: "inc-2",
      reference: "INC-2042",
      station_id: "stn-var",
      station_code: "VAR-05",
      station_name: "Varanasi Plains",
      anomaly_id: "anom-3",
      detected_at: new Date(now - 4 * hourMs).toISOString(),
      category: "fault",
      status: "open",
      title: "Temperature fault suspected · VAR-05",
      description: "Possible equipment fault. Linked maintenance ticket TKT-1082 created.",
      evidence_text: "temperature sensor kharab hai, baarish nahi hui",
      confidence: 0.87,
      language: "hindi",
      input_mode: "voice",
      keywords: ["sensor", "kharab"],
      assigned_to: "Vikram Patel",
      timeline: [
        "18:10 · Anomaly detected at VAR-05 (Temperature 54.8 °C)",
        "18:14 · Voice call placed in Hindi",
        "18:15 · Caretaker reported sensor fault · confidence 87%",
      ],
    },
  ];

  const tickets = [
    {
      id: "tkt-1",
      reference: "TKT-1082",
      station_id: "stn-var",
      station_code: "VAR-05",
      station_name: "Varanasi Plains",
      incident_id: "inc-2",
      issue: "sensor_fault",
      title: "Sensor fault or loose wiring — VAR-05 Varanasi Plains",
      priority: "high",
      status: "open",
      assigned_to: "Vikram Patel",
      resolution_notes: "",
      opened_at: new Date(now - 3.5 * hourMs).toISOString(),
    },
  ];

  const calls = [
    {
      id: "call-1",
      station_id: "stn-che",
      station_code: "CHE-03",
      station_name: "Chennai Coastal",
      anomaly_id: "anom-2",
      incident_id: "inc-1",
      language: "tamil",
      status: "completed",
      attempts: 1,
      outcome: "weather",
      confidence: 0.91,
      duration_seconds: 28,
      prompt_text:
        "வணக்கம் Karthik அவர்களே, Chennai Coastal நிலையத்திலிருந்து பேசுகிறோம். இன்று காற்றழுத்தம் 995.8 millibar பதிவாகியுள்ளது, வழக்கமான சராசரி 1005 ஆகும். உங்கள் பகுதியில் மழை அல்லது பலத்த காற்று உள்ளதா?",
      transcript_text: "மழை மற்றும் பலத்த காற்று உள்ளது (Heavy rain and strong wind observed)",
      turns: [
        "20:08 · Dialling Karthik Subramanian at +91 98401 77812",
        "20:08 · Prompt (Tamil): வணக்கம் Karthik அவர்களே, Chennai Coastal நிலையத்திலிருந்து...",
        "20:09 · Caretaker: மழை மற்றும் பலத்த காற்று உள்ளது",
      ],
      started_at: new Date(now - 2 * hourMs).toISOString(),
    },
    {
      id: "call-2",
      station_id: "stn-var",
      station_code: "VAR-05",
      station_name: "Varanasi Plains",
      anomaly_id: "anom-3",
      incident_id: "inc-2",
      language: "hindi",
      status: "completed",
      attempts: 1,
      outcome: "fault",
      confidence: 0.87,
      duration_seconds: 24,
      prompt_text:
        "Namaskar Rajesh ji, Varanasi Plains station se bol rahe hain. Aaj subah temperature 54.8 degree Celsius record hua, jabki usual average 32 hai. Kya aap bata sakte hain, aapke yahan baarish ya tez hawa hui hai?",
      transcript_text: "temperature sensor kharab hai, baarish nahi hui",
      turns: [
        "18:14 · Dialling Rajesh Tiwari at +91 94152 66104",
        "18:14 · Prompt (Hindi): Namaskar Rajesh ji, Varanasi Plains station se bol rahe hain...",
        "18:15 · Caretaker: temperature sensor kharab hai, baarish nahi hui",
      ],
      started_at: new Date(now - 4 * hourMs).toISOString(),
    },
  ];

  const transcripts = [
    {
      id: "tr-1",
      call_id: "call-1",
      incident_id: "inc-1",
      station_id: "stn-che",
      language: "tamil",
      text: "மழை மற்றும் பலத்த காற்று உள்ளது",
      confidence: 0.91,
      keywords: ["மழை", "காற்று"],
      extracted_facts: {
        observedWeather: "Rain & strong winds reported",
        equipmentStatus: "Nominal / not reported",
        powerStatus: "Nominal",
        negationsDetected: [],
      },
      created_date: new Date(now - 2 * hourMs).toISOString(),
    },
    {
      id: "tr-2",
      call_id: "call-2",
      incident_id: "inc-2",
      station_id: "stn-var",
      language: "hindi",
      text: "temperature sensor kharab hai, baarish nahi hui",
      confidence: 0.87,
      keywords: ["sensor", "kharab", "baarish nahi hui"],
      extracted_facts: {
        observedWeather: "No rain or storm (negated)",
        equipmentStatus: "Sensor or housing malfunction",
        powerStatus: "Nominal",
        negationsDetected: ["baarish nahi hui"],
      },
      created_date: new Date(now - 4 * hourMs).toISOString(),
    },
  ];

  const settings = [
    {
      id: "cfg-default",
      zThreshold: 2.5,
      mediumThreshold: 3.0,
      highThreshold: 3.5,
      neighborRadiusKm: 600,
      confidenceReviewCutoff: 0.65,
      maxCallAttempts: 2,
      autoQuarantineOnFault: true,
      updated_at: new Date(now - 5 * hourMs).toISOString(),
    },
  ];

  const auditLogs = [
    {
      id: "aud-1",
      timestamp: new Date(now - 4 * hourMs).toISOString(),
      actor: "System Detector",
      action: "ANOMALY_FLAGGED",
      target: "VAR-05 · rd-stn-var-36",
      detail: "Temperature 54.8°C flagged (z=6.2, ML=0.96). Station marked Watch.",
    },
    {
      id: "aud-2",
      timestamp: new Date(now - 3.9 * hourMs).toISOString(),
      actor: "Voice Pipeline",
      action: "READING_QUARANTINED",
      target: "VAR-05 · INC-2042",
      detail: "Caretaker reported sensor fault (87% confidence). Raw reading preserved and marked quarantined; TKT-1082 created.",
    },
    {
      id: "aud-3",
      timestamp: new Date(now - 2 * hourMs).toISOString(),
      actor: "Voice Pipeline",
      action: "WEATHER_EVIDENCE_LOGGED",
      target: "CHE-03 · INC-2041",
      detail: "Caretaker confirmed heavy rain & strong wind in Tamil (91% confidence). Awaiting officer confirmation.",
    },
  ];

  return {
    Station: stations,
    Reading: readings,
    Anomaly: anomalies,
    Incident: incidents,
    Ticket: tickets,
    CallLog: calls,
    Transcript: transcripts,
    Settings: settings,
    AuditLog: auditLogs,
    User: Object.values(DEMO_USERS),
  };
}

function sortItems(items, sort) {
  if (!sort) return items;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  return [...items].sort((a, b) => {
    const av = a?.[field] ?? "";
    const bv = b?.[field] ?? "";
    if (av < bv) return desc ? 1 : -1;
    if (av > bv) return desc ? -1 : 1;
    return 0;
  });
}

function matchFilter(item, query = {}) {
  return Object.entries(query).every(([k, v]) => item?.[k] === v);
}

function getStore() {
  if (!globalThis.__SKYGUARD_LOCAL_DB__) {
    globalThis.__SKYGUARD_LOCAL_DB__ = createSeedState();
  }
  return globalThis.__SKYGUARD_LOCAL_DB__;
}

function makeEntityApi(name) {
  return {
    async list(opts = {}) {
      const store = getStore();
      const rows = sortItems(store[name] || [], opts.sort);
      const limited = opts.limit ? rows.slice(0, opts.limit) : rows;
      return { items: limited, total: rows.length };
    },
    async filter(query = {}, opts = {}) {
      const store = getStore();
      const rows = sortItems((store[name] || []).filter((item) => matchFilter(item, query)), opts.sort);
      const limited = opts.limit ? rows.slice(0, opts.limit) : rows;
      return { items: limited, total: rows.length };
    },
    async count(query = {}) {
      const store = getStore();
      return (store[name] || []).filter((item) => matchFilter(item, query)).length;
    },
    async get(id) {
      const store = getStore();
      const found = (store[name] || []).find((item) => item.id === id);
      if (!found) throw Object.assign(new Error(`${name} not found`), { status: 404 });
      return found;
    },
    async create(data) {
      const store = getStore();
      store[name] ||= [];
      const record = {
        id: data.id || `${name.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_date: new Date().toISOString(),
        ...data,
      };
      store[name].push(record);
      return record;
    },
    async update(id, patch) {
      const store = getStore();
      const list = store[name] || [];
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) throw Object.assign(new Error(`${name} not found`), { status: 404 });
      list[idx] = { ...list[idx], ...patch };
      return list[idx];
    },
    async updateMany(query = {}, updateDoc = {}) {
      const store = getStore();
      const list = store[name] || [];
      const patch = updateDoc.$set || updateDoc;
      let count = 0;
      for (let i = 0; i < list.length; i++) {
        if (matchFilter(list[i], query)) {
          list[i] = { ...list[i], ...patch };
          count++;
        }
      }
      return { updated: count };
    },
    async delete(id) {
      const store = getStore();
      const list = store[name] || [];
      const idx = list.findIndex((item) => item.id === id);
      if (idx !== -1) list.splice(idx, 1);
      return { deleted: idx !== -1 };
    },
  };
}

const entities = new Proxy(
  {},
  {
    get(_, prop) {
      return makeEntityApi(String(prop));
    },
  },
);

export function getDemoUser(role = "admin") {
  return DEMO_USERS[role] || DEMO_USERS.admin;
}

export function getLocalDb(request) {
  let demoRole = null;
  if (request?.headers) {
    const headerRole = request.headers.get("x-demo-role");
    if (headerRole && DEMO_USERS[headerRole]) demoRole = headerRole;
    if (!demoRole) {
      const cookie = request.headers.get("cookie") || "";
      const m = cookie.match(/skyguard_demo_role=([a-z]+)/);
      if (m && DEMO_USERS[m[1]]) demoRole = m[1];
    }
  }
  const user = demoRole ? DEMO_USERS[demoRole] : null;
  const auth = {
    hasToken: () => Boolean(user),
    isAuthenticated: async () => Boolean(user),
    me: async () => {
      if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401 });
      return user;
    },
    logout: () => {},
    redirectToLogin: () => {},
    setToken: () => {},
  };
  return {
    auth,
    entities,
    asServiceRole: { auth, entities },
    integrations: { Core: { UploadFile: async () => ({ file_url: "" }) } },
  };
}
