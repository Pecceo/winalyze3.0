-- Aggregati xG per squadra/lega/stagione/venue da match_statistics (solo partite giocate).
CREATE OR REPLACE VIEW public.vw_team_xg_stats AS
WITH m AS (
  SELECT f.id AS fixture_id, f.league_id, f.season_id, f.home_team_id, f.away_team_id,
         ms.expected_goals_home AS xgh, ms.expected_goals_away AS xga
  FROM public.fixtures f
  JOIN public.match_statistics ms ON ms.fixture_id = f.id
  WHERE ms.expected_goals_home IS NOT NULL AND ms.expected_goals_away IS NOT NULL
    AND upper(coalesce(f.status,'')) IN ('FT','AET','PEN')
),
home AS (
  SELECT home_team_id AS team_id, league_id, season_id, 'home'::text AS venue,
         count(*) AS n, avg(xgh) AS xg_for, avg(xga) AS xg_against
  FROM m GROUP BY 1,2,3
),
away AS (
  SELECT away_team_id, league_id, season_id, 'away'::text,
         count(*), avg(xga), avg(xgh)
  FROM m GROUP BY 1,2,3
),
gen AS (
  SELECT team_id, league_id, season_id, 'general'::text AS venue,
         sum(n) AS n,
         sum(xg_for*n)/nullif(sum(n),0) AS xg_for,
         sum(xg_against*n)/nullif(sum(n),0) AS xg_against
  FROM (SELECT * FROM home UNION ALL SELECT * FROM away) u
  GROUP BY 1,2,3
)
SELECT * FROM home
UNION ALL SELECT * FROM away
UNION ALL SELECT * FROM gen;;
