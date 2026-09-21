-- FIX lambda primo tempo (audit 2026-07-04): il modello 1H usava solo il fallback
-- league_avg*0.45 perche' il contesto non forniva medie 1H reali -> GOALS_OU_1H con
-- edge dichiarati ~16% e ROI -5.9%. Questa funzione fornisce le medie 1H vere
-- (da fixtures.ht_home/ht_away, stessa lega+stagione, solo partite precedenti).
-- I nomi campo combaciano con quelli che "Build Expected Goals" cerca (suffisso _1h).
create or replace function public.get_fixture_1h_goal_context(p_fixture_id integer)
returns table(
  home_home_avg_goals_for_1h numeric,
  home_home_avg_goals_against_1h numeric,
  home_general_avg_goals_for_1h numeric,
  home_general_avg_goals_against_1h numeric,
  home_last5_home_avg_goals_for_1h numeric,
  home_last5_home_avg_goals_against_1h numeric,
  home_last10_home_avg_goals_for_1h numeric,
  home_last10_home_avg_goals_against_1h numeric,
  away_away_avg_goals_for_1h numeric,
  away_away_avg_goals_against_1h numeric,
  away_general_avg_goals_for_1h numeric,
  away_general_avg_goals_against_1h numeric,
  away_last5_away_avg_goals_for_1h numeric,
  away_last5_away_avg_goals_against_1h numeric,
  away_last10_away_avg_goals_for_1h numeric,
  away_last10_away_avg_goals_against_1h numeric,
  league_avg_goals_for_1h numeric
)
language sql
stable
as $function$
with fx as (
  select f.id, f.league_id, f.season_id, f.home_team_id, f.away_team_id, f.date
  from public.fixtures f
  where f.id = p_fixture_id
),
fin as (
  select f2.home_team_id, f2.away_team_id, f2.ht_home, f2.ht_away, f2.date
  from public.fixtures f2, fx
  where f2.league_id = fx.league_id
    and f2.season_id = fx.season_id
    and f2.date < fx.date
    and f2.ht_home is not null and f2.ht_away is not null
    and upper(coalesce(f2.status,'')) in ('FT','AET','PEN')
),
home_team as (
  select case when m.home_team_id = fx.home_team_id then m.ht_home else m.ht_away end as gf,
         case when m.home_team_id = fx.home_team_id then m.ht_away else m.ht_home end as ga,
         (m.home_team_id = fx.home_team_id) as at_home,
         m.date
  from fin m, fx
  where m.home_team_id = fx.home_team_id or m.away_team_id = fx.home_team_id
),
away_team as (
  select case when m.home_team_id = fx.away_team_id then m.ht_home else m.ht_away end as gf,
         case when m.home_team_id = fx.away_team_id then m.ht_away else m.ht_home end as ga,
         (m.home_team_id = fx.away_team_id) as at_home,
         m.date
  from fin m, fx
  where m.home_team_id = fx.away_team_id or m.away_team_id = fx.away_team_id
)
select
  (select avg(gf) from home_team where at_home),
  (select avg(ga) from home_team where at_home),
  (select avg(gf) from home_team),
  (select avg(ga) from home_team),
  (select avg(t.gf) from (select gf from home_team where at_home order by date desc limit 5) t),
  (select avg(t.ga) from (select ga from home_team where at_home order by date desc limit 5) t),
  (select avg(t.gf) from (select gf from home_team where at_home order by date desc limit 10) t),
  (select avg(t.ga) from (select ga from home_team where at_home order by date desc limit 10) t),
  (select avg(gf) from away_team where not at_home),
  (select avg(ga) from away_team where not at_home),
  (select avg(gf) from away_team),
  (select avg(ga) from away_team),
  (select avg(t.gf) from (select gf from away_team where not at_home order by date desc limit 5) t),
  (select avg(t.ga) from (select ga from away_team where not at_home order by date desc limit 5) t),
  (select avg(t.gf) from (select gf from away_team where not at_home order by date desc limit 10) t),
  (select avg(t.ga) from (select ga from away_team where not at_home order by date desc limit 10) t),
  (select avg(ht_home + ht_away) / 2.0 from fin);   -- media gol 1H per squadra (per match)
$function$;

-- Le stesse feature 1H entrano negli snapshot (fn_upsert_feature_snapshot le mappa per nome)
alter table public.feature_snapshots
  add column if not exists home_home_avg_goals_for_1h numeric,
  add column if not exists home_home_avg_goals_against_1h numeric,
  add column if not exists home_general_avg_goals_for_1h numeric,
  add column if not exists home_general_avg_goals_against_1h numeric,
  add column if not exists home_last5_home_avg_goals_for_1h numeric,
  add column if not exists home_last5_home_avg_goals_against_1h numeric,
  add column if not exists home_last10_home_avg_goals_for_1h numeric,
  add column if not exists home_last10_home_avg_goals_against_1h numeric,
  add column if not exists away_away_avg_goals_for_1h numeric,
  add column if not exists away_away_avg_goals_against_1h numeric,
  add column if not exists away_general_avg_goals_for_1h numeric,
  add column if not exists away_general_avg_goals_against_1h numeric,
  add column if not exists away_last5_away_avg_goals_for_1h numeric,
  add column if not exists away_last5_away_avg_goals_against_1h numeric,
  add column if not exists away_last10_away_avg_goals_for_1h numeric,
  add column if not exists away_last10_away_avg_goals_against_1h numeric,
  add column if not exists league_avg_goals_for_1h numeric;;
