-- Segnale qualita occasioni (big_chances + shots_inside) da match_statistics. Copertura ~piena, 25 leghe.
CREATE OR REPLACE VIEW public.vw_team_quality_stats AS
WITH src AS (
  SELECT f.id fixture_id, f.league_id, f.season_id, f.home_team_id, f.away_team_id,
         ms.big_chances_home bch, ms.big_chances_away bca,
         ms.shots_inside_home sih, ms.shots_inside_away sia
  FROM public.match_statistics ms
  JOIN public.fixtures f ON f.id = ms.fixture_id
  WHERE upper(coalesce(f.status,'')) IN ('FT','AET','PEN')
    AND f.league_id IS NOT NULL AND f.season_id IS NOT NULL
    AND ms.big_chances_home IS NOT NULL AND ms.shots_inside_home IS NOT NULL
),
perteam AS (
  SELECT home_team_id team_id, league_id, season_id, 'home'::text venue, bch bc_for, bca bc_against, sih si_for, sia si_against FROM src
  UNION ALL
  SELECT away_team_id, league_id, season_id, 'away'::text, bca, bch, sia, sih FROM src
)
SELECT team_id, league_id, season_id, venue, count(*)::bigint n,
       avg(bc_for) bc_for, avg(bc_against) bc_against, avg(si_for) si_for, avg(si_against) si_against
FROM perteam WHERE venue IS NOT NULL GROUP BY 1,2,3,4
UNION ALL
SELECT team_id, league_id, season_id, 'general'::text, count(*)::bigint,
       avg(bc_for), avg(bc_against), avg(si_for), avg(si_against)
FROM perteam GROUP BY 1,2,3;

CREATE TABLE IF NOT EXISTS public.team_quality_stats AS SELECT * FROM public.vw_team_quality_stats WITH NO DATA;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.team_quality_stats'::regclass AND contype='p') THEN
    ALTER TABLE public.team_quality_stats ADD PRIMARY KEY (team_id, league_id, season_id, venue);
  END IF;
END $$;
ALTER TABLE public.team_quality_stats ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.team_quality_stats IS 'big_chances + shots_inside per squadra/venue (xG fatto in casa, copertura ~piena). Refresh via fn_refresh_team_quality_stats.';

CREATE OR REPLACE FUNCTION public.fn_refresh_team_quality_stats()
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v int; BEGIN
  DELETE FROM public.team_quality_stats;
  INSERT INTO public.team_quality_stats SELECT * FROM public.vw_team_quality_stats;
  GET DIAGNOSTICS v = ROW_COUNT; RETURN v;
END; $$;

CREATE OR REPLACE FUNCTION public.trg_refresh_team_quality_stats()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN PERFORM public.fn_refresh_team_quality_stats(); RETURN NULL; END; $$;

DROP TRIGGER IF EXISTS trg_refresh_quality_on_matchstats ON public.match_statistics;
CREATE TRIGGER trg_refresh_quality_on_matchstats
  AFTER INSERT ON public.match_statistics
  FOR EACH STATEMENT EXECUTE FUNCTION public.trg_refresh_team_quality_stats();

SELECT public.fn_refresh_team_quality_stats();;
