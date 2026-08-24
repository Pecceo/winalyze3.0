-- Betting backtest su quote reali (odds_at_emit congelate all'emissione).
-- Retro-applica il decision layer v4: blend modello/mercato de-viggato,
-- market policy dal backtest (blocked/skill/restricted), min_edge per classe,
-- range quota 1.30-5.00, solo emissioni pre-match.
drop table if exists public.ai_backtest_betting;

create table public.ai_backtest_betting as
with base as (
  select
    pe.id, pe.fixture_id, pe.league_id, pe.market_key, pe.selection_key,
    pe.odds_at_emit::float8 as odd,
    pe.settlement_status, pe.settled_at, pe.emitted_at,
    coalesce(pe.prob_cal, pe.prob_raw)::float8 as p_model,
    pe.fair_prob_novig::float8 as p_novig,
    case
      when pe.market_key in ('FULLTIME_RESULT','DOUBLE_CHANCE','DRAW_NO_BET') then 0.30
      when pe.market_key in ('GOALS_OU_1H','BTTS_1H','BTTS_2H','SECOND_HALF_RESULT',
                             'DOUBLE_CHANCE_1H','DOUBLE_CHANCE_2H','DRAW_NO_BET_1H',
                             'DRAW_NO_BET_2H','HALF_TIME_FULL_TIME') then 0.15
      when pe.market_key like 'ODD_EVEN%' then 0.10
      else 0.20
    end as w_model,
    case
      when pe.market_key in ('HOME_TEAM_GOALS','AWAY_TEAM_GOALS','GOALS_OU_1H',
                             'HALF_TIME_FULL_TIME','RESULT_TOTAL_GOALS') then 'blocked'
      when pe.market_key in ('FULLTIME_RESULT','DOUBLE_CHANCE','DRAW_NO_BET') then 'skill'
      when pe.market_key in ('WIN_TO_NIL','TEAM_CLEAN_SHEET','ODD_EVEN','ODD_EVEN_1H','ODD_EVEN_2H',
                             'BTTS_1H','BTTS_2H','HALF_TIME_RESULT','SECOND_HALF_RESULT',
                             'DOUBLE_CHANCE_1H','DOUBLE_CHANCE_2H','DRAW_NO_BET_1H','DRAW_NO_BET_2H') then 'restricted'
      else 'no_skill'
    end as skill_class
  from public.prediction_emissions pe
  where pe.raw_model_version = 'ai_v1'
    and pe.settlement_status in ('win','loss')
    and pe.odds_at_emit is not null and pe.odds_at_emit > 1.01
    and pe.fair_prob_novig is not null
    and coalesce(pe.minutes_to_kickoff_at_emit, 1) > 0
    and pe.calibration_applied = true
),
blended as (
  select b.*,
    (b.w_model * b.p_model + (1 - b.w_model) * b.p_novig) as p_blend,
    case b.skill_class when 'skill' then 0.02 when 'restricted' then 0.05
         when 'blocked' then 999 else 0.03 end as min_edge
  from base b
),
gated as (
  select bl.*,
    (bl.p_blend - 1.0 / bl.odd) as edge_blend,
    (bl.p_blend * bl.odd - 1) as ev_blend,
    (bl.skill_class <> 'blocked'
     and bl.odd between 1.30 and 5.00
     and (bl.p_blend - 1.0 / bl.odd) >= case bl.skill_class when 'skill' then 0.02
                                             when 'restricted' then 0.05 else 0.03 end
     and (bl.p_blend * bl.odd - 1) > 0) as v4_pick,
    -- confronto: gate "vecchio" = edge calibrato puro positivo, senza policy ne blend
    ((bl.p_model - 1.0 / bl.odd) > 0 and (bl.p_model * bl.odd - 1) > 0) as old_pick
  from blended bl
)
select g.*,
  case when g.settlement_status = 'win' then g.odd - 1 else -1 end as pnl_flat,
  greatest(0, least(0.02, ((g.p_blend * (g.odd - 1) - (1 - g.p_blend)) / nullif(g.odd - 1, 0)) / 8.0)) * 100 as stake_kelly_units,
  case when g.settlement_status = 'win'
       then greatest(0, least(0.02, ((g.p_blend * (g.odd - 1) - (1 - g.p_blend)) / nullif(g.odd - 1, 0)) / 8.0)) * 100 * (g.odd - 1)
       else -greatest(0, least(0.02, ((g.p_blend * (g.odd - 1) - (1 - g.p_blend)) / nullif(g.odd - 1, 0)) / 8.0)) * 100
  end as pnl_kelly
from gated g;

create index ai_backtest_betting_idx on public.ai_backtest_betting (v4_pick, market_key);;
