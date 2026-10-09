-- Segnali empirici as-of per squadra (walk-forward, zero leakage):
-- ogni riga = una partita di una squadra, con gli hit-rate calcolati SOLO sulle
-- partite precedenti (stessa lega+stagione), totali / venue / ultime 5.
drop table if exists public.ai_backtest_signals;

create table public.ai_backtest_signals as
with base as (
  select
    tm.fixture_id, tm.team_id, tm.league_id, tm.season_id, tm.date, tm.at_home,
    ((tm.gf + tm.ga) > 1.5)::int as o15,
    ((tm.gf + tm.ga) > 2.5)::int as o25,
    ((tm.gf + tm.ga) > 3.5)::int as o35,
    (tm.gf > 0 and tm.ga > 0)::int as btts,
    (tm.gf > tm.ga)::int as win,
    (tm.gf = tm.ga)::int as draw,
    case when tm.gf1h is null or tm.ga1h is null then null
         else ((tm.gf1h + tm.ga1h) > 0.5)::int end as o05h,
    case when tm.gf1h is null or tm.ga1h is null then null
         else ((tm.gf1h + tm.ga1h) > 1.5)::int end as o15h,
    case when tm.gf1h is null or tm.ga1h is null then null
         else (tm.gf1h > tm.ga1h)::int end as win1h,
    case when tm.gf1h is null or tm.ga1h is null then null
         else (tm.gf1h = tm.ga1h)::int end as draw1h
  from public.ai_backtest_team_matches tm
)
select
  fixture_id, team_id, league_id, season_id, date, at_home,

  count(*)        over w_all as n_all,
  avg(o15::float8)  over w_all as o15_all,
  avg(o25::float8)  over w_all as o25_all,
  avg(o35::float8)  over w_all as o35_all,
  avg(btts::float8) over w_all as btts_all,
  avg(win::float8)  over w_all as win_all,
  avg(draw::float8) over w_all as draw_all,

  count(*)        over w_ven as n_ven,
  avg(o15::float8)  over w_ven as o15_ven,
  avg(o25::float8)  over w_ven as o25_ven,
  avg(o35::float8)  over w_ven as o35_ven,
  avg(btts::float8) over w_ven as btts_ven,
  avg(win::float8)  over w_ven as win_ven,
  avg(draw::float8) over w_ven as draw_ven,

  count(*)        over w_l5 as n_l5,
  avg(o15::float8)  over w_l5 as o15_l5,
  avg(o25::float8)  over w_l5 as o25_l5,
  avg(o35::float8)  over w_l5 as o35_l5,
  avg(btts::float8) over w_l5 as btts_l5,
  avg(win::float8)  over w_l5 as win_l5,
  avg(draw::float8) over w_l5 as draw_l5,

  count(o05h)          over w_all as n1h_all,
  avg(o05h::float8)    over w_all as o05h_all,
  avg(o15h::float8)    over w_all as o15h_all,
  avg(win1h::float8)   over w_all as win1h_all,
  avg(draw1h::float8)  over w_all as draw1h_all

from base
window
  w_all as (partition by team_id, league_id, season_id order by date, fixture_id
            rows between unbounded preceding and 1 preceding),
  w_ven as (partition by team_id, league_id, season_id, at_home order by date, fixture_id
            rows between unbounded preceding and 1 preceding),
  w_l5  as (partition by team_id, league_id, season_id order by date, fixture_id
            rows between 5 preceding and 1 preceding);

create index ai_backtest_signals_fx_idx on public.ai_backtest_signals (fixture_id, at_home);;
