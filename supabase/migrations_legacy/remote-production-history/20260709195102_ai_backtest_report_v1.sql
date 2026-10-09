-- Report del backtest prediction-only (walk-forward 3 stagioni, senza quote).
drop table if exists public.ai_backtest_report;
drop table if exists public.ai_backtest_calibration;

create table public.ai_backtest_report (
  mode text not null,            -- 'prediction_only' | 'betting'
  dimension text not null,       -- 'class' | 'market_class' | 'season' | 'league' | 'prob_band' | 'conf_band' | 'market'
  dim_value text not null,
  market_key text,
  n integer,
  wins integer,
  pushes integer,
  win_rate numeric,
  avg_p numeric,
  brier numeric,
  extra jsonb,
  created_at timestamptz default now()
);

create table public.ai_backtest_calibration as
select market_key,
       width_bucket(p, 0, 1, 10) as bucket,
       round((width_bucket(p, 0, 1, 10) - 1) * 0.1, 1) as p_low,
       round(width_bucket(p, 0, 1, 10) * 0.1, 1) as p_high,
       count(won) as n,
       round(avg(p)::numeric, 4) as avg_p,
       round(avg(won::int)::numeric, 4) as actual_rate,
       round((avg(won::int) - avg(p))::numeric, 4) as gap
from public.ai_backtest_decisions
where won is not null
group by 1, 2
order by 1, 2;

-- classe (globale)
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'class', decision_class, null,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
group by decision_class;

-- mercato x classe
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'market_class', decision_class, market_key,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
group by market_key, decision_class;

-- stagione (solo classi giocabili)
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'season', yr::text, market_key,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
where decision_class in ('BET_LEGGERA','BET_SOLIDA','BET_PREMIUM')
group by yr, market_key;

-- campionato (solo classi giocabili)
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'league', league_id::text, null,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
where decision_class in ('BET_LEGGERA','BET_SOLIDA','BET_PREMIUM')
group by league_id;

-- fascia di probabilita (tutte le selezioni)
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'prob_band',
       case when p >= 0.85 then '85+' when p >= 0.75 then '75-85' when p >= 0.65 then '65-75'
            when p >= 0.55 then '55-65' when p >= 0.45 then '45-55' else '<45' end,
       null,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
group by 3;

-- fascia di confidence (tutte le selezioni)
insert into public.ai_backtest_report (mode, dimension, dim_value, market_key, n, wins, pushes, win_rate, avg_p, brier)
select 'prediction_only', 'conf_band',
       case when confidence_score >= 90 then '90+' when confidence_score >= 80 then '80-90'
            when confidence_score >= 70 then '70-80' when confidence_score >= 60 then '60-70' else '<60' end,
       null,
       count(won), sum(won::int), count(*) - count(won),
       round(avg(won::int)::numeric, 4), round(avg(p)::numeric, 4),
       round(avg((p - won::int)^2)::numeric, 5)
from public.ai_backtest_decisions
group by 3;;
