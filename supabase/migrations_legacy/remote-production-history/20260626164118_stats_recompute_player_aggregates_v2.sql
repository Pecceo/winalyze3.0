create or replace function public.recompute_player_aggregates_for_player_team(
  p_player_id integer, p_team_id integer, p_league_id integer, p_season_id integer
) returns void
language plpgsql
as $fn$
declare
  v_g int; v_h int; v_a int;
  v_set_avg text;
  v_set_p90 text;
  v_avg_tpl text;
  v_p90_tpl text;
begin
  if p_player_id is null or p_team_id is null or p_league_id is null or p_season_id is null then
    return;
  end if;

  -- Conteggio presenze valide (partita finita + minuti reali) per i 3 split
  select
    count(*),
    count(*) filter (where f.home_team_id = p_team_id),
    count(*) filter (where f.away_team_id = p_team_id)
  into v_g, v_h, v_a
  from public.player_stats_match psm
  join public.fixtures f on f.id = psm.fixture_id
  where psm.player_id = p_player_id
    and psm.player_team_id = p_team_id
    and f.league_id = p_league_id
    and f.season_id = p_season_id
    and f.status in ('FT','AET','FTP')
    and coalesce(psm.minutes_played,0) > 0;

  -- Nessuna presenza valida -> elimino eventuali righe stantie per questo contesto
  if coalesce(v_g,0) = 0 then
    delete from public.player_general_stats       where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_home_stats          where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_away_stats          where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_general_stats_per90 where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_home_stats_per90    where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_away_stats_per90    where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    return;
  end if;

  -- SET clause generata dal catalogo: non puo' divergere dalle colonne inserite
  select string_agg(format('%I = excluded.%I', column_name, column_name), ', ')
    into v_set_avg
  from information_schema.columns
  where table_schema='public' and table_name='player_general_stats'
    and column_name not in ('player_id','team_id','league_id','season_id','created_at');

  select string_agg(format('%I = excluded.%I', column_name, column_name), ', ')
    into v_set_p90
  from information_schema.columns
  where table_schema='public' and table_name='player_general_stats_per90'
    and column_name not in ('player_id','team_id','league_id','season_id','created_at');

  v_avg_tpl := $q$
    insert into public.%1$I (
      player_id, team_id, league_id, season_id,
      matches_played, total_minutes_played, minutes_played_avg,
      total_goals, total_assists, total_shots_total, total_shots_on_target, total_shots_off_target,
      total_key_passes, total_accurate_passes, total_passes, total_passes_in_final_third,
      total_dribble_attempts, total_successful_dribbles, total_interceptions, total_tackles, total_tackles_won,
      total_duels_won, total_duels_lost, total_total_duels, total_aerials_won, total_aerials_lost, total_aerials,
      total_fouls, total_fouls_drawn, total_dribbled_past, total_clearances, total_long_balls, total_long_balls_won,
      total_backward_passes, total_possession_lost, total_ball_recovery, total_saves, total_yellow_cards, total_red_cards,
      total_offsides, total_hit_woodwork, total_blocked_shots, total_shots_blocked, total_shots_blocked_offensive,
      total_shots_blocked_defensive, total_crosses, total_accurate_crosses, total_through_balls, total_through_balls_won,
      total_second_yellow_cards, total_injuries, total_substitutions, total_dispossessed, total_goals_conceded,
      total_cleansheets, total_saves_inside_box, total_big_chances_created, total_big_chances_missed,
      total_penalties_taken, total_penalties_scored, total_penalties_missed, total_penalties_saved, total_touches,
      total_captain, total_expected_goals, total_expected_goals_on_target, total_expected_assists, total_expected_goals_prevented,
      goals_avg, assists_avg, shots_total_avg, shots_on_target_avg, shots_off_target_avg, key_passes_avg,
      accurate_passes_avg, accurate_passes_percentage_avg, passes_avg, passes_in_final_third_avg, dribble_attempts_avg,
      successful_dribbles_avg, interceptions_avg, tackles_avg, tackles_won_avg, tackles_won_percentage_avg,
      duels_won_avg, duels_lost_avg, total_duels_avg, aerials_won_avg, aerials_lost_avg, aerials_won_percentage_avg,
      fouls_avg, fouls_drawn_avg, dribbled_past_avg, clearances_avg, long_balls_avg, long_balls_won_avg,
      long_balls_won_percentage_avg, backward_passes_avg, possession_lost_avg, ball_recovery_avg, rating_avg, saves_avg,
      yellow_cards_avg, red_cards_avg, offsides_avg, hit_woodwork_avg, blocked_shots_avg, shots_blocked_avg,
      total_crosses_avg, accurate_crosses_avg, through_balls_avg, through_balls_won_avg, second_yellow_cards_avg,
      injuries_avg, substitutions_avg, dispossessed_avg, goals_conceded_avg, cleansheets_avg, saves_inside_box_avg,
      big_chances_created_avg, big_chances_missed_avg, penalties_taken_avg, penalties_scored_avg, penalties_missed_avg,
      penalties_saved_avg, expected_goals_avg, expected_goals_on_target_avg, expected_assists_avg, expected_goals_prevented_avg,
      shots_blocked_offensive_avg, shots_blocked_defensive_avg, touches_avg, aerials_avg, duels_won_percentage_avg, captain_avg,
      created_at, last_updated
    )
    select
      $1, $2, $3, $4,
      count(*),
      coalesce(sum(coalesce(psm.minutes_played,0)),0),
      round(avg(psm.minutes_played::numeric),2),
      coalesce(sum(coalesce(psm.goals,0)),0),
      coalesce(sum(coalesce(psm.assists,0)),0),
      coalesce(sum(coalesce(psm.shots_total,0)),0),
      coalesce(sum(coalesce(psm.shots_on_target,0)),0),
      coalesce(sum(coalesce(psm.shots_off_target,0)),0),
      coalesce(sum(coalesce(psm.key_passes,0)),0),
      coalesce(sum(coalesce(psm.accurate_passes,0)),0),
      coalesce(sum(coalesce(psm.passes,0)),0),
      coalesce(sum(coalesce(psm.passes_in_final_third,0)),0),
      coalesce(sum(coalesce(psm.dribble_attempts,0)),0),
      coalesce(sum(coalesce(psm.successful_dribbles,0)),0),
      coalesce(sum(coalesce(psm.interceptions,0)),0),
      coalesce(sum(coalesce(psm.tackles,0)),0),
      coalesce(sum(coalesce(psm.tackles_won,0)),0),
      coalesce(sum(coalesce(psm.duels_won,0)),0),
      coalesce(sum(coalesce(psm.duels_lost,0)),0),
      coalesce(sum(coalesce(psm.total_duels,0)),0),
      coalesce(sum(coalesce(psm.aerials_won,0)),0),
      coalesce(sum(coalesce(psm.aerials_lost,0)),0),
      coalesce(sum(coalesce(psm.aerials,0)),0),
      coalesce(sum(coalesce(psm.fouls,0)),0),
      coalesce(sum(coalesce(psm.fouls_drawn,0)),0),
      coalesce(sum(coalesce(psm.dribbled_past,0)),0),
      coalesce(sum(coalesce(psm.clearances,0)),0),
      coalesce(sum(coalesce(psm.long_balls,0)),0),
      coalesce(sum(coalesce(psm.long_balls_won,0)),0),
      coalesce(sum(coalesce(psm.backward_passes,0)),0),
      coalesce(sum(coalesce(psm.possession_lost,0)),0),
      coalesce(sum(coalesce(psm.ball_recovery,0)),0),
      coalesce(sum(coalesce(psm.saves,0)),0),
      coalesce(sum(coalesce(psm.yellow_cards,0)),0),
      coalesce(sum(coalesce(psm.red_cards,0)),0),
      coalesce(sum(coalesce(psm.offsides,0)),0),
      coalesce(sum(coalesce(psm.hit_woodwork,0)),0),
      coalesce(sum(coalesce(psm.blocked_shots,0)),0),
      coalesce(sum(coalesce(psm.shots_blocked,0)),0),
      coalesce(sum(coalesce(psm.shots_blocked_offensive,0)),0),
      coalesce(sum(coalesce(psm.shots_blocked_defensive,0)),0),
      coalesce(sum(coalesce(psm.total_crosses,0)),0),
      coalesce(sum(coalesce(psm.accurate_crosses,0)),0),
      coalesce(sum(coalesce(psm.through_balls,0)),0),
      coalesce(sum(coalesce(psm.through_balls_won,0)),0),
      coalesce(sum(coalesce(psm.second_yellow_cards,0)),0),
      coalesce(sum(coalesce(psm.injuries,0)),0),
      coalesce(sum(coalesce(psm.substitutions,0)),0),
      coalesce(sum(coalesce(psm.dispossessed,0)),0),
      coalesce(sum(coalesce(psm.goals_conceded,0)),0),
      coalesce(sum(coalesce(psm.cleansheets,0)),0),
      coalesce(sum(coalesce(psm.saves_inside_box,0)),0),
      coalesce(sum(coalesce(psm.big_chances_created,0)),0),
      coalesce(sum(coalesce(psm.big_chances_missed,0)),0),
      coalesce(sum(coalesce(psm.penalties_taken,0)),0),
      coalesce(sum(coalesce(psm.penalties_scored,0)),0),
      coalesce(sum(coalesce(psm.penalties_missed,0)),0),
      coalesce(sum(coalesce(psm.penalties_saved,0)),0),
      coalesce(sum(coalesce(psm.touches,0)),0),
      coalesce(sum((psm.captain)::int),0),
      coalesce(sum(coalesce(psm.expected_goals,0)),0),
      coalesce(sum(coalesce(psm.expected_goals_on_target,0)),0),
      coalesce(sum(coalesce(psm.expected_assists,0)),0),
      coalesce(sum(coalesce(psm.expected_goals_prevented,0)),0),
      round(avg(coalesce(psm.goals,0))::numeric,2),
      round(avg(coalesce(psm.assists,0))::numeric,2),
      round(avg(coalesce(psm.shots_total,0))::numeric,2),
      round(avg(coalesce(psm.shots_on_target,0))::numeric,2),
      round(avg(coalesce(psm.shots_off_target,0))::numeric,2),
      round(avg(coalesce(psm.key_passes,0))::numeric,2),
      round(avg(coalesce(psm.accurate_passes,0))::numeric,2),
      case when sum(coalesce(psm.passes,0))>0 then round(sum(coalesce(psm.accurate_passes,0))::numeric*100/sum(coalesce(psm.passes,0)),2) else null end,
      round(avg(coalesce(psm.passes,0))::numeric,2),
      round(avg(coalesce(psm.passes_in_final_third,0))::numeric,2),
      round(avg(coalesce(psm.dribble_attempts,0))::numeric,2),
      round(avg(coalesce(psm.successful_dribbles,0))::numeric,2),
      round(avg(coalesce(psm.interceptions,0))::numeric,2),
      round(avg(coalesce(psm.tackles,0))::numeric,2),
      round(avg(coalesce(psm.tackles_won,0))::numeric,2),
      case when sum(coalesce(psm.tackles,0))>0 then round(sum(coalesce(psm.tackles_won,0))::numeric*100/sum(coalesce(psm.tackles,0)),2) else null end,
      round(avg(coalesce(psm.duels_won,0))::numeric,2),
      round(avg(coalesce(psm.duels_lost,0))::numeric,2),
      round(avg(coalesce(psm.total_duels,0))::numeric,2),
      round(avg(coalesce(psm.aerials_won,0))::numeric,2),
      round(avg(coalesce(psm.aerials_lost,0))::numeric,2),
      case when sum(coalesce(psm.aerials_won,0)+coalesce(psm.aerials_lost,0))>0 then round(sum(coalesce(psm.aerials_won,0))::numeric*100/sum(coalesce(psm.aerials_won,0)+coalesce(psm.aerials_lost,0)),2) else null end,
      round(avg(coalesce(psm.fouls,0))::numeric,2),
      round(avg(coalesce(psm.fouls_drawn,0))::numeric,2),
      round(avg(coalesce(psm.dribbled_past,0))::numeric,2),
      round(avg(coalesce(psm.clearances,0))::numeric,2),
      round(avg(coalesce(psm.long_balls,0))::numeric,2),
      round(avg(coalesce(psm.long_balls_won,0))::numeric,2),
      case when sum(coalesce(psm.long_balls,0))>0 then round(sum(coalesce(psm.long_balls_won,0))::numeric*100/sum(coalesce(psm.long_balls,0)),2) else null end,
      round(avg(coalesce(psm.backward_passes,0))::numeric,2),
      round(avg(coalesce(psm.possession_lost,0))::numeric,2),
      round(avg(coalesce(psm.ball_recovery,0))::numeric,2),
      round(avg(psm.rating)::numeric,2),
      round(avg(coalesce(psm.saves,0))::numeric,2),
      round(avg(coalesce(psm.yellow_cards,0))::numeric,2),
      round(avg(coalesce(psm.red_cards,0))::numeric,2),
      round(avg(coalesce(psm.offsides,0))::numeric,2),
      round(avg(coalesce(psm.hit_woodwork,0))::numeric,2),
      round(avg(coalesce(psm.blocked_shots,0))::numeric,2),
      round(avg(coalesce(psm.shots_blocked,0))::numeric,2),
      round(avg(coalesce(psm.total_crosses,0))::numeric,2),
      round(avg(coalesce(psm.accurate_crosses,0))::numeric,2),
      round(avg(coalesce(psm.through_balls,0))::numeric,2),
      round(avg(coalesce(psm.through_balls_won,0))::numeric,2),
      round(avg(coalesce(psm.second_yellow_cards,0))::numeric,2),
      round(avg(coalesce(psm.injuries,0))::numeric,2),
      round(avg(coalesce(psm.substitutions,0))::numeric,2),
      round(avg(coalesce(psm.dispossessed,0))::numeric,2),
      round(avg(coalesce(psm.goals_conceded,0))::numeric,2),
      round(avg(coalesce(psm.cleansheets,0))::numeric,2),
      round(avg(coalesce(psm.saves_inside_box,0))::numeric,2),
      round(avg(coalesce(psm.big_chances_created,0))::numeric,2),
      round(avg(coalesce(psm.big_chances_missed,0))::numeric,2),
      round(avg(coalesce(psm.penalties_taken,0))::numeric,2),
      round(avg(coalesce(psm.penalties_scored,0))::numeric,2),
      round(avg(coalesce(psm.penalties_missed,0))::numeric,2),
      round(avg(coalesce(psm.penalties_saved,0))::numeric,2),
      round(avg(coalesce(psm.expected_goals,0))::numeric,3),
      round(avg(coalesce(psm.expected_goals_on_target,0))::numeric,3),
      round(avg(coalesce(psm.expected_assists,0))::numeric,3),
      round(avg(coalesce(psm.expected_goals_prevented,0))::numeric,3),
      round(avg(coalesce(psm.shots_blocked_offensive,0))::numeric,2),
      round(avg(coalesce(psm.shots_blocked_defensive,0))::numeric,2),
      round(avg(coalesce(psm.touches,0))::numeric,2),
      round(avg(coalesce(psm.aerials,0))::numeric,2),
      case when sum(coalesce(psm.total_duels,0))>0 then round(sum(coalesce(psm.duels_won,0))::numeric*100/sum(coalesce(psm.total_duels,0)),2) else null end,
      round(avg((psm.captain)::int)::numeric,2),
      now(), now()
    from public.player_stats_match psm
    join public.fixtures f on f.id = psm.fixture_id
    where psm.player_id = $1 and psm.player_team_id = $2
      and f.league_id = $3 and f.season_id = $4
      and f.status in ('FT','AET','FTP') and coalesce(psm.minutes_played,0) > 0
      and (%2$s)
    having count(*) > 0
    on conflict (player_id, team_id, league_id, season_id) do update set %3$s
  $q$;

  v_p90_tpl := $q$
    insert into public.%1$I (
      player_id, team_id, league_id, season_id, matches_played, minutes_played,
      goals_per90, assists_per90, shots_total_per90, shots_on_target_per90, shots_off_target_per90, key_passes_per90,
      accurate_passes_per90, accurate_passes_percentage_per90, passes_per90, passes_in_final_third_per90,
      dribble_attempts_per90, successful_dribbles_per90, interceptions_per90, tackles_per90, tackles_won_per90,
      tackles_won_percentage_per90, duels_won_per90, duels_lost_per90, total_duels_per90, aerials_won_per90,
      aerials_lost_per90, aerials_won_percentage_per90, fouls_per90, fouls_drawn_per90, dribbled_past_per90,
      clearances_per90, long_balls_per90, long_balls_won_per90, long_balls_won_percentage_per90, backward_passes_per90,
      possession_lost_per90, ball_recovery_per90, rating_per90, saves_per90, yellow_cards_per90, red_cards_per90,
      offsides_per90, hit_woodwork_per90, blocked_shots_per90, shots_blocked_per90, total_crosses_per90,
      accurate_crosses_per90, through_balls_per90, through_balls_won_per90, second_yellow_cards_per90, injuries_per90,
      substitutions_per90, dispossessed_per90, goals_conceded_per90, cleansheets_per90, saves_inside_box_per90,
      big_chances_created_per90, big_chances_missed_per90, penalties_taken_per90, penalties_scored_per90,
      penalties_missed_per90, penalties_saved_per90, expected_goals_per90, expected_goals_on_target_per90,
      expected_assists_per90, expected_goals_prevented_per90, captain_per90, touches_per90, shots_blocked_offensive_per90,
      shots_blocked_defensive_per90, aerials_per90, duels_won_percentage_per90,
      created_at, last_updated
    )
    select
      $1, $2, $3, $4, count(*), coalesce(sum(coalesce(psm.minutes_played,0)),0),
      round(coalesce(sum(coalesce(psm.goals,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.assists,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_total,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_on_target,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_off_target,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.key_passes,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.accurate_passes,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      case when sum(coalesce(psm.passes,0))>0 then round(sum(coalesce(psm.accurate_passes,0))::numeric*100/sum(coalesce(psm.passes,0)),2) else null end,
      round(coalesce(sum(coalesce(psm.passes,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.passes_in_final_third,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.dribble_attempts,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.successful_dribbles,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.interceptions,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.tackles,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.tackles_won,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      case when sum(coalesce(psm.tackles,0))>0 then round(sum(coalesce(psm.tackles_won,0))::numeric*100/sum(coalesce(psm.tackles,0)),2) else null end,
      round(coalesce(sum(coalesce(psm.duels_won,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.duels_lost,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.total_duels,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.aerials_won,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.aerials_lost,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      case when sum(coalesce(psm.aerials_won,0)+coalesce(psm.aerials_lost,0))>0 then round(sum(coalesce(psm.aerials_won,0))::numeric*100/sum(coalesce(psm.aerials_won,0)+coalesce(psm.aerials_lost,0)),2) else null end,
      round(coalesce(sum(coalesce(psm.fouls,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.fouls_drawn,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.dribbled_past,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.clearances,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.long_balls,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.long_balls_won,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      case when sum(coalesce(psm.long_balls,0))>0 then round(sum(coalesce(psm.long_balls_won,0))::numeric*100/sum(coalesce(psm.long_balls,0)),2) else null end,
      round(coalesce(sum(coalesce(psm.backward_passes,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.possession_lost,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.ball_recovery,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(avg(psm.rating)::numeric,2),
      round(coalesce(sum(coalesce(psm.saves,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.yellow_cards,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.red_cards,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.offsides,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.hit_woodwork,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.blocked_shots,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_blocked,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.total_crosses,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.accurate_crosses,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.through_balls,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.through_balls_won,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.second_yellow_cards,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.injuries,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.substitutions,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.dispossessed,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.goals_conceded,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.cleansheets,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.saves_inside_box,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.big_chances_created,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.big_chances_missed,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.penalties_taken,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.penalties_scored,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.penalties_missed,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.penalties_saved,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.expected_goals,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.expected_goals_on_target,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.expected_assists,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.expected_goals_prevented,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(avg((psm.captain)::int)::numeric,2),
      round(coalesce(sum(coalesce(psm.touches,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_blocked_offensive,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.shots_blocked_defensive,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      round(coalesce(sum(coalesce(psm.aerials,0)),0)::numeric*90/nullif(sum(coalesce(psm.minutes_played,0)),0),2),
      case when sum(coalesce(psm.total_duels,0))>0 then round(sum(coalesce(psm.duels_won,0))::numeric*100/sum(coalesce(psm.total_duels,0)),2) else null end,
      now(), now()
    from public.player_stats_match psm
    join public.fixtures f on f.id = psm.fixture_id
    where psm.player_id = $1 and psm.player_team_id = $2
      and f.league_id = $3 and f.season_id = $4
      and f.status in ('FT','AET','FTP') and coalesce(psm.minutes_played,0) > 0
      and (%2$s)
    having count(*) > 0
    on conflict (player_id, team_id, league_id, season_id) do update set %3$s
  $q$;

  -- GENERAL
  execute format(v_avg_tpl, 'player_general_stats',      'true', v_set_avg) using p_player_id, p_team_id, p_league_id, p_season_id;
  execute format(v_p90_tpl, 'player_general_stats_per90', 'true', v_set_p90) using p_player_id, p_team_id, p_league_id, p_season_id;

  -- HOME
  if coalesce(v_h,0) > 0 then
    execute format(v_avg_tpl, 'player_home_stats',      'f.home_team_id = $2', v_set_avg) using p_player_id, p_team_id, p_league_id, p_season_id;
    execute format(v_p90_tpl, 'player_home_stats_per90', 'f.home_team_id = $2', v_set_p90) using p_player_id, p_team_id, p_league_id, p_season_id;
  else
    delete from public.player_home_stats       where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_home_stats_per90 where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;

  -- AWAY
  if coalesce(v_a,0) > 0 then
    execute format(v_avg_tpl, 'player_away_stats',      'f.away_team_id = $2', v_set_avg) using p_player_id, p_team_id, p_league_id, p_season_id;
    execute format(v_p90_tpl, 'player_away_stats_per90', 'f.away_team_id = $2', v_set_p90) using p_player_id, p_team_id, p_league_id, p_season_id;
  else
    delete from public.player_away_stats       where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
    delete from public.player_away_stats_per90 where player_id=p_player_id and team_id=p_team_id and league_id=p_league_id and season_id=p_season_id;
  end if;
end;
$fn$;;
