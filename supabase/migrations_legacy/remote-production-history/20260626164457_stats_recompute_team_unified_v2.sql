create or replace function public.recompute_team_stats_for_team(
  p_team_id integer, p_league_id integer, p_season_id integer
) returns void
language plpgsql
as $fn$
declare
  v_g int; v_h int; v_a int;
  v_set_season text;
  v_set_last text;
  v_season_tpl text;
  v_last_tpl text;
begin
  if p_team_id is null or p_league_id is null or p_season_id is null then
    return;
  end if;

  select
    count(*) filter (where f.home_team_id = p_team_id or f.away_team_id = p_team_id),
    count(*) filter (where f.home_team_id = p_team_id),
    count(*) filter (where f.away_team_id = p_team_id)
  into v_g, v_h, v_a
  from public.fixtures f
  where f.league_id = p_league_id and f.season_id = p_season_id
    and f.status in ('FT','AET','FTP')
    and (f.home_team_id = p_team_id or f.away_team_id = p_team_id);

  if coalesce(v_g,0) = 0 then
    delete from public.team_general_stats       where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_home_stats          where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_away_stats          where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last5_general_stats  where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last10_general_stats where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last5_home_stats     where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last10_home_stats    where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last5_away_stats     where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last10_away_stats    where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    return;
  end if;

  -- SET clauses dal catalogo, escludendo chiavi + colonne di altri sottosistemi
  select string_agg(format('%I = excluded.%I', column_name, column_name), ', ')
    into v_set_season
  from information_schema.columns
  where table_schema='public' and table_name='team_general_stats'
    and column_name not in ('team_id','league_id','season_id',
      'lineup_expected_shots_for','lineup_expected_shots_per90',
      'avg_goals_for_1h','avg_goals_against_1h','avg_goals_for_2h','avg_goals_against_2h');

  select string_agg(format('%I = excluded.%I', column_name, column_name), ', ')
    into v_set_last
  from information_schema.columns
  where table_schema='public' and table_name='team_last5_general_stats'
    and column_name not in ('team_id','league_id','season_id',
      'avg_goals_for_1h','avg_goals_against_1h','avg_goals_for_2h','avg_goals_against_2h');

  v_season_tpl := $q$
    insert into public.%1$I (
      team_id, league_id, season_id, last_updated, matches_played,
      avg_shots_for, avg_shots_against, avg_shots_on_target_for, avg_shots_on_target_against,
      avg_shots_off_for, avg_shots_off_against, avg_shots_inside_for, avg_shots_inside_against,
      avg_shots_outside_for, avg_shots_outside_against, avg_shots_blocked_for, avg_shots_blocked_against,
      avg_corners_for, avg_corners_against, avg_fouls_for, avg_fouls_against, avg_offsides_for, avg_offsides_against,
      avg_yellow_cards_for, avg_yellow_cards_against, avg_red_cards_for, avg_red_cards_against,
      avg_saves_for, avg_saves_against, avg_possession, avg_throwins_for, avg_throwins_against,
      avg_tackles_for, avg_tackles_against, avg_interceptions_for, avg_interceptions_against,
      avg_goals_for, avg_goals_against
    )
    select
      $1, $2, $3, now(), count(*),
      round(avg(case when f.home_team_id=$1 then ms.shots_home else ms.shots_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_away else ms.shots_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_on_target_home else ms.shots_on_target_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_on_target_away else ms.shots_on_target_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_off_home else ms.shots_off_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_off_away else ms.shots_off_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_inside_home else ms.shots_inside_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_inside_away else ms.shots_inside_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_outside_home else ms.shots_outside_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_outside_away else ms.shots_outside_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_blocked_home else ms.shots_blocked_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.shots_blocked_away else ms.shots_blocked_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.corners_home else ms.corners_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.corners_away else ms.corners_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.fouls_home else ms.fouls_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.fouls_away else ms.fouls_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.offsides_home else ms.offsides_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.offsides_away else ms.offsides_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.yellow_cards_home else ms.yellow_cards_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.yellow_cards_away else ms.yellow_cards_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.red_cards_home else ms.red_cards_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.red_cards_away else ms.red_cards_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.saves_home else ms.saves_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.saves_away else ms.saves_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.possession_home else ms.possession_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.throwins_home else ms.throwins_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.throwins_away else ms.throwins_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.tackles_home else ms.tackles_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.tackles_away else ms.tackles_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.interceptions_home else ms.interceptions_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then ms.interceptions_away else ms.interceptions_home end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then f.score_home else f.score_away end)::numeric,2),
      round(avg(case when f.home_team_id=$1 then f.score_away else f.score_home end)::numeric,2)
    from public.fixtures f
    left join public.match_statistics ms on ms.fixture_id = f.id
    where f.league_id=$2 and f.season_id=$3 and f.status in ('FT','AET','FTP') and (%2$s)
    having count(*) > 0
    on conflict (team_id, season_id, league_id) do update set %3$s
  $q$;

  v_last_tpl := $q$
    insert into public.%1$I (
      team_id, league_id, season_id, total_matches, last_updated, matches_played,
      avg_shots_for, avg_shots_against, avg_shots_on_target_for, avg_shots_on_target_against,
      avg_shots_off_for, avg_shots_off_against, avg_shots_inside_for, avg_shots_inside_against,
      avg_shots_outside_for, avg_shots_outside_against, avg_shots_blocked_for, avg_shots_blocked_against,
      avg_corners_for, avg_corners_against, avg_fouls_for, avg_fouls_against, avg_offsides_for, avg_offsides_against,
      avg_yellow_cards_for, avg_yellow_cards_against, avg_red_cards_for, avg_red_cards_against,
      avg_saves_for, avg_saves_against, avg_possession, avg_throwins_for, avg_throwins_against,
      avg_tackles_for, avg_tackles_against, avg_interceptions_for, avg_interceptions_against,
      avg_goals_for, avg_goals_against
    )
    select
      $1, $2, $3, %4$s, now(), count(*),
      round(avg(shots_for)::numeric,2), round(avg(shots_against)::numeric,2),
      round(avg(sot_for)::numeric,2), round(avg(sot_against)::numeric,2),
      round(avg(shots_off_for)::numeric,2), round(avg(shots_off_against)::numeric,2),
      round(avg(shots_inside_for)::numeric,2), round(avg(shots_inside_against)::numeric,2),
      round(avg(shots_outside_for)::numeric,2), round(avg(shots_outside_against)::numeric,2),
      round(avg(shots_blocked_for)::numeric,2), round(avg(shots_blocked_against)::numeric,2),
      round(avg(corners_for)::numeric,2), round(avg(corners_against)::numeric,2),
      round(avg(fouls_for)::numeric,2), round(avg(fouls_against)::numeric,2),
      round(avg(offsides_for)::numeric,2), round(avg(offsides_against)::numeric,2),
      round(avg(yellow_for)::numeric,2), round(avg(yellow_against)::numeric,2),
      round(avg(red_for)::numeric,2), round(avg(red_against)::numeric,2),
      round(avg(saves_for)::numeric,2), round(avg(saves_against)::numeric,2),
      round(avg(possession_for)::numeric,2),
      round(avg(throwins_for)::numeric,2), round(avg(throwins_against)::numeric,2),
      round(avg(tackles_for)::numeric,2), round(avg(tackles_against)::numeric,2),
      round(avg(interceptions_for)::numeric,2), round(avg(interceptions_against)::numeric,2),
      round(avg(goals_for)::numeric,2), round(avg(goals_against)::numeric,2)
    from (
      select
        case when f.home_team_id=$1 then ms.shots_home else ms.shots_away end as shots_for,
        case when f.home_team_id=$1 then ms.shots_away else ms.shots_home end as shots_against,
        case when f.home_team_id=$1 then ms.shots_on_target_home else ms.shots_on_target_away end as sot_for,
        case when f.home_team_id=$1 then ms.shots_on_target_away else ms.shots_on_target_home end as sot_against,
        case when f.home_team_id=$1 then ms.shots_off_home else ms.shots_off_away end as shots_off_for,
        case when f.home_team_id=$1 then ms.shots_off_away else ms.shots_off_home end as shots_off_against,
        case when f.home_team_id=$1 then ms.shots_inside_home else ms.shots_inside_away end as shots_inside_for,
        case when f.home_team_id=$1 then ms.shots_inside_away else ms.shots_inside_home end as shots_inside_against,
        case when f.home_team_id=$1 then ms.shots_outside_home else ms.shots_outside_away end as shots_outside_for,
        case when f.home_team_id=$1 then ms.shots_outside_away else ms.shots_outside_home end as shots_outside_against,
        case when f.home_team_id=$1 then ms.shots_blocked_home else ms.shots_blocked_away end as shots_blocked_for,
        case when f.home_team_id=$1 then ms.shots_blocked_away else ms.shots_blocked_home end as shots_blocked_against,
        case when f.home_team_id=$1 then ms.corners_home else ms.corners_away end as corners_for,
        case when f.home_team_id=$1 then ms.corners_away else ms.corners_home end as corners_against,
        case when f.home_team_id=$1 then ms.fouls_home else ms.fouls_away end as fouls_for,
        case when f.home_team_id=$1 then ms.fouls_away else ms.fouls_home end as fouls_against,
        case when f.home_team_id=$1 then ms.offsides_home else ms.offsides_away end as offsides_for,
        case when f.home_team_id=$1 then ms.offsides_away else ms.offsides_home end as offsides_against,
        case when f.home_team_id=$1 then ms.yellow_cards_home else ms.yellow_cards_away end as yellow_for,
        case when f.home_team_id=$1 then ms.yellow_cards_away else ms.yellow_cards_home end as yellow_against,
        case when f.home_team_id=$1 then ms.red_cards_home else ms.red_cards_away end as red_for,
        case when f.home_team_id=$1 then ms.red_cards_away else ms.red_cards_home end as red_against,
        case when f.home_team_id=$1 then ms.saves_home else ms.saves_away end as saves_for,
        case when f.home_team_id=$1 then ms.saves_away else ms.saves_home end as saves_against,
        case when f.home_team_id=$1 then ms.possession_home else ms.possession_away end as possession_for,
        case when f.home_team_id=$1 then ms.throwins_home else ms.throwins_away end as throwins_for,
        case when f.home_team_id=$1 then ms.throwins_away else ms.throwins_home end as throwins_against,
        case when f.home_team_id=$1 then ms.tackles_home else ms.tackles_away end as tackles_for,
        case when f.home_team_id=$1 then ms.tackles_away else ms.tackles_home end as tackles_against,
        case when f.home_team_id=$1 then ms.interceptions_home else ms.interceptions_away end as interceptions_for,
        case when f.home_team_id=$1 then ms.interceptions_away else ms.interceptions_home end as interceptions_against,
        case when f.home_team_id=$1 then f.score_home else f.score_away end as goals_for,
        case when f.home_team_id=$1 then f.score_away else f.score_home end as goals_against,
        row_number() over (order by f.date desc nulls last, f.id desc) as rn
      from public.fixtures f
      left join public.match_statistics ms on ms.fixture_id = f.id
      where f.league_id=$2 and f.season_id=$3 and f.status in ('FT','AET','FTP') and (%2$s)
    ) s
    where s.rn <= %4$s
    having count(*) > 0
    on conflict (team_id, season_id, league_id) do update set %3$s
  $q$;

  -- SEASON splits
  execute format(v_season_tpl, 'team_general_stats', '(f.home_team_id = $1 or f.away_team_id = $1)', v_set_season) using p_team_id, p_league_id, p_season_id;
  if v_h > 0 then
    execute format(v_season_tpl, 'team_home_stats', 'f.home_team_id = $1', v_set_season) using p_team_id, p_league_id, p_season_id;
  else
    delete from public.team_home_stats where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;
  if v_a > 0 then
    execute format(v_season_tpl, 'team_away_stats', 'f.away_team_id = $1', v_set_season) using p_team_id, p_league_id, p_season_id;
  else
    delete from public.team_away_stats where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;

  -- LAST10 / LAST5 splits
  execute format(v_last_tpl, 'team_last10_general_stats', '(f.home_team_id = $1 or f.away_team_id = $1)', v_set_last, '10') using p_team_id, p_league_id, p_season_id;
  execute format(v_last_tpl, 'team_last5_general_stats',  '(f.home_team_id = $1 or f.away_team_id = $1)', v_set_last, '5')  using p_team_id, p_league_id, p_season_id;

  if v_h > 0 then
    execute format(v_last_tpl, 'team_last10_home_stats', 'f.home_team_id = $1', v_set_last, '10') using p_team_id, p_league_id, p_season_id;
    execute format(v_last_tpl, 'team_last5_home_stats',  'f.home_team_id = $1', v_set_last, '5')  using p_team_id, p_league_id, p_season_id;
  else
    delete from public.team_last10_home_stats where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last5_home_stats  where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;

  if v_a > 0 then
    execute format(v_last_tpl, 'team_last10_away_stats', 'f.away_team_id = $1', v_set_last, '10') using p_team_id, p_league_id, p_season_id;
    execute format(v_last_tpl, 'team_last5_away_stats',  'f.away_team_id = $1', v_set_last, '5')  using p_team_id, p_league_id, p_season_id;
  else
    delete from public.team_last10_away_stats where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.team_last5_away_stats  where team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;
end;
$fn$;;
