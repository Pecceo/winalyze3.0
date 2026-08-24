DROP FUNCTION IF EXISTS public.get_fixture_value_context_v2(integer);

CREATE FUNCTION public.get_fixture_value_context_v2(p_fixture_id integer)
RETURNS TABLE(
  fixture_id integer, league_id integer, season_id integer, home_team_id integer, away_team_id integer,
  fixture_date timestamptz,
  home_home_matches integer, home_home_avg_goals_for numeric, home_home_avg_goals_against numeric,
  home_home_avg_shots_on_target_for numeric, home_home_avg_shots_on_target_against numeric,
  away_away_matches integer, away_away_avg_goals_for numeric, away_away_avg_goals_against numeric,
  away_away_avg_shots_on_target_for numeric, away_away_avg_shots_on_target_against numeric,
  home_general_matches integer, home_general_avg_goals_for numeric, home_general_avg_goals_against numeric,
  away_general_matches integer, away_general_avg_goals_for numeric, away_general_avg_goals_against numeric,
  home_last5_home_avg_goals_for numeric, home_last5_home_avg_goals_against numeric,
  away_last5_away_avg_goals_for numeric, away_last5_away_avg_goals_against numeric,
  home_last10_home_avg_goals_for numeric, home_last10_home_avg_goals_against numeric,
  away_last10_away_avg_goals_for numeric, away_last10_away_avg_goals_against numeric,
  home_points integer, home_played integer, away_points integer, away_played integer,
  league_avg_goals_for numeric, league_avg_goals_against numeric,
  home_home_xg_for numeric, home_home_xg_against numeric, home_home_xg_matches bigint,
  away_away_xg_for numeric, away_away_xg_against numeric, away_away_xg_matches bigint,
  home_general_xg_for numeric, home_general_xg_against numeric, home_general_xg_matches bigint,
  away_general_xg_for numeric, away_general_xg_against numeric, away_general_xg_matches bigint,
  league_avg_xg_for numeric, league_avg_xg_against numeric,
  home_general_xgot_for numeric, home_general_xgot_against numeric,
  away_general_xgot_for numeric, away_general_xgot_against numeric,
  league_avg_xgot_for numeric, league_avg_xgot_against numeric,
  home_elo numeric, away_elo numeric,
  league_avg_sot_for numeric, league_avg_sot_against numeric,
  home_rest_days integer, away_rest_days integer,
  home_general_bc_for numeric, home_general_bc_against numeric,
  away_general_bc_for numeric, away_general_bc_against numeric,
  home_general_si_for numeric, home_general_si_against numeric,
  away_general_si_for numeric, away_general_si_against numeric,
  league_avg_bc_for numeric, league_avg_si_for numeric
)
LANGUAGE sql STABLE AS $function$
  with fx as (
    select f.id as fixture_id, f.league_id, f.season_id, f.home_team_id, f.away_team_id, f.date as fixture_date
    from fixtures f where f.id = p_fixture_id
  ),
  league_avgs as (
    select tgs.league_id, tgs.season_id,
           avg(tgs.avg_goals_for) league_avg_goals_for, avg(tgs.avg_goals_against) league_avg_goals_against,
           avg(tgs.avg_shots_on_target_for) league_avg_sot_for, avg(tgs.avg_shots_on_target_against) league_avg_sot_against
    from team_general_stats tgs join fx on fx.league_id=tgs.league_id and fx.season_id=tgs.season_id
    group by tgs.league_id, tgs.season_id
  ),
  league_xg as (
    select x.league_id, x.season_id,
           avg(x.xg_for) league_avg_xg_for, avg(x.xg_against) league_avg_xg_against,
           avg(x.xgot_for) league_avg_xgot_for, avg(x.xgot_against) league_avg_xgot_against
    from public.team_xg_stats x join fx on fx.league_id=x.league_id and fx.season_id=x.season_id
    where x.venue='general' group by x.league_id, x.season_id
  ),
  league_q as (
    select q.league_id, q.season_id, avg(q.bc_for) league_avg_bc_for, avg(q.si_for) league_avg_si_for
    from public.team_quality_stats q join fx on fx.league_id=q.league_id and fx.season_id=q.season_id
    where q.venue='general' group by q.league_id, q.season_id
  )
  select
    fx.fixture_id, fx.league_id, fx.season_id, fx.home_team_id, fx.away_team_id, fx.fixture_date,
    ths.matches_played, ths.avg_goals_for, ths.avg_goals_against, ths.avg_shots_on_target_for, ths.avg_shots_on_target_against,
    tas.matches_played, tas.avg_goals_for, tas.avg_goals_against, tas.avg_shots_on_target_for, tas.avg_shots_on_target_against,
    hgs.matches_played, hgs.avg_goals_for, hgs.avg_goals_against,
    ags.matches_played, ags.avg_goals_for, ags.avg_goals_against,
    hl5.avg_goals_for, hl5.avg_goals_against, al5.avg_goals_for, al5.avg_goals_against,
    hl10.avg_goals_for, hl10.avg_goals_against, al10.avg_goals_for, al10.avg_goals_against,
    hs.points, hs.played, aws.points, aws.played,
    la.league_avg_goals_for, la.league_avg_goals_against,
    hxh.xg_for, hxh.xg_against, hxh.n, axa.xg_for, axa.xg_against, axa.n,
    hxg.xg_for, hxg.xg_against, hxg.n, axg.xg_for, axg.xg_against, axg.n,
    lx.league_avg_xg_for, lx.league_avg_xg_against,
    hxg.xgot_for, hxg.xgot_against, axg.xgot_for, axg.xgot_against,
    lx.league_avg_xgot_for, lx.league_avg_xgot_against,
    he.elo, ae.elo,
    la.league_avg_sot_for, la.league_avg_sot_against,
    hrest.rest, arest.rest,
    hq.bc_for, hq.bc_against, aq.bc_for, aq.bc_against,
    hq.si_for, hq.si_against, aq.si_for, aq.si_against,
    lq.league_avg_bc_for, lq.league_avg_si_for
  from fx
  left join team_home_stats ths on ths.team_id=fx.home_team_id and ths.league_id=fx.league_id and ths.season_id=fx.season_id
  left join team_away_stats tas on tas.team_id=fx.away_team_id and tas.league_id=fx.league_id and tas.season_id=fx.season_id
  left join team_general_stats hgs on hgs.team_id=fx.home_team_id and hgs.league_id=fx.league_id and hgs.season_id=fx.season_id
  left join team_general_stats ags on ags.team_id=fx.away_team_id and ags.league_id=fx.league_id and ags.season_id=fx.season_id
  left join team_last5_home_stats hl5 on hl5.team_id=fx.home_team_id and hl5.league_id=fx.league_id and hl5.season_id=fx.season_id
  left join team_last5_away_stats al5 on al5.team_id=fx.away_team_id and al5.league_id=fx.league_id and al5.season_id=fx.season_id
  left join team_last10_home_stats hl10 on hl10.team_id=fx.home_team_id and hl10.league_id=fx.league_id and hl10.season_id=fx.season_id
  left join team_last10_away_stats al10 on al10.team_id=fx.away_team_id and al10.league_id=fx.league_id and al10.season_id=fx.season_id
  left join standings hs on hs.team_id=fx.home_team_id and hs.league_id=fx.league_id and hs.season_id=fx.season_id
  left join standings aws on aws.team_id=fx.away_team_id and aws.league_id=fx.league_id and aws.season_id=fx.season_id
  left join league_avgs la on la.league_id=fx.league_id and la.season_id=fx.season_id
  left join public.team_xg_stats hxh on hxh.team_id=fx.home_team_id and hxh.league_id=fx.league_id and hxh.season_id=fx.season_id and hxh.venue='home'
  left join public.team_xg_stats axa on axa.team_id=fx.away_team_id and axa.league_id=fx.league_id and axa.season_id=fx.season_id and axa.venue='away'
  left join public.team_xg_stats hxg on hxg.team_id=fx.home_team_id and hxg.league_id=fx.league_id and hxg.season_id=fx.season_id and hxg.venue='general'
  left join public.team_xg_stats axg on axg.team_id=fx.away_team_id and axg.league_id=fx.league_id and axg.season_id=fx.season_id and axg.venue='general'
  left join league_xg lx on lx.league_id=fx.league_id and lx.season_id=fx.season_id
  left join public.team_elo he on he.team_id=fx.home_team_id and he.league_id=fx.league_id and he.season_id=fx.season_id
  left join public.team_elo ae on ae.team_id=fx.away_team_id and ae.league_id=fx.league_id and ae.season_id=fx.season_id
  left join lateral (select (fx.fixture_date::date - max(pf.date)::date) rest from fixtures pf
    where (pf.home_team_id=fx.home_team_id or pf.away_team_id=fx.home_team_id) and pf.date<fx.fixture_date and upper(coalesce(pf.status,'')) in ('FT','AET','PEN')) hrest on true
  left join lateral (select (fx.fixture_date::date - max(pf.date)::date) rest from fixtures pf
    where (pf.home_team_id=fx.away_team_id or pf.away_team_id=fx.away_team_id) and pf.date<fx.fixture_date and upper(coalesce(pf.status,'')) in ('FT','AET','PEN')) arest on true
  left join public.team_quality_stats hq on hq.team_id=fx.home_team_id and hq.league_id=fx.league_id and hq.season_id=fx.season_id and hq.venue='general'
  left join public.team_quality_stats aq on aq.team_id=fx.away_team_id and aq.league_id=fx.league_id and aq.season_id=fx.season_id and aq.venue='general'
  left join league_q lq on lq.league_id=fx.league_id and lq.season_id=fx.season_id
$function$;

DROP TABLE IF EXISTS public.feature_snapshots;
CREATE TABLE public.feature_snapshots AS
SELECT g.*, now() AS captured_at FROM public.get_fixture_value_context_v2(1) g WITH NO DATA;
ALTER TABLE public.feature_snapshots ADD PRIMARY KEY (fixture_id);
ALTER TABLE public.feature_snapshots ALTER COLUMN captured_at SET DEFAULT now();
ALTER TABLE public.feature_snapshots ENABLE ROW LEVEL SECURITY;
SELECT public.fn_capture_feature_snapshots();;
