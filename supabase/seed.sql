-- SkyGuard Voice: demo data. Run once, after migrations/0001_init.sql, on an empty database.
-- Mirrors the in-memory seed in src/lib/localDb.js (same ids), with timestamps relative to now().

do $$
begin
  if exists (select 1 from stations) then
    raise exception 'Seed data already present: supabase/seed.sql only runs on an empty database.';
  end if;
end;
$$;

begin;

insert into stations (id, code, name, district, latitude, longitude, caretaker_name, caretaker_contact, language, status) values
  ('stn-rat', 'RAT-01', 'Ratnagiri Coast',  'Ratnagiri, Maharashtra',   16.9902, 73.312,  'Ramesh Sawant',       '+91 98204 11201', 'marathi', 'watch'),
  ('stn-pun', 'PUN-02', 'Pune Hills',       'Pune, Maharashtra',        18.5204, 73.8567, 'Sunita Kulkarni',     '+91 98221 33410', 'marathi', 'normal'),
  ('stn-che', 'CHE-03', 'Chennai Coastal',  'Chennai, Tamil Nadu',      13.0827, 80.2707, 'Karthik Subramanian', '+91 98401 77812', 'tamil',   'alert'),
  ('stn-thj', 'THJ-04', 'Thanjavur Delta',  'Thanjavur, Tamil Nadu',    10.787,  79.1378, 'Lakshmi Narayanan',   '+91 94431 55209', 'tamil',   'normal'),
  ('stn-var', 'VAR-05', 'Varanasi Plains',  'Varanasi, Uttar Pradesh',  25.3176, 82.9739, 'Rajesh Tiwari',       '+91 94152 66104', 'hindi',   'maintenance'),
  ('stn-shm', 'SHM-06', 'Shimla Ridge',     'Shimla, Himachal Pradesh', 31.1048, 77.1734, 'Deepak Thakur',       '+91 98160 44982', 'hindi',   'normal'),
  ('stn-bhj', 'BHJ-07', 'Bhuj Arid',        'Kachchh, Gujarat',         23.242,  69.6669, 'Harish Jadeja',       '+91 98250 91234', 'english', 'normal'),
  ('stn-dib', 'DIB-08', 'Dibrugarh Valley', 'Dibrugarh, Assam',         27.4728, 94.912,  'Bikash Gogoi',        '+91 94350 28910', 'english', 'normal');

-- 36 hourly readings per station: a smooth daily wave around each station's normal values.
insert into readings (id, station_id, station_code, "timestamp", temperature, pressure, humidity, rainfall, anomaly_flag, sensor_status)
select
  'rd-' || p.id || '-' || (36 - i),
  p.id,
  p.code,
  now() - make_interval(hours => i),
  round((p.temp + sin(i * 0.45) * 1.4)::numeric, 1),
  round((p.press + cos(i * 0.35) * 0.9)::numeric, 1),
  round(least(99, greatest(20, p.hum + sin(i * 0.45) * 3.5))::numeric, 1),
  round(greatest(0, p.rain + case when i % 6 = 0 then 0.6 else 0 end)::numeric, 1),
  false,
  'ok'
from (values
  ('stn-rat', 'RAT-01', 29.4, 1006.2, 78, 0.4),
  ('stn-pun', 'PUN-02', 26.8, 1009.5, 62, 0.0),
  ('stn-che', 'CHE-03', 31.2, 1004.8, 84, 2.1),
  ('stn-thj', 'THJ-04', 30.5, 1006.1, 76, 0.8),
  ('stn-var', 'VAR-05', 32.1, 1008.0, 54, 0.0),
  ('stn-shm', 'SHM-06', 16.4, 1014.2, 58, 0.2),
  ('stn-bhj', 'BHJ-07', 35.6, 1007.4, 34, 0.0),
  ('stn-dib', 'DIB-08', 25.9, 1009.1, 86, 1.5)
) as p (id, code, temp, press, hum, rain)
cross join generate_series(0, 35) as i;

-- The three latest readings that the demo anomalies point at.
update readings set pressure = 998.4, rainfall = 14.2, anomaly_flag = true, sensor_status = 'suspect' where id = 'rd-stn-rat-36';
update readings set pressure = 995.8, rainfall = 28.5, humidity = 96.0, anomaly_flag = true, sensor_status = 'ok' where id = 'rd-stn-che-36';
update readings set temperature = 54.8, anomaly_flag = true, sensor_status = 'quarantined' where id = 'rd-stn-var-36';

insert into anomalies (id, station_id, station_code, station_name, reading_id, detected_at, parameter, value, baseline, z_score, anomaly_type, ml_score, severity, status, neighbor_note, note) values
  ('anom-1', 'stn-rat', 'RAT-01', 'Ratnagiri Coast', 'rd-stn-rat-36', now(), 'pressure', 998.4, 1006.2, -4.1, 'spike_drop', 0.89, 'high', 'open',
   '1 nearby station within 600 km averaged 1009.4 hPa (-11.0 against this site).', 'Awaiting caretaker voice verification.'),
  ('anom-2', 'stn-che', 'CHE-03', 'Chennai Coastal', 'rd-stn-che-36', now(), 'pressure', 995.8, 1004.8, -4.6, 'spike_drop', 0.93, 'high', 'confirmed_weather',
   '1 nearby station within 600 km averaged 1005.9 hPa (-10.1 against this site).', 'Caretaker confirmed heavy rain and gusty wind.'),
  ('anom-3', 'stn-var', 'VAR-05', 'Varanasi Plains', 'rd-stn-var-36', now(), 'temperature', 54.8, 32.1, 6.2, 'spike_drop', 0.96, 'high', 'confirmed_fault',
   'No neighbouring station within 600 km to compare against.', 'Caretaker reported damaged thermistor shield.');

insert into incidents (id, reference, station_id, station_code, station_name, anomaly_id, detected_at, category, status, title, description, evidence_text, confidence, language, input_mode, keywords, assigned_to, timeline) values
  ('inc-1', 'INC-2041', 'stn-che', 'CHE-03', 'Chennai Coastal', 'anom-2', now() - interval '2 hours', 'weather', 'open',
   'Pressure anomaly confirmed on the ground · CHE-03',
   'Weather evidence recorded. Officer review required before any public advisory.',
   'மழை மற்றும் பலத்த காற்று உள்ளது (Heavy rain and strong wind observed)', 0.91, 'tamil', 'voice',
   array['மழை', 'காற்று'], 'Meera Krishnan',
   array['20:05 · Anomaly detected at CHE-03 (Pressure 995.8 hPa)', '20:08 · Voice call placed in Tamil', '20:09 · Caretaker replied by speech · confidence 91%']),
  ('inc-2', 'INC-2042', 'stn-var', 'VAR-05', 'Varanasi Plains', 'anom-3', now() - interval '4 hours', 'fault', 'open',
   'Temperature fault suspected · VAR-05',
   'Possible equipment fault. Linked maintenance ticket TKT-1082 created.',
   'temperature sensor kharab hai, baarish nahi hui', 0.87, 'hindi', 'voice',
   array['sensor', 'kharab'], 'Vikram Patel',
   array['18:10 · Anomaly detected at VAR-05 (Temperature 54.8 °C)', '18:14 · Voice call placed in Hindi', '18:15 · Caretaker reported sensor fault · confidence 87%']);

insert into tickets (id, reference, station_id, station_code, station_name, incident_id, issue, title, priority, status, assigned_to, resolution_notes, opened_at) values
  ('tkt-1', 'TKT-1082', 'stn-var', 'VAR-05', 'Varanasi Plains', 'inc-2', 'sensor',
   'Sensor fault or loose wiring — VAR-05 Varanasi Plains', 'high', 'open', 'Vikram Patel', '', now() - interval '3.5 hours');

insert into call_logs (id, station_id, station_code, station_name, anomaly_id, incident_id, language, status, attempts, outcome, confidence, duration_seconds, prompt_text, transcript_text, turns, started_at) values
  ('call-1', 'stn-che', 'CHE-03', 'Chennai Coastal', 'anom-2', 'inc-1', 'tamil', 'completed', 1, 'weather', 0.91, 28,
   'வணக்கம் Karthik அவர்களே, Chennai Coastal நிலையத்திலிருந்து பேசுகிறோம். இன்று காற்றழுத்தம் 995.8 millibar பதிவாகியுள்ளது, வழக்கமான சராசரி 1005 ஆகும். உங்கள் பகுதியில் மழை அல்லது பலத்த காற்று உள்ளதா?',
   'மழை மற்றும் பலத்த காற்று உள்ளது (Heavy rain and strong wind observed)',
   array['20:08 · Dialling Karthik Subramanian at +91 98401 77812', '20:08 · Prompt (Tamil): வணக்கம் Karthik அவர்களே, Chennai Coastal நிலையத்திலிருந்து...', '20:09 · Caretaker: மழை மற்றும் பலத்த காற்று உள்ளது'],
   now() - interval '2 hours'),
  ('call-2', 'stn-var', 'VAR-05', 'Varanasi Plains', 'anom-3', 'inc-2', 'hindi', 'completed', 1, 'fault', 0.87, 24,
   'Namaskar Rajesh ji, Varanasi Plains station se bol rahe hain. Aaj subah temperature 54.8 degree Celsius record hua, jabki usual average 32 hai. Kya aap bata sakte hain, aapke yahan baarish ya tez hawa hui hai?',
   'temperature sensor kharab hai, baarish nahi hui',
   array['18:14 · Dialling Rajesh Tiwari at +91 94152 66104', '18:14 · Prompt (Hindi): Namaskar Rajesh ji, Varanasi Plains station se bol rahe hain...', '18:15 · Caretaker: temperature sensor kharab hai, baarish nahi hui'],
   now() - interval '4 hours');

insert into transcripts (id, call_id, incident_id, station_id, language, text, confidence, keywords, extracted_facts, created_date) values
  ('tr-1', 'call-1', 'inc-1', 'stn-che', 'tamil', 'மழை மற்றும் பலத்த காற்று உள்ளது', 0.91, array['மழை', 'காற்று'],
   '{"observedWeather": "Rain & strong winds reported", "equipmentStatus": "Nominal / not reported", "powerStatus": "Nominal", "negationsDetected": []}',
   now() - interval '2 hours'),
  ('tr-2', 'call-2', 'inc-2', 'stn-var', 'hindi', 'temperature sensor kharab hai, baarish nahi hui', 0.87, array['sensor', 'kharab', 'baarish nahi hui'],
   '{"observedWeather": "No rain or storm (negated)", "equipmentStatus": "Sensor or housing malfunction", "powerStatus": "Nominal", "negationsDetected": ["baarish nahi hui"]}',
   now() - interval '4 hours');

insert into settings (id, updated_at) values ('cfg-default', now() - interval '5 hours');

insert into audit_log (id, "timestamp", actor, action, target, detail) values
  ('aud-1', now() - interval '4 hours',     'System Detector', 'ANOMALY_FLAGGED',         'VAR-05 · rd-stn-var-36', 'Temperature 54.8°C flagged (z=6.2, ML=0.96). Station marked Watch.'),
  ('aud-2', now() - interval '3.9 hours',   'Voice Pipeline',  'READING_QUARANTINED',     'VAR-05 · INC-2042', 'Caretaker reported sensor fault (87% confidence). Raw reading preserved and marked quarantined; TKT-1082 created.'),
  ('aud-3', now() - interval '2 hours',     'Voice Pipeline',  'WEATHER_EVIDENCE_LOGGED', 'CHE-03 · INC-2041', 'Caretaker confirmed heavy rain & strong wind in Tamil (91% confidence). Awaiting officer confirmation.');

-- The seed used INC-2041/2042 and TKT-1082 explicitly; new records continue after them.
select setval('incident_ref_seq', 2042);
select setval('ticket_ref_seq', 1082);

commit;
