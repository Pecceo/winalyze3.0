BEGIN;
SET LOCAL lock_timeout='3s';
CREATE TABLE app18.live_lane_lease (
 lane text PRIMARY KEY CHECK (lane IN ('fast20','deep60')),
 run_token text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL
);
ALTER TABLE app18.live_lane_lease ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.live_lane_lease FROM PUBLIC,anon,authenticated;
CREATE TABLE app18.live_deep_watermark (
 fixture_id integer PRIMARY KEY,
 observed_at timestamptz NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE app18.live_deep_watermark ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.live_deep_watermark FROM PUBLIC,anon,authenticated;
CREATE TABLE app18.live_missing_goals (
 fixture_id integer NOT NULL,
 event_id bigint NOT NULL,
 first_observed_at timestamptz NOT NULL,
 PRIMARY KEY(fixture_id,event_id)
);
ALTER TABLE app18.live_missing_goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.live_missing_goals FROM PUBLIC,anon,authenticated;
COMMIT;
