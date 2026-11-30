-- SkyGuard Voice: table privileges for the app server.
-- Newer Supabase projects do not automatically grant access on tables created in the SQL Editor.
-- Only the service role (used by the app server) gets access; anon/authenticated get nothing.
-- Run after 0001_init.sql. Safe to run more than once.

grant usage on schema public to service_role;

grant select, insert, update, delete on
  stations, readings, anomalies, incidents, tickets, call_logs, transcripts, settings
  to service_role;

-- The audit log is append-only: read and insert, never update or delete.
grant select, insert on audit_log to service_role;

-- Needed for the INC-/TKT- reference defaults.
grant usage, select on sequence incident_ref_seq, ticket_ref_seq to service_role;

-- Make sure the public roles have no access, whatever the project defaults are.
revoke all on
  stations, readings, anomalies, incidents, tickets, call_logs, transcripts, settings, audit_log
  from anon, authenticated;
revoke all on sequence incident_ref_seq, ticket_ref_seq from anon, authenticated;
