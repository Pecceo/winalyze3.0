-- WinAlyze: SAFE additive schema (not applied). All existing writers unchanged.
-- Run after reviewing schema, expected API payload and backups.
BEGIN;
CREATE TABLE IF NOT EXISTS public.live_fixture_snapshots (
  fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'sportmonks',
  league_id integer,
  season_id integer,
  state_short text,
  live_minute integer,
  live_extra_minute integer,
  live_period_id bigint,
  provider_observed_at timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  raw_fixture jsonb NOT NULL,
  CONSTRAINT live_fixture_snapshots_minute_chk CHECK(live_minute IS NULL OR live_minute >= 0),
  CONSTRAINT live_fixture_snapshots_extra_chk CHECK(live_extra_minute IS NULL OR live_extra_minute >= 0)
);
CREATE INDEX IF NOT EXISTS idx_live_fixture_snapshots_fetched ON public.live_fixture_snapshots(fetched_at DESC);
ALTER TABLE public.live_fixture_snapshots ENABLE ROW LEVEL SECURITY;
-- Deliberately no anon exposure until release read-model is reviewed.

CREATE TABLE IF NOT EXISTS public.provider_standings_shadow (
  provider_standing_id bigint PRIMARY KEY,
  provider text NOT NULL DEFAULT 'sportmonks',
  league_id integer NOT NULL REFERENCES public.leagues(id),
  season_id integer NOT NULL REFERENCES public.seasons(id),
  team_id integer NOT NULL REFERENCES public.teams(id),
  stage_id bigint,
  group_id bigint,
  round_id bigint,
  position integer,
  points integer,
  result text,
  standing_rule_id bigint,
  raw_details jsonb,
  raw_form jsonb,
  raw_row jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_provider_standings_shadow_context
ON public.provider_standings_shadow(league_id,season_id,stage_id,group_id,position,team_id);
ALTER TABLE public.provider_standings_shadow ENABLE ROW LEVEL SECURITY;
COMMIT;
