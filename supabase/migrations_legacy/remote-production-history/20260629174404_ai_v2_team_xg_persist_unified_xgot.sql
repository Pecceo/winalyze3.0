-- Vista logica unificata: ballcoordinates (primaria, gia mappata) + staging (solo fixture mancanti) + xgot
CREATE OR REPLACE VIEW public.vw_team_xg_stats AS
WITH src AS (
  SELECT b.fixture_id, b.team_id, b.xg, b.xgot
  FROM public.ballcoordinates b
  WHERE b.xg IS NOT NULL AND b.fixture_id IS NOT NULL AND b.team_id IS NOT NULL
  UNION ALL
  SELECT s.internal_fixture_id, s.internal_team_id, s.xg, s.xgot
  FROM public.sofascore_shots_staging s
  WHERE s.xg IS NOT NULL AND s.internal_fixture_id IS NOT NULL AND s.internal_team_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.ballcoordinates b WHERE b.fixture_id = s.internal_fixture_id)
),
tm AS (
  SELECT fixture_id, team_id, sum(xg) AS team_xg, sum(coalesce(xgot,0)) AS team_xgot
  FROM src GROUP BY 1,2
),
pair AS (
  SELECT a.fixture_id, a.team_id,
         a.team_xg AS xg_for, a.team_xgot AS xgot_for,
         b.team_xg AS xg_against, b.team_xgot AS xgot_against
  FROM tm a JOIN tm b ON b.fixture_id = a.fixture_id AND b.team_id <> a.team_id
),
mm AS (
  SELECT p.*, f.league_id, f.season_id,
         CASE WHEN p.team_id = f.home_team_id THEN 'home'
              WHEN p.team_id = f.away_team_id THEN 'away' END AS venue
  FROM pair p JOIN public.fixtures f ON f.id = p.fixture_id
  WHERE upper(coalesce(f.status,'')) IN ('FT','AET','PEN')
    AND f.league_id IS NOT NULL AND f.season_id IS NOT NULL
)
SELECT team_id, league_id, season_id, venue, count(*)::bigint AS n,
       avg(xg_for) AS xg_for, avg(xg_against) AS xg_against,
       avg(xgot_for) AS xgot_for, avg(xgot_against) AS xgot_against
FROM mm WHERE venue IS NOT NULL GROUP BY 1,2,3,4
UNION ALL
SELECT team_id, league_id, season_id, 'general'::text, count(*)::bigint,
       avg(xg_for), avg(xg_against), avg(xgot_for), avg(xgot_against)
FROM mm GROUP BY 1,2,3;

-- Tabella persistita
CREATE TABLE IF NOT EXISTS public.team_xg_stats AS SELECT * FROM public.vw_team_xg_stats WITH NO DATA;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.team_xg_stats'::regclass AND contype='p') THEN
    ALTER TABLE public.team_xg_stats ADD PRIMARY KEY (team_id, league_id, season_id, venue);
  END IF;
END $$;
ALTER TABLE public.team_xg_stats ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.team_xg_stats IS
  'Aggregati xG/xgot per squadra/lega/stagione/venue, PERSISTITI. Refresh via fn_refresh_team_xg_stats (auto su import tiri).';

-- Refresh (richiamabile e usato dal trigger)
CREATE OR REPLACE FUNCTION public.fn_refresh_team_xg_stats()
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v int; BEGIN
  DELETE FROM public.team_xg_stats;
  INSERT INTO public.team_xg_stats SELECT * FROM public.vw_team_xg_stats;
  GET DIAGNOSTICS v = ROW_COUNT; RETURN v;
END; $$;

-- Trigger: ricalcola una volta alla fine di ogni import tiri (non per tiro)
CREATE OR REPLACE FUNCTION public.trg_refresh_team_xg_stats()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN PERFORM public.fn_refresh_team_xg_stats(); RETURN NULL; END; $$;

DROP TRIGGER IF EXISTS trg_refresh_team_xg_on_import ON public.shotmap_import_runs;
CREATE TRIGGER trg_refresh_team_xg_on_import
  AFTER INSERT OR UPDATE ON public.shotmap_import_runs
  FOR EACH STATEMENT EXECUTE FUNCTION public.trg_refresh_team_xg_stats();

-- Popola subito
SELECT public.fn_refresh_team_xg_stats();;
