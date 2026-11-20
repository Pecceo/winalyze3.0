BEGIN;
DO $$ BEGIN
 IF to_regclass('public.live_fixture_state') IS NOT NULL THEN RAISE EXCEPTION 'live_fixture_state already exists'; END IF;
 IF to_regclass('public.sportmonks_standings') IS NOT NULL THEN RAISE EXCEPTION 'sportmonks_standings already exists'; END IF;
 IF to_regclass('public.live_fixture_snapshots') IS NULL OR to_regclass('public.provider_standings_shadow') IS NULL THEN RAISE EXCEPTION 'Expected test tables absent'; END IF;
END $$;
ALTER TABLE public.live_fixture_snapshots RENAME TO live_fixture_state;
ALTER TABLE public.provider_standings_shadow RENAME TO sportmonks_standings;
ALTER TABLE public.fixtures ADD COLUMN IF NOT EXISTS live_minute integer;
ALTER TABLE public.fixtures ADD COLUMN IF NOT EXISTS live_extra_minute integer;
ALTER TABLE public.fixtures ADD COLUMN IF NOT EXISTS live_period_id bigint;
ALTER TABLE public.fixtures ADD COLUMN IF NOT EXISTS live_updated_at timestamptz;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS extra_minute integer;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS raw_event jsonb;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS standing_rule_type_id integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS played integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS won integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS draw integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS lost integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS goals_for integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS goals_against integer;
ALTER TABLE public.sportmonks_standings ADD COLUMN IF NOT EXISTS form text;
CREATE INDEX IF NOT EXISTS idx_winalyze_standings_season_context ON public.sportmonks_standings(season_id, stage_id, group_id, position);
CREATE TABLE IF NOT EXISTS public.sportmonks_standings_sync_state (
 season_id integer PRIMARY KEY REFERENCES public.seasons(id) ON DELETE CASCADE,
 last_fetched_at timestamptz,
 fetched_rows integer,
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sportmonks_standings_sync_state ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.live_fixture_state IS 'Permanent inplay source cache; not historical minute-by-minute archive.';
COMMENT ON TABLE public.sportmonks_standings IS 'Canonical SportMonks standing rows, including stage/group contexts; legacy standings is compatibility only.';
COMMENT ON TABLE public.sportmonks_standings_sync_state IS 'Provider standings polling scheduling state; PostgreSQL/n8n-only.';
REVOKE ALL ON public.live_fixture_state FROM anon,authenticated;
REVOKE ALL ON public.sportmonks_standings FROM anon,authenticated;
REVOKE ALL ON public.sportmonks_standings_sync_state FROM anon,authenticated;
COMMIT;
