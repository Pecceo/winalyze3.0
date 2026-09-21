-- Dispatcher: ricalcola tutti i giocatori di una fixture nel suo contesto corrente
create or replace function public.refresh_player_stats_for_fixture(p_fixture_id integer)
returns void language plpgsql as $$
declare v_l int; v_s int; r record;
begin
  select league_id, season_id into v_l, v_s from public.fixtures where id = p_fixture_id;
  if v_l is null or v_s is null then return; end if;
  for r in
    select distinct player_id, player_team_id
    from public.player_stats_match
    where fixture_id = p_fixture_id and player_team_id is not null
  loop
    perform public.recompute_player_aggregates_for_player_team(r.player_id, r.player_team_id, v_l, v_s);
  end loop;
end;
$$;

-- Variante: ricalcola i giocatori di una fixture contro un contesto (league,season) esplicito
-- usata quando una fixture cambia lega/stagione (va ripulito anche il vecchio contesto)
create or replace function public.refresh_player_stats_for_fixture_ctx(
  p_fixture_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
declare r record;
begin
  if p_league_id is null or p_season_id is null then return; end if;
  for r in
    select distinct player_id, player_team_id
    from public.player_stats_match
    where fixture_id = p_fixture_id and player_team_id is not null
  loop
    perform public.recompute_player_aggregates_for_player_team(r.player_id, r.player_team_id, p_league_id, p_season_id);
  end loop;
end;
$$;

-- ============ REBUILD MANUALI ============

create or replace function public.rebuild_team_stats_for_team(
  p_team_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
begin
  perform public.recompute_team_stats_for_team(p_team_id, p_league_id, p_season_id);
end;
$$;

create or replace function public.rebuild_team_stats_for_league_season(
  p_league_id integer, p_season_id integer)
returns integer language plpgsql as $$
declare r record; n int := 0;
begin
  for r in
    select team_id from (
      select home_team_id as team_id from public.fixtures
        where league_id=p_league_id and season_id=p_season_id and status in ('FT','AET','FTP') and home_team_id is not null
      union
      select away_team_id from public.fixtures
        where league_id=p_league_id and season_id=p_season_id and status in ('FT','AET','FTP') and away_team_id is not null
    ) t
  loop
    perform public.recompute_team_stats_for_team(r.team_id, p_league_id, p_season_id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.rebuild_player_stats_for_player(
  p_player_id integer, p_team_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
begin
  -- ricalcola medie E per90 (vengono sempre aggiornati insieme)
  perform public.recompute_player_aggregates_for_player_team(p_player_id, p_team_id, p_league_id, p_season_id);
end;
$$;

-- Alias esplicito per90 (il per90 e' sempre ricalcolato dentro la recompute)
create or replace function public.rebuild_player_stats_per90_for_player(
  p_player_id integer, p_team_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
begin
  perform public.recompute_player_aggregates_for_player_team(p_player_id, p_team_id, p_league_id, p_season_id);
end;
$$;

create or replace function public.rebuild_player_stats_for_league_season(
  p_league_id integer, p_season_id integer)
returns integer language plpgsql as $$
declare r record; n int := 0;
begin
  for r in
    select distinct psm.player_id, psm.player_team_id
    from public.player_stats_match psm
    join public.fixtures f on f.id = psm.fixture_id
    where f.league_id=p_league_id and f.season_id=p_season_id
      and f.status in ('FT','AET','FTP') and coalesce(psm.minutes_played,0) > 0
      and psm.player_team_id is not null
  loop
    perform public.recompute_player_aggregates_for_player_team(r.player_id, r.player_team_id, p_league_id, p_season_id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Alias per90 a livello lega/stagione
create or replace function public.rebuild_player_stats_per90_for_league_season(
  p_league_id integer, p_season_id integer)
returns integer language plpgsql as $$
begin
  return public.rebuild_player_stats_for_league_season(p_league_id, p_season_id);
end;
$$;

create or replace function public.rebuild_all_stats_for_league_season(
  p_league_id integer, p_season_id integer)
returns text language plpgsql as $$
declare n_t int; n_p int;
begin
  n_t := public.rebuild_team_stats_for_league_season(p_league_id, p_season_id);
  n_p := public.rebuild_player_stats_for_league_season(p_league_id, p_season_id);
  return format('league=%s season=%s -> teams=%s players=%s', p_league_id, p_season_id, n_t, n_p);
end;
$$;

create or replace function public.rebuild_all_stats()
returns text language plpgsql as $$
declare r record; n_ctx int := 0; n_t bigint := 0; n_p bigint := 0;
begin
  for r in
    select distinct league_id, season_id
    from public.fixtures
    where status in ('FT','AET','FTP') and league_id is not null and season_id is not null
  loop
    n_t := n_t + public.rebuild_team_stats_for_league_season(r.league_id, r.season_id);
    n_p := n_p + public.rebuild_player_stats_for_league_season(r.league_id, r.season_id);
    n_ctx := n_ctx + 1;
  end loop;
  return format('contexts=%s team_rebuilds=%s player_rebuilds=%s', n_ctx, n_t, n_p);
end;
$$;;
