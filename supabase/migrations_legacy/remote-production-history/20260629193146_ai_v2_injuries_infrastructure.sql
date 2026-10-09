-- Importanza offensiva del giocatore (da player_stats_match)
CREATE OR REPLACE VIEW public.vw_player_importance AS
SELECT psm.player_id, psm.player_team_id AS team_id,
       sum(coalesce(psm.goals,0)) AS goals,
       sum(coalesce(psm.assists,0)) AS assists,
       sum(coalesce(psm.minutes_played,0)) AS minutes,
       count(*) AS apps,
       (sum(coalesce(psm.goals,0)) + 0.5*sum(coalesce(psm.assists,0)))::numeric AS goal_involvement
FROM public.player_stats_match psm
WHERE psm.player_id IS NOT NULL AND psm.player_team_id IS NOT NULL
GROUP BY 1,2;

-- Assenze pesate per (fixture, team): conteggio + importanza offensiva persa + squalifiche
CREATE OR REPLACE VIEW public.vw_fixture_absences AS
SELECT s.fixture_id, s.team_id,
       count(*) AS players_out,
       coalesce(sum(pi.goal_involvement),0) AS attacking_importance_out,
       count(*) FILTER (WHERE s.category ILIKE '%suspension%') AS suspensions_out
FROM public.sidelined s
LEFT JOIN public.vw_player_importance pi ON pi.player_id = s.player_id AND pi.team_id = s.team_id
GROUP BY 1,2;

COMMENT ON VIEW public.vw_fixture_absences IS
  'Assenze pesate per partita/squadra. Usabile per backtest; per il LIVE serve caricare le assenze delle partite FUTURE pre-match (oggi quasi assenti).';;
