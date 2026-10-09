-- Bound the WinAI dashboard read model before joins, recursion, and JSON aggregation.
-- The published JSON keys stay unchanged; summaries and charts now describe the
-- latest 500 settled predictions from the last 365 days and the latest 24 runs.

-- Fail the migration instead of waiting indefinitely for a production lock.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create index if not exists idx_prediction_ai_dashboard_settled_latest
  on public.prediction_ai (updated_at desc, id desc)
  include (is_winning, odd, edge, expected_value)
  where is_winning in ('win', 'loss', 'void');

create index if not exists idx_prediction_calibration_runs_dashboard_latest
  on public.prediction_calibration_runs (created_at desc, id desc)
  include (activated_at);

create or replace function private.get_winai_dashboard_metrics()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog
as $$
  with recursive recent_settled as materialized (
    select
      ai.id,
      ai.updated_at as created_at,
      ai.is_winning as outcome,
      ai.odd,
      ai.edge,
      ai.expected_value
    from public.prediction_ai ai
    where ai.is_winning in ('win', 'loss', 'void')
      and ai.updated_at >= current_timestamp - interval '365 days'
    order by ai.updated_at desc, ai.id desc
    limit 500
  ),
  base as materialized (
    select
      recent.id,
      recent.created_at,
      recent.outcome,
      recent.odd,
      public.winai_resolve_model_probability(
        recent.odd,
        recent.edge,
        recent.expected_value
      ) as model_probability,
      links.calibration_run_id
    from recent_settled recent
    left join public.prediction_ai_calibration_links links
      on links.prediction_ai_id = recent.id
  ),
  flat_steps as (
    select
      row_number() over (order by created_at asc, id asc)::int as step,
      created_at,
      case
        when outcome = 'win' and odd > 1 then odd - 1
        when outcome = 'loss' then -1::numeric
        else 0::numeric
      end as profit_units
    from base
  ),
  flat_path as (
    select
      0::int as step,
      null::timestamptz as created_at,
      100::numeric as bankroll_after

    union all

    select
      steps.step,
      steps.created_at,
      100::numeric +
        sum(steps.profit_units) over (
          order by steps.step
          rows between unbounded preceding and current row
        ) as bankroll_after
    from flat_steps steps
  ),
  flat_aggregate as (
    select
      count(*)::int as bets_settled,
      count(*) filter (where outcome = 'win')::int as wins,
      count(*) filter (where outcome = 'loss')::int as losses,
      count(*) filter (where outcome = 'void')::int as voids,
      coalesce(
        sum(
          case
            when outcome = 'win' and odd > 1 then odd - 1
            when outcome = 'loss' then -1::numeric
            else 0::numeric
          end
        ),
        0::numeric
      ) as profit,
      count(*)::numeric as turnover
    from base
  ),
  flat_summary as (
    select
      100::numeric + profit as bankroll,
      profit,
      turnover,
      case when turnover > 0 then profit / turnover else 0::numeric end as yield,
      profit / 100::numeric as roi,
      wins,
      losses,
      voids,
      bets_settled
    from flat_aggregate
  ),
  kelly_eligible as (
    select
      row_number() over (order by created_at asc, id asc)::int as rn,
      id,
      created_at,
      outcome,
      odd,
      public.winai_resolve_kelly_fraction(model_probability, odd) as stake_fraction
    from base
    where coalesce(
      public.winai_resolve_kelly_fraction(model_probability, odd),
      0::numeric
    ) > 0
  ),
  kelly_path as (
    select
      eligible.rn,
      eligible.id,
      eligible.created_at,
      eligible.outcome,
      eligible.odd,
      eligible.stake_fraction,
      100::numeric as bankroll_before,
      round((100::numeric * eligible.stake_fraction)::numeric, 6) as stake_units,
      round(
        (
          case
            when eligible.outcome = 'win' and eligible.odd > 1
              then (100::numeric * eligible.stake_fraction) * (eligible.odd - 1)
            when eligible.outcome = 'loss'
              then -(100::numeric * eligible.stake_fraction)
            else 0::numeric
          end
        )::numeric,
        6
      ) as profit_units,
      round(
        (
          100::numeric +
            case
              when eligible.outcome = 'win' and eligible.odd > 1
                then (100::numeric * eligible.stake_fraction) * (eligible.odd - 1)
              when eligible.outcome = 'loss'
                then -(100::numeric * eligible.stake_fraction)
              else 0::numeric
            end
        )::numeric,
        6
      ) as bankroll_after
    from kelly_eligible eligible
    where eligible.rn = 1

    union all

    select
      eligible.rn,
      eligible.id,
      eligible.created_at,
      eligible.outcome,
      eligible.odd,
      eligible.stake_fraction,
      previous.bankroll_after as bankroll_before,
      round((previous.bankroll_after * eligible.stake_fraction)::numeric, 6) as stake_units,
      round(
        (
          case
            when eligible.outcome = 'win' and eligible.odd > 1
              then (previous.bankroll_after * eligible.stake_fraction) * (eligible.odd - 1)
            when eligible.outcome = 'loss'
              then -(previous.bankroll_after * eligible.stake_fraction)
            else 0::numeric
          end
        )::numeric,
        6
      ) as profit_units,
      round(
        (
          previous.bankroll_after +
            case
              when eligible.outcome = 'win' and eligible.odd > 1
                then (previous.bankroll_after * eligible.stake_fraction) * (eligible.odd - 1)
              when eligible.outcome = 'loss'
                then -(previous.bankroll_after * eligible.stake_fraction)
              else 0::numeric
            end
        )::numeric,
        6
      ) as bankroll_after
    from kelly_path previous
    join kelly_eligible eligible
      on eligible.rn = previous.rn + 1
  ),
  kelly_chart as (
    select
      0::int as step,
      null::timestamptz as created_at,
      100::numeric as bankroll_after

    union all

    select
      path.rn as step,
      path.created_at,
      path.bankroll_after
    from kelly_path path
  ),
  kelly_aggregate as (
    select
      count(*)::int as bets_settled,
      count(*) filter (where outcome = 'win')::int as wins,
      count(*) filter (where outcome = 'loss')::int as losses,
      count(*) filter (where outcome = 'void')::int as voids,
      coalesce(sum(profit_units), 0::numeric) as profit,
      coalesce(sum(stake_units), 0::numeric) as turnover
    from kelly_path
  ),
  kelly_summary as (
    select
      100::numeric + profit as bankroll,
      profit,
      turnover,
      case when turnover > 0 then profit / turnover else 0::numeric end as yield,
      profit / 100::numeric as roi,
      wins,
      losses,
      voids,
      bets_settled
    from kelly_aggregate
  ),
  recent_runs as materialized (
    select
      runs.id,
      runs.activated_at,
      runs.created_at
    from public.prediction_calibration_runs runs
    order by runs.created_at desc, runs.id desc
    limit 24
  ),
  run_rollup_base as (
    select
      runs.id as run_id,
      runs.activated_at,
      runs.created_at,
      count(*) filter (where base.outcome = 'win')::int as wins,
      count(*) filter (where base.outcome = 'loss')::int as losses,
      count(*) filter (where base.outcome = 'void')::int as voids,
      count(*) filter (where base.outcome in ('win', 'loss', 'void'))::int as settled_count
    from recent_runs runs
    left join base
      on base.calibration_run_id = runs.id
    group by runs.id, runs.activated_at, runs.created_at
  ),
  run_rollup as (
    select
      run_id,
      activated_at,
      created_at,
      wins,
      losses,
      voids,
      settled_count,
      case
        when (wins + losses) > 0 then wins::numeric / (wins + losses)::numeric
        else 0::numeric
      end as winrate
    from run_rollup_base
  )
  select jsonb_build_object(
    'flatSummary',
    (
      select jsonb_build_object(
        'strategy', 'macchiavelli',
        'bankroll', bankroll,
        'profit', profit,
        'turnover', turnover,
        'yield', yield,
        'roi', roi,
        'wins', wins,
        'losses', losses,
        'voids', voids,
        'betsSettled', bets_settled
      )
      from flat_summary
    ),
    'kellySummary',
    (
      select jsonb_build_object(
        'strategy', 'kelly_prudente',
        'bankroll', bankroll,
        'profit', profit,
        'turnover', turnover,
        'yield', yield,
        'roi', roi,
        'wins', wins,
        'losses', losses,
        'voids', voids,
        'betsSettled', bets_settled
      )
      from kelly_summary
    ),
    'flatSeries',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'step', path.step,
            'createdAt', path.created_at,
            'bankroll', path.bankroll_after
          )
          order by path.step asc
        )
        from flat_path path
      ),
      '[]'::jsonb
    ),
    'kellySeries',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'step', chart.step,
            'createdAt', chart.created_at,
            'bankroll', chart.bankroll_after
          )
          order by chart.step asc
        )
        from kelly_chart chart
      ),
      '[]'::jsonb
    ),
    'calibrationRuns',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'runId', run_rollup.run_id,
            'label', 'Run ' || run_rollup.run_id::text,
            'activatedAt', run_rollup.activated_at,
            'wins', run_rollup.wins,
            'losses', run_rollup.losses,
            'voids', run_rollup.voids,
            'settledCount', run_rollup.settled_count,
            'winrate', run_rollup.winrate
          )
          order by run_rollup.activated_at asc nulls last, run_rollup.run_id asc
        )
        from run_rollup
      ),
      '[]'::jsonb
    )
  );
$$;

revoke all on function private.get_winai_dashboard_metrics()
  from public, anon, authenticated;
