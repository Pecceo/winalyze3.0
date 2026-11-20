
BEGIN;
SET LOCAL lock_timeout='8s';
SET LOCAL statement_timeout='45s';
DO $guard$
BEGIN
  IF to_regclass('public.standings') IS NULL THEN
    RAISE EXCEPTION 'Expected public.standings absent';
  END IF;
  IF to_regclass('public.live_fixture_state') IS NULL
     OR to_regclass('public.sportmonks_standings') IS NULL
     OR to_regclass('public.sportmonks_standings_sync_state') IS NULL THEN
    RAISE EXCEPTION 'Expected three temporary WinAlyze tables absent; aborting';
  END IF;
END
$guard$;
ALTER TABLE public.standings
  ADD COLUMN IF NOT EXISTS provider_standing_id bigint,
  ADD COLUMN IF NOT EXISTS stage_id bigint,
  ADD COLUMN IF NOT EXISTS group_id bigint,
  ADD COLUMN IF NOT EXISTS round_id bigint,
  ADD COLUMN IF NOT EXISTS standing_rule_id bigint,
  ADD COLUMN IF NOT EXISTS standing_type text,
  ADD COLUMN IF NOT EXISTS stage_name text,
  ADD COLUMN IF NOT EXISTS group_name text,
  ADD COLUMN IF NOT EXISTS round_name text,
  ADD COLUMN IF NOT EXISTS provider_result text;
ALTER TABLE public.standings
  DROP CONSTRAINT IF EXISTS standings_season_id_team_id_key,
  DROP CONSTRAINT IF EXISTS standings_team_season_league_unique;
DROP INDEX IF EXISTS public.standings_unique_team_season_league;
CREATE UNIQUE INDEX IF NOT EXISTS standings_provider_id_unique
  ON public.standings (provider_standing_id)
  WHERE provider_standing_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS standings_legacy_season_team_unique
  ON public.standings (season_id, team_id)
  WHERE provider_standing_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_standings_provider_context
  ON public.standings (league_id, season_id, stage_id, group_id, round_id, position);
CREATE INDEX IF NOT EXISTS idx_standings_team_season
  ON public.standings (team_id, season_id);
COMMENT ON COLUMN public.standings.provider_standing_id IS 'SportMonks provider standing row ID. NULL in legacy rows until backfill.';
COMMENT ON COLUMN public.standings.standing_rule_id IS 'SportMonks standing rule.id; standing_rule_type_id remains type.id for existing color mapping.';
COMMENT ON COLUMN public.standings.data IS 'Legacy data or complete SportMonks provider standing payload and context; no separate standings table.';
DROP TABLE public.live_fixture_state;
DROP TABLE public.sportmonks_standings;
DROP TABLE public.sportmonks_standings_sync_state;
COMMIT;
