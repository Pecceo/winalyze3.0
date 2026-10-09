-- Rimuovo righe con contesto incompleto (NULL league/season): spazzatura non chiavabile a 4 col
delete from public.player_general_stats       where league_id is null or season_id is null;
delete from public.player_home_stats          where league_id is null or season_id is null;
delete from public.player_away_stats          where league_id is null or season_id is null;
delete from public.player_general_stats_per90 where league_id is null or season_id is null;
delete from public.player_home_stats_per90    where league_id is null or season_id is null;
delete from public.player_away_stats_per90    where league_id is null or season_id is null;

-- Drop indici unique ridondanti (partial + duplicati a 4 col)
drop index if exists public.player_general_stats_uq4_partial;
drop index if exists public.uq_pgs_player_team_season_league;
drop index if exists public.uq_player_general_stats_seas_leag;
drop index if exists public.player_home_stats_uq4_partial;
drop index if exists public.uq_phs_player_team_season_league;
drop index if exists public.uq_player_home_stats_seas_leag;
drop index if exists public.player_away_stats_uq4_partial;
drop index if exists public.uq_pas_player_team_season_league;
drop index if exists public.player_general_stats_per90_uq4_partial;
drop index if exists public.uq_pgs90_player_team_season_league;
drop index if exists public.uq_player_general_stats_p90_seas_leag;
drop index if exists public.player_home_stats_per90_uq4_partial;
drop index if exists public.uq_phs90_player_team_season_league;
drop index if exists public.uq_player_home_stats_p90_seas_leag;
drop index if exists public.player_away_stats_per90_uq4_partial;
drop index if exists public.uq_pas90_player_team_season_league;
drop index if exists public.uq_player_away_stats_p90_seas_leag;

-- Cambio PK: da (player_id, team_id) a (player_id, team_id, league_id, season_id)
alter table public.player_general_stats       drop constraint if exists player_general_stats_pkey;
alter table public.player_general_stats       add  constraint player_general_stats_pkey       primary key (player_id, team_id, league_id, season_id);
alter table public.player_home_stats          drop constraint if exists player_home_stats_pkey;
alter table public.player_home_stats          add  constraint player_home_stats_pkey          primary key (player_id, team_id, league_id, season_id);
alter table public.player_away_stats          drop constraint if exists player_away_stats_pkey;
alter table public.player_away_stats          add  constraint player_away_stats_pkey          primary key (player_id, team_id, league_id, season_id);
alter table public.player_general_stats_per90 drop constraint if exists player_general_stats_per90_pkey;
alter table public.player_general_stats_per90 add  constraint player_general_stats_per90_pkey primary key (player_id, team_id, league_id, season_id);
alter table public.player_home_stats_per90    drop constraint if exists player_home_stats_per90_pkey;
alter table public.player_home_stats_per90    add  constraint player_home_stats_per90_pkey    primary key (player_id, team_id, league_id, season_id);
alter table public.player_away_stats_per90    drop constraint if exists player_away_stats_per90_pkey;
alter table public.player_away_stats_per90    add  constraint player_away_stats_per90_pkey    primary key (player_id, team_id, league_id, season_id);;
