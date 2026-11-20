CREATE TABLE IF NOT EXISTS color_ops.worker_config (only_one integer PRIMARY KEY DEFAULT 1 CHECK(only_one=1), auth_token text NOT NULL);
CREATE TABLE IF NOT EXISTS color_ops.pending_requests (
 request_id bigint PRIMARY KEY,
 dispatched_at timestamptz NOT NULL DEFAULT now(),
 completed_at timestamptz,
 request_count integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS color_ops.pending_team_ids (
 team_id integer PRIMARY KEY REFERENCES public.teams(id) ON DELETE RESTRICT,
 request_id bigint NOT NULL REFERENCES color_ops.pending_requests(request_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS pending_team_ids_req_idx ON color_ops.pending_team_ids(request_id);
REVOKE ALL ON ALL TABLES IN SCHEMA color_ops FROM PUBLIC, anon, authenticated;
