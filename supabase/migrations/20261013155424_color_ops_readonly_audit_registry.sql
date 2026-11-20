CREATE SCHEMA IF NOT EXISTS color_ops;
REVOKE ALL ON SCHEMA color_ops FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS color_ops.team_color_audit (
 team_id integer PRIMARY KEY REFERENCES public.teams(id) ON DELETE RESTRICT,
 image_hash text,
 fetch_status text NOT NULL,
 proposed_primary text,
 proposed_secondary text,
 proposed_text text,
 primary_share numeric,
 audit_time timestamptz NOT NULL DEFAULT now(),
 attempts integer NOT NULL DEFAULT 1,
 auto_applied boolean NOT NULL DEFAULT false,
 last_error text
);
REVOKE ALL ON ALL TABLES IN SCHEMA color_ops FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS team_color_audit_status_idx ON color_ops.team_color_audit(fetch_status, audit_time);
