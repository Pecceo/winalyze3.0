-- 1) Drop trigger duplicati / sottosistemi gol frammentati (folded nella nuova recompute_team_stats_for_team)
drop trigger if exists trg_refresh_team_away_goals_on_fixtures on public.fixtures;
drop trigger if exists trg_refresh_team_goals_on_fixtures on public.fixtures;
drop trigger if exists trg_refresh_team_stats_on_fixtures_upd on public.fixtures;
drop trigger if exists trg_team_stats_fix_upd on public.fixtures;
drop trigger if exists trg_refresh_team_stats_on_ms_del on public.match_statistics;
drop trigger if exists trg_refresh_team_stats_on_ms_ins on public.match_statistics;
drop trigger if exists trg_refresh_team_stats_on_ms_upd on public.match_statistics;

-- 2) Drop trigger-function ora orfane
drop function if exists public.trg_ms_refresh_team_after_insert();
drop function if exists public.trg_ms_refresh_team_after_update();
drop function if exists public.trg_ms_refresh_team_after_delete();
drop function if exists public.trg_fixtures_refresh_team_after_update();
drop function if exists public.trg_team_stats_fix_after_update();
drop function if exists public.trg_refresh_team_goals_on_fixture_change();
drop function if exists public.trg_refresh_team_away_goals_on_fixture_change();
drop function if exists public.trg_refresh_player_stats_match_refresh();

-- 3) Neutralizzo codice vecchio/morto con wrapper sicuri verso la nuova logica
--    (non droppo: se app/n8n li chiama, continuano a funzionare correttamente)
create or replace function public.recompute_team_goals_stats(
  p_team_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
begin
  perform public.recompute_team_stats_for_team(p_team_id, p_league_id, p_season_id);
end;
$$;

create or replace function public.refresh_team_away_goals_stats(
  p_team_id integer, p_league_id integer, p_season_id integer)
returns void language plpgsql as $$
begin
  perform public.recompute_team_stats_for_team(p_team_id, p_league_id, p_season_id);
end;
$$;

create or replace function public.refresh_team_stats_for_fixture(p_fixture_id integer)
returns void language plpgsql as $$
begin
  perform public.update_team_stats_for_fixture(p_fixture_id);
end;
$$;

create or replace function public.refresh_team_stats_from_fixture(p_fixture_id integer)
returns void language plpgsql as $$
begin
  perform public.update_team_stats_for_fixture(p_fixture_id);
end;
$$;

create or replace function public.refresh_player_per90_stats()
returns void language plpgsql as $$
begin
  -- Deprecata: i per90 sono ora ricalcolati insieme alle medie dai trigger.
  -- Mantenuta come full-rebuild manuale sicuro (niente piu' truncate).
  perform public.rebuild_all_stats();
end;
$$;

-- 4) Trigger UNICO su fixtures: ricalcolo team + giocatori (vecchio e nuovo contesto)
create or replace function public.trg_fixtures_stats_sync()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.home_team_id is not null then perform public.recompute_team_stats_for_team(old.home_team_id, old.league_id, old.season_id); end if;
    if old.away_team_id is not null then perform public.recompute_team_stats_for_team(old.away_team_id, old.league_id, old.season_id); end if;
    perform public.refresh_player_stats_for_fixture_ctx(old.id, old.league_id, old.season_id);
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if (new.status      is distinct from old.status)
       or (new.score_home   is distinct from old.score_home)
       or (new.score_away   is distinct from old.score_away)
       or (new.home_team_id is distinct from old.home_team_id)
       or (new.away_team_id is distinct from old.away_team_id)
       or (new.league_id    is distinct from old.league_id)
       or (new.season_id    is distinct from old.season_id)
       or (new.date         is distinct from old.date) then
      -- nuovo contesto
      if new.home_team_id is not null then perform public.recompute_team_stats_for_team(new.home_team_id, new.league_id, new.season_id); end if;
      if new.away_team_id is not null then perform public.recompute_team_stats_for_team(new.away_team_id, new.league_id, new.season_id); end if;
      perform public.refresh_player_stats_for_fixture_ctx(new.id, new.league_id, new.season_id);
      -- vecchio contesto, solo se cambia squadra/lega/stagione
      if (old.league_id is distinct from new.league_id)
         or (old.season_id is distinct from new.season_id)
         or (old.home_team_id is distinct from new.home_team_id)
         or (old.away_team_id is distinct from new.away_team_id) then
        if old.home_team_id is not null then perform public.recompute_team_stats_for_team(old.home_team_id, old.league_id, old.season_id); end if;
        if old.away_team_id is not null then perform public.recompute_team_stats_for_team(old.away_team_id, old.league_id, old.season_id); end if;
        perform public.refresh_player_stats_for_fixture_ctx(old.id, old.league_id, old.season_id);
      end if;
    end if;
    return new;
  end if;

  -- INSERT
  if new.home_team_id is not null then perform public.recompute_team_stats_for_team(new.home_team_id, new.league_id, new.season_id); end if;
  if new.away_team_id is not null then perform public.recompute_team_stats_for_team(new.away_team_id, new.league_id, new.season_id); end if;
  perform public.refresh_player_stats_for_fixture_ctx(new.id, new.league_id, new.season_id);
  return new;
end;
$$;

drop trigger if exists trg_fixtures_stats_sync on public.fixtures;
create trigger trg_fixtures_stats_sync
  after insert or update or delete on public.fixtures
  for each row execute function public.trg_fixtures_stats_sync();;
