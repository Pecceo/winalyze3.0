-- Betting backtest: de-vig ricostruito dai gruppi di selezioni emesse,
-- gate v4 retro-applicato (blend, market policy, min_edge per skill, quota 1.30-5.00).
drop table if exists public.ai_backtest_betting;

create table public.ai_backtest_betting as
with base as (
  select
    pe.id, pe.fixture_id, pe.league_id, pe.market_key, pe.selection_key,
    coalesce(pe.line_key, 'base') as line_key,
    pe.bookmaker_id_at_emit,
    pe.odds_at_emit::float8 as odd,
    pe.settlement_status, pe.settled_at, pe.emitted_at,
    coalesce(pe.prob_cal, pe.prob)::float8 as p_model,
    (pe.calibration_applied = true or pe.has_calibration = true) as calibrated
  from public.prediction_emissions pe
  where pe.raw_model_version = 'ai_v1'
    and pe.settlement_status in ('win','loss')
    and pe.odds_at_emit is not null and pe.odds_at_emit > 1.01
    and coalesce(pe.prob_cal, pe.prob) is not null
    and coalesce(pe.minutes_to_kickoff_at_emit, 1) > 0
),
grouped as (
  select b.*,
    sum(1.0 / b.odd) over w as sum_implied,
    count(*) over w as legs,
    case when b.market_key like 'DOUBLE_CHANCE%' then 2.0 else 1.0 end as novig_target,
    case when b.market_key in ('FULLTIME_RESULT','HALF_TIME_RESULT','SECOND_HALF_RESULT')
           or b.market_key like 'DOUBLE_CHANCE%' then 3 else 2 end as legs_expected
  from base b
  window w as (partition by b.fixture_id, b.market_key, b.line_key, b.bookmaker_id_at_emit)
),
devigged as (
  select g.*,
    case when g.legs = g.legs_expected
              and g.sum_implied / g.novig_target between 1.005 and 1.35
         then (1.0 / g.odd) / (g.sum_implied / g.novig_target)
         else null end as p_novig,
    case
      when g.market_key in ('FULLTIME_RESULT','DOUBLE_CHANCE','DRAW_NO_BET') then 0.30
      when g.market_key in ('GOALS_OU_1H','BTTS_1H','BTTS_2H','SECOND_HALF_RESULT',
                            'DOUBLE_CHANCE_1H','DOUBLE_CHANCE_2H','DRAW_NO_BET_1H',
                            'DRAW_NO_BET_2H','HALF_TIME_FULL_TIME') then 0.15
      when g.market_key like 'ODD_EVEN%' then 0.10
      else 0.20
    end as w_model,
    case
      when g.market_key in ('HOME_TEAM_GOALS','AWAY_TEAM_GOALS','GOALS_OU_1H',
                            'HALF_TIME_FULL_TIME','RESULT_TOTAL_GOALS') then 'blocked'
      when g.market_key in ('FULLTIME_RESULT','DOUBLE_CHANCE','DRAW_NO_BET') then 'skill'
      when g.market_key in ('WIN_TO_NIL','TEAM_CLEAN_SHEET','ODD_EVEN','ODD_EVEN_1H','ODD_EVEN_2H',
                            'BTTS_1H','BTTS_2H','HALF_TIME_RESULT','SECOND_HALF_RESULT',
                            'DOUBLE_CHANCE_1H','DOUBLE_CHANCE_2H','DRAW_NO_BET_1H','DRAW_NO_BET_2H') then 'restricted'
      else 'no_skill'
    end as skill_class
  from grouped g
),
blended as (
  select d.*,
    case when d.p_novig is not null
         then d.w_model * d.p_model + (1 - d.w_model) * d.p_novig
         else null end as p_blend
  from devigged d
),
gated as (
  select bl.*,
    (bl.p_blend - 1.0 / bl.odd) as edge_blend,
    (bl.p_blend * bl.odd - 1) as ev_blend,
    (bl.p_blend is not null
     and bl.calibrated
     and bl.skill_class <> 'blocked'
     and bl.odd between 1.30 and 5.00
     and (bl.p_blend - 1.0 / bl.odd) >= case bl.skill_class when 'skill' then 0.02
                                             when 'restricted' then 0.05 else 0.03 end
     and (bl.p_blend * bl.odd - 1) > 0) as v4_pick,
    -- gate "vecchio": edge del modello calibrato positivo, senza blend ne policy
    (bl.calibrated and (bl.p_model - 1.0 / bl.odd) > 0 and (bl.p_model * bl.odd - 1) > 0) as old_pick
  from blended bl
)
select gt.*,
  case when gt.settlement_status = 'win' then gt.odd - 1 else -1 end as pnl_flat,
  case when gt.p_blend is null then 0
       else greatest(0, least(0.02, ((gt.p_blend * (gt.odd - 1) - (1 - gt.p_blend)) / nullif(gt.odd - 1, 0)) / 8.0)) * 100
  end as stake_kelly_units,
  case when gt.p_blend is null then 0
       when gt.settlement_status = 'win'
       then greatest(0, least(0.02, ((gt.p_blend * (gt.odd - 1) - (1 - gt.p_blend)) / nullif(gt.odd - 1, 0)) / 8.0)) * 100 * (gt.odd - 1)
       else -greatest(0, least(0.02, ((gt.p_blend * (gt.odd - 1) - (1 - gt.p_blend)) / nullif(gt.odd - 1, 0)) / 8.0)) * 100
  end as pnl_kelly
from gated gt;

create index ai_backtest_betting_idx on public.ai_backtest_betting (v4_pick, market_key);;
