-- SkyGuard Voice: database schema (Supabase / Postgres).
-- Run once in Supabase → SQL Editor (or `supabase db push`), then run supabase/seed.sql for demo data.
--
-- Access model: the browser never talks to Supabase. The app server uses the service-role key.
-- Row-Level Security is enabled with no policies, so the public anon key can read and write nothing.

create extension if not exists pgcrypto;

-- Human references (INC-2041, TKT-1082…) come from sequences, so two requests can never get the same one.
create sequence if not exists incident_ref_seq start 2041;
create sequence if not exists ticket_ref_seq start 1082;

create table stations (
  id                text primary key default gen_random_uuid()::text,
  code              text not null unique,
  name              text not null,
  district          text,
  state             text,
  latitude          double precision,
  longitude         double precision,
  language          text not null default 'hindi' check (language in ('hindi', 'marathi', 'tamil', 'english')),
  caretaker_name    text,
  caretaker_contact text,
  status            text not null default 'normal' check (status in ('normal', 'watch', 'alert', 'maintenance')),
  created_date      timestamptz not null default now()
);

create table readings (
  id            text primary key default gen_random_uuid()::text,
  station_id    text not null references stations (id) on delete cascade,
  station_code  text,
  "timestamp"   timestamptz not null,
  temperature   double precision,
  pressure      double precision,
  humidity      double precision,
  rainfall      double precision,
  anomaly_flag  boolean not null default false,
  sensor_status text not null default 'ok' check (sensor_status in ('ok', 'suspect', 'quarantined')),
  created_date  timestamptz not null default now()
);
create index readings_station_time_idx on readings (station_id, "timestamp" desc);
create index readings_station_status_idx on readings (station_id, sensor_status);

create table anomalies (
  id            text primary key default gen_random_uuid()::text,
  station_id    text not null references stations (id) on delete cascade,
  station_code  text,
  station_name  text,
  reading_id    text references readings (id) on delete set null,
  detected_at   timestamptz not null default now(),
  parameter     text not null check (parameter in ('pressure', 'temperature', 'humidity')),
  anomaly_type  text check (anomaly_type in ('spike_drop', 'flatline', 'drift')),
  ml_score      double precision,
  value         double precision,
  baseline      double precision,
  z_score       double precision,
  severity      text check (severity in ('low', 'medium', 'high')),
  status        text not null default 'open' check (status in ('open', 'confirmed_weather', 'confirmed_fault', 'dismissed')),
  neighbor_note text,
  note          text,
  created_date  timestamptz not null default now(),
  -- The detector must never flag the same reading/parameter twice.
  unique (reading_id, parameter)
);
create index anomalies_station_idx on anomalies (station_id, detected_at desc);

create table incidents (
  id              text primary key default gen_random_uuid()::text,
  reference       text not null unique default ('INC-' || nextval('incident_ref_seq')),
  station_id      text not null references stations (id) on delete cascade,
  station_code    text,
  station_name    text,
  anomaly_id      text references anomalies (id) on delete set null,
  detected_at     timestamptz not null default now(),
  category        text not null check (category in ('weather', 'fault', 'review')),
  status          text not null default 'open' check (status in ('open', 'in_review', 'closed')),
  title           text,
  description     text,
  evidence_text   text,
  confidence      double precision,
  language        text,
  input_mode      text check (input_mode in ('voice', 'dtmf')),
  keywords        text[] not null default '{}',
  extracted_facts jsonb,
  assigned_to     text,
  resolution_note text,
  timeline        text[] not null default '{}',
  created_date    timestamptz not null default now()
);
create index incidents_station_idx on incidents (station_id);
create index incidents_detected_idx on incidents (detected_at desc);

create table tickets (
  id               text primary key default gen_random_uuid()::text,
  reference        text not null unique default ('TKT-' || nextval('ticket_ref_seq')),
  station_id       text not null references stations (id) on delete cascade,
  station_code     text,
  station_name     text,
  incident_id      text references incidents (id) on delete set null,
  issue            text not null default 'other' check (issue in ('rain_gauge', 'sensor', 'solar_panel', 'battery', 'telemetry', 'other')),
  title            text,
  priority         text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status           text not null default 'open' check (status in ('open', 'assigned', 'resolved')),
  assigned_to      text,
  resolution_notes text,
  opened_at        timestamptz not null default now(),
  created_date     timestamptz not null default now()
);
create index tickets_incident_idx on tickets (incident_id);

create table call_logs (
  id               text primary key default gen_random_uuid()::text,
  station_id       text not null references stations (id) on delete cascade,
  station_code     text,
  station_name     text,
  anomaly_id       text references anomalies (id) on delete set null,
  incident_id      text references incidents (id) on delete set null,
  language         text,
  status           text not null default 'initiated' check (status in ('initiated', 'answered', 'completed', 'no_answer', 'escalated')),
  attempts         integer not null default 1,
  outcome          text not null default 'pending' check (outcome in ('pending', 'weather', 'fault', 'review')),
  prompt_text      text,
  transcript_text  text,
  confidence       double precision,
  duration_seconds integer,
  turns            text[] not null default '{}',
  started_at       timestamptz not null default now(),
  created_date     timestamptz not null default now()
);
create index call_logs_incident_idx on call_logs (incident_id);
create index call_logs_started_idx on call_logs (started_at desc);

create table transcripts (
  id              text primary key default gen_random_uuid()::text,
  incident_id     text references incidents (id) on delete cascade,
  call_id         text references call_logs (id) on delete set null,
  station_id      text references stations (id) on delete cascade,
  station_code    text,
  text            text not null,
  language        text,
  confidence      double precision,
  keywords        text[] not null default '{}',
  extracted_facts jsonb,
  input_mode      text check (input_mode in ('voice', 'dtmf')),
  channel         text not null default 'voice-sim',
  created_date    timestamptz not null default now()
);
create index transcripts_incident_idx on transcripts (incident_id, created_date desc);

-- One row of detection and QC policy. Column names match the app's config keys, hence the quotes.
create table settings (
  id                       text primary key default 'cfg-default',
  "zThreshold"             double precision not null default 2.5,
  "mediumThreshold"        double precision not null default 3.0,
  "highThreshold"          double precision not null default 3.5,
  "neighborRadiusKm"       double precision not null default 600,
  "confidenceReviewCutoff" double precision not null default 0.65,
  "maxCallAttempts"        integer not null default 2,
  "autoQuarantineOnFault"  boolean not null default true,
  updated_at               timestamptz not null default now(),
  created_date             timestamptz not null default now()
);

create table audit_log (
  id           text primary key default gen_random_uuid()::text,
  "timestamp"  timestamptz not null default now(),
  actor        text not null default 'System',
  action       text not null,
  target       text,
  detail       text,
  created_date timestamptz not null default now()
);
create index audit_log_time_idx on audit_log ("timestamp" desc);

-- The audit log is append-only: no update or delete, whatever key is used.
create or replace function audit_log_is_append_only() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_log is append-only: % is not allowed', tg_op;
end;
$$;

create trigger audit_log_no_update_delete
  before update or delete on audit_log
  for each row execute function audit_log_is_append_only();

create trigger audit_log_no_truncate
  before truncate on audit_log
  for each statement execute function audit_log_is_append_only();

-- Row-Level Security on, no policies: only the service role (the app server) can touch data.
alter table stations    enable row level security;
alter table readings    enable row level security;
alter table anomalies   enable row level security;
alter table incidents   enable row level security;
alter table tickets     enable row level security;
alter table call_logs   enable row level security;
alter table transcripts enable row level security;
alter table settings    enable row level security;
alter table audit_log   enable row level security;
