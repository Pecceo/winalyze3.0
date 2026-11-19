BEGIN;
-- Stage 3: immutable pre-canary point-in-time logical backup, not a physical DB backup.
CREATE TABLE IF NOT EXISTS app18.canary_baseline_backup (
 fixture_id integer PRIMARY KEY,
 backed_up_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 snapshot jsonb NOT NULL,
 snapshot_md5 text NOT NULL
);
ALTER TABLE app18.canary_baseline_backup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.canary_baseline_backup FROM PUBLIC, anon, authenticated;
-- Ensure the fixture still exists, has not begun, and broadcast remains disabled.
DO $block$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.fixtures
     WHERE id=19713532 AND date='2026-10-28T17:30:00+00'::timestamptz
       AND status IN ('NS','TBA')) THEN
   RAISE EXCEPTION 'APP18 stage3 abort: canary no longer pre-match';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM app18.runtime_flags
     WHERE singleton AND capture_enabled=false AND broadcast_enabled=false) THEN
   RAISE EXCEPTION 'APP18 stage3 abort: unexpected runtime flags';
 END IF;
 IF EXISTS (SELECT 1 FROM app18.canary_fixtures WHERE fixture_id <> 19713532) THEN
   RAISE EXCEPTION 'APP18 stage3 abort: unexpected existing canary scope';
 END IF;
END
$block$;
INSERT INTO app18.canary_baseline_backup(fixture_id,snapshot,snapshot_md5)
SELECT f.id,
       b.snapshot,
       md5(b.snapshot::text)
FROM public.fixtures f
CROSS JOIN LATERAL (
 SELECT jsonb_build_object(
  'fixture', to_jsonb(f),
  'processed_fixture', (SELECT to_jsonb(pf) FROM public.processed_fixtures pf WHERE pf.fixture_id=f.id),
  'events', (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.id),'[]'::jsonb) FROM public.events e WHERE e.fixture_id=f.id),
  'lineups', (SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.team_id,l.player_id),'[]'::jsonb) FROM public.lineups l WHERE l.fixture_id=f.id),
  'match_statistics', (SELECT to_jsonb(m) FROM public.match_statistics m WHERE m.fixture_id=f.id),
  'player_stats', (SELECT coalesce(jsonb_agg(to_jsonb(pm) ORDER BY pm.player_id),'[]'::jsonb) FROM public.player_stats_match pm WHERE pm.fixture_id=f.id)
 ) AS snapshot
) b
WHERE f.id=19713532
ON CONFLICT (fixture_id) DO NOTHING;
DO $block$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM app18.canary_baseline_backup WHERE fixture_id=19713532) THEN
  RAISE EXCEPTION 'APP18 stage3 abort: failed to capture baseline';
 END IF;
END
$block$;
INSERT INTO app18.canary_fixtures (fixture_id)
VALUES (19713532)
ON CONFLICT (fixture_id) DO NOTHING;
UPDATE app18.runtime_flags SET capture_enabled=true
WHERE singleton AND capture_enabled=false AND broadcast_enabled=false;
DO $block$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM app18.runtime_flags WHERE singleton AND capture_enabled=true AND broadcast_enabled=false)
 OR (SELECT count(*) FROM app18.canary_fixtures)<>1
 THEN RAISE EXCEPTION 'APP18 stage3 abort: scope or flags mismatch'; END IF;
END
$block$;
COMMIT;
