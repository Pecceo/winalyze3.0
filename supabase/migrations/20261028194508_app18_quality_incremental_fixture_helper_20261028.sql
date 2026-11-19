BEGIN;
CREATE FUNCTION app18.refresh_quality_for_fixture_v1(p_fixture_id integer)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE
 v_home integer;v_away integer;v_league integer;v_season integer;
 v_inserted integer;
BEGIN
 SELECT f.home_team_id,f.away_team_id,f.league_id,f.season_id
 INTO v_home,v_away,v_league,v_season
 FROM public.fixtures f WHERE f.id=p_fixture_id;
 IF NOT FOUND OR v_home IS NULL OR v_away IS NULL OR v_league IS NULL OR v_season IS NULL
 THEN RETURN 0; END IF;
 -- Rebuild only this fixture's two teams, for all venues within the same league/season.
 DELETE FROM public.team_quality_stats t
 WHERE t.league_id=v_league AND t.season_id=v_season AND t.team_id IN(v_home,v_away);
 INSERT INTO public.team_quality_stats
   (team_id,league_id,season_id,venue,n,bc_for,bc_against,si_for,si_against)
 SELECT team_id,league_id,season_id,venue,n,bc_for,bc_against,si_for,si_against
 FROM public.vw_team_quality_stats q
 WHERE q.league_id=v_league AND q.season_id=v_season
   AND q.team_id IN(v_home,v_away);
 GET DIAGNOSTICS v_inserted=ROW_COUNT;
 RETURN v_inserted;
END;
$fn$;
REVOKE ALL ON FUNCTION app18.refresh_quality_for_fixture_v1(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app18.refresh_quality_for_fixture_v1(integer) TO postgres;
COMMIT;
