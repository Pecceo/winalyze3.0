DROP VIEW IF EXISTS public.vw_team_xg_stats;

CREATE VIEW public.vw_team_xg_stats AS
WITH tm AS (
  SELECT s.internal_fixture_id AS fixture_id, s.internal_team_id AS team_id,
         sum(s.xg) AS team_xg
  FROM public.sofascore_shots_staging s
  WHERE s.xg IS NOT NULL AND s.internal_fixture_id IS NOT NULL AND s.internal_team_id IS NOT NULL
  GROUP BY 1,2
),
pair AS (
  SELECT a.fixture_id, a.team_id, a.team_xg AS xg_for, b.team_xg AS xg_against
  FROM tm a
  JOIN tm b ON b.fixture_id = a.fixture_id AND b.team_id <> a.team_id
),
mm AS (
  SELECT p.fixture_id, p.team_id, p.xg_for, p.xg_against,
         f.league_id, f.season_id,
         CASE WHEN p.team_id = f.home_team_id THEN 'home'
              WHEN p.team_id = f.away_team_id THEN 'away' END AS venue
  FROM pair p
  JOIN public.fixtures f ON f.id = p.fixture_id
  WHERE upper(coalesce(f.status,'')) IN ('FT','AET','PEN')
)
SELECT team_id, league_id, season_id, venue,
       count(*)::bigint AS n, avg(xg_for) AS xg_for, avg(xg_against) AS xg_against
FROM mm WHERE venue IS NOT NULL
GROUP BY 1,2,3,4
UNION ALL
SELECT team_id, league_id, season_id, 'general'::text,
       count(*)::bigint, avg(xg_for), avg(xg_against)
FROM mm
GROUP BY 1,2,3;

COMMENT ON VIEW public.vw_team_xg_stats IS
  'Aggregati xG per squadra/lega/stagione/venue da sofascore_shots_staging (fonte xG reale). Copertura parziale, cresce con ingestion shotmap.';;
