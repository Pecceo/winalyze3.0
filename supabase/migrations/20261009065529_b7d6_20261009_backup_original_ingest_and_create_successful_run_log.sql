
CREATE TABLE private.winai_b7d6_ingest_restore_points (
  version text PRIMARY KEY,
  function_identity text NOT NULL,
  function_source text NOT NULL,
  source_md5 text NOT NULL,
  function_owner text NOT NULL,
  captured_at_utc timestamptz NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT b7d6_source_nonempty CHECK(length(function_source)>100)
);
REVOKE ALL ON private.winai_b7d6_ingest_restore_points FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.winai_b7d6_ingest_restore_points
 (version,function_identity,function_source,source_md5,function_owner)
SELECT 'BEFORE_B7D6_OPTIMIZATION_20261009',
       p.oid::regprocedure::text, pg_get_functiondef(p.oid),
       md5(pg_get_functiondef(p.oid)), pg_get_userbyid(p.proowner)
FROM pg_proc p
WHERE p.oid='public.ingest_premium_odds_payload(jsonb)'::regprocedure
  AND (
    md5(pg_get_functiondef(p.oid))='be64c870b39cec016ee52688c26be19b'
    OR md5(replace(pg_get_functiondef(p.oid), E'\r', ''))='b738323b1aa23db7ba3879c4e4f75153'
  )
  AND pg_get_userbyid(p.proowner)='postgres';
DO $guard$
BEGIN
 IF NOT EXISTS(
   SELECT 1 FROM private.winai_b7d6_ingest_restore_points
   WHERE version='BEFORE_B7D6_OPTIMIZATION_20261009'
   AND md5(replace(function_source, E'\r', ''))='b738323b1aa23db7ba3879c4e4f75153'
   AND source_md5 IN ('be64c870b39cec016ee52688c26be19b', 'b738323b1aa23db7ba3879c4e4f75153')
 ) THEN
   RAISE EXCEPTION 'B7D6_FAIL_CLOSED backup not verified';
 END IF;
END $guard$;

CREATE TABLE shadow.odds_ingest_runs (
 run_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 started_at_utc timestamptz NOT NULL,
 completed_at_utc timestamptz NOT NULL DEFAULT clock_timestamp(),
 duration_ms numeric(16,3) NOT NULL CHECK(duration_ms>=0),
 payload_rows integer NOT NULL CHECK(payload_rows>=0),
 affected_rows integer NOT NULL CHECK(affected_rows>=0),
 mode text NOT NULL DEFAULT 'B7D6_CHANGED_ROWS_ONLY' CHECK(mode='B7D6_CHANGED_ROWS_ONLY')
);
CREATE INDEX odds_ingest_runs_completed_idx ON shadow.odds_ingest_runs(completed_at_utc DESC);
ALTER TABLE shadow.odds_ingest_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON shadow.odds_ingest_runs FROM PUBLIC,anon,authenticated;
GRANT INSERT ON shadow.odds_ingest_runs TO service_role;
GRANT USAGE ON SEQUENCE shadow.odds_ingest_runs_run_id_seq TO service_role;
GRANT SELECT ON shadow.odds_ingest_runs TO winai_shadow_writer;
CREATE POLICY b7d6_ingest_runs_writer ON shadow.odds_ingest_runs FOR INSERT TO service_role WITH CHECK(true);
CREATE POLICY b7d6_ingest_runs_read ON shadow.odds_ingest_runs FOR SELECT TO winai_shadow_writer USING(true);
COMMENT ON TABLE shadow.odds_ingest_runs IS 'One row per successful committed database Odds ingest call (failed transactions are NOT recorded). Does not prove an upstream Sportmonks poll was successful.';
