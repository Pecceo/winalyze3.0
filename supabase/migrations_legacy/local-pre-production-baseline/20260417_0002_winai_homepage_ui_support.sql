-- Migration: extend WinAI homepage read model for compact UI cards and bankroll charts
-- Date: 2026-04-17

create or replace function public.get_winai_valuebets_page(
  limit_count integer default 100,
  cursor text default null,
  outcome_filter text default null
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with input as (
    select
      greatest(1, least(coalesce(limit_count, 100), 100)) as total_limit,
      nullif(btrim(cursor), '') as raw_cursor
  ),
  cursor_parts as (
    select
      nullif(split_part(raw_cursor, '|', 1), '')::bigint as cursor_ms,
      nullif(split_part(raw_cursor, '|', 2), '')::bigint as cursor_id
    from input
  ),
  base as (
    select
      ai.id,
      ai.fixture_id as "fixtureId",
      ai.league_id as "leagueId",
      ai.market_id as "marketId",
      ai.odd_id as "oddId",
      ai.market_key as "marketKey",
      ai.selection_key as "selectionKey",
      ai.total,
      ai.odd,
      ai.updated_at as "createdAt",
      public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') as outcome,
      links.calibration_run_id as "calibrationRunId",
      public.winai_resolve_model_probability(ai.odd, ai.edge, ai.expected_value) as "modelProbability",
      ai.expected_value as "expectedValue",
      ai.edge,
      ai.confidence_score as "confidenceScore",
      fixtures.date as "kickoffAt",
      home_team.name as "homeTeam",
      away_team.name as "awayTeam",
      home_team.logo as "homeTeamLogo",
      away_team.logo as "awayTeamLogo",
      leagues.name as "leagueName",
      leagues.logo as "leagueLogo",
      countries.flag_image as "leagueCountryFlag",
      coalesce(markets.name, ai.market_key) as "marketLabel",
      nullif(trim(concat_ws(' vs ', home_team.name, away_team.name)), '') as "fixtureLabel"
    from public.prediction_ai ai
    left join public.prediction_ai_calibration_links links
      on links.prediction_ai_id = ai.id
    left join public.fixtures fixtures
      on fixtures.id = ai.fixture_id
    left join public.teams home_team
      on home_team.id = fixtures.home_team_id
    left join public.teams away_team
      on away_team.id = fixtures.away_team_id
    left join public.leagues leagues
      on leagues.id = ai.league_id
    left join public.countries countries
      on countries.id = leagues.country
    left join public.markets markets
      on markets.id = ai.market_id
    where public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') = 'pending'
  ),
  ordered as (
    select
      base.*,
      floor(
        extract(epoch from coalesce(base."createdAt", base."kickoffAt", timezone('utc', now()))) * 1000
      )::bigint as sort_ms
    from base
  ),
  filtered as (
    select ordered.*
    from ordered
    cross join cursor_parts
    where cursor_parts.cursor_ms is null
      or ordered.sort_ms < cursor_parts.cursor_ms
      or (ordered.sort_ms = cursor_parts.cursor_ms and ordered.id < cursor_parts.cursor_id)
  ),
  ranked as (
    select *
    from filtered
    order by sort_ms desc, id desc
    limit (select total_limit from input) + 1
  ),
  page as (
    select *
    from ranked
    order by sort_ms desc, id desc
    limit (select total_limit from input)
  ),
  extra as (
    select *
    from ranked
    order by sort_ms desc, id desc
    offset (select total_limit from input)
    limit 1
  ),
  totals as (
    select count(*)::bigint as total_count
    from base
  )
  select jsonb_build_object(
    'items',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', page.id,
            'fixtureId', page."fixtureId",
            'leagueId', page."leagueId",
            'marketId', page."marketId",
            'oddId', page."oddId",
            'marketKey', page."marketKey",
            'selectionKey', page."selectionKey",
            'total', page.total,
            'odd', page.odd,
            'outcome', page.outcome,
            'createdAt', page."createdAt",
            'calibrationRunId', page."calibrationRunId",
            'modelProbability', page."modelProbability",
            'expectedValue', page."expectedValue",
            'edge', page.edge,
            'confidenceScore', page."confidenceScore",
            'kickoffAt', page."kickoffAt",
            'fixtureLabel', page."fixtureLabel",
            'homeTeam', page."homeTeam",
            'awayTeam', page."awayTeam",
            'homeTeamLogo', page."homeTeamLogo",
            'awayTeamLogo', page."awayTeamLogo",
          'leagueName', page."leagueName",
          'leagueLogo', page."leagueLogo",
          'leagueCountryFlag', page."leagueCountryFlag",
          'marketLabel', page."marketLabel"
          )
          order by page.sort_ms desc, page.id desc
        )
        from page
      ),
      '[]'::jsonb
    ),
    'nextCursor',
    (
      select case
        when extra.id is null then null
        else extra.sort_ms::text || '|' || extra.id::text
      end
      from extra
    ),
    'totalMatching',
    (select total_count from totals)
  );
$$;

create or replace function public.get_winai_bankroll_bets_page(
  limit_count integer default 100,
  cursor text default null
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with input as (
    select
      greatest(1, least(coalesce(limit_count, 100), 100)) as total_limit,
      nullif(btrim(cursor), '') as raw_cursor
  ),
  cursor_parts as (
    select
      nullif(split_part(raw_cursor, '|', 1), '')::bigint as cursor_ms,
      nullif(split_part(raw_cursor, '|', 2), '')::bigint as cursor_id
    from input
  ),
  base as (
    select
      ai.id,
      ai.fixture_id as "fixtureId",
      ai.market_id as "marketId",
      ai.market_key as "marketKey",
      ai.selection_key as "selectionKey",
      ai.total,
      ai.odd,
      ai.updated_at as "createdAt",
      ai.settled_at as "settledAt",
      public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') as outcome,
      public.winai_resolve_model_probability(ai.odd, ai.edge, ai.expected_value) as "modelProbability",
      ai.expected_value as "expectedValue",
      ai.edge,
      ai.confidence_score as "confidenceScore",
      home_team.name as "homeTeam",
      away_team.name as "awayTeam",
      coalesce(markets.name, ai.market_key) as "marketLabel",
      nullif(trim(concat_ws(' vs ', home_team.name, away_team.name)), '') as "fixtureLabel"
    from public.prediction_ai ai
    left join public.fixtures fixtures
      on fixtures.id = ai.fixture_id
    left join public.teams home_team
      on home_team.id = fixtures.home_team_id
    left join public.teams away_team
      on away_team.id = fixtures.away_team_id
    left join public.markets markets
      on markets.id = ai.market_id
    where public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') in ('win', 'loss', 'void')
  ),
  ordered as (
    select
      base.*,
      floor(
        extract(epoch from coalesce(base."settledAt", base."createdAt", timezone('utc', now()))) * 1000
      )::bigint as sort_ms
    from base
  ),
  filtered as (
    select ordered.*
    from ordered
    cross join cursor_parts
    where cursor_parts.cursor_ms is null
      or ordered.sort_ms < cursor_parts.cursor_ms
      or (ordered.sort_ms = cursor_parts.cursor_ms and ordered.id < cursor_parts.cursor_id)
  ),
  ranked as (
    select *
    from filtered
    order by sort_ms desc, id desc
    limit (select total_limit from input) + 1
  ),
  page as (
    select *
    from ranked
    order by sort_ms desc, id desc
    limit (select total_limit from input)
  ),
  extra as (
    select *
    from ranked
    order by sort_ms desc, id desc
    offset (select total_limit from input)
    limit 1
  ),
  totals as (
    select count(*)::bigint as total_count
    from base
  )
  select jsonb_build_object(
    'items',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', page.id,
            'fixtureId', page."fixtureId",
            'marketId', page."marketId",
            'marketKey', page."marketKey",
            'marketLabel', page."marketLabel",
            'selectionKey', page."selectionKey",
            'total', page.total,
            'odd', page.odd,
            'outcome', page.outcome,
            'createdAt', page."createdAt",
            'settledAt', page."settledAt",
            'fixtureLabel', page."fixtureLabel",
            'homeTeam', page."homeTeam",
            'awayTeam', page."awayTeam",
            'modelProbability', page."modelProbability",
            'expectedValue', page."expectedValue",
            'edge', page.edge,
            'confidenceScore', page."confidenceScore"
          )
          order by page.sort_ms desc, page.id desc
        )
        from page
      ),
      '[]'::jsonb
    ),
    'nextCursor',
    (
      select case
        when extra.id is null then null
        else extra.sort_ms::text || '|' || extra.id::text
      end
      from extra
    ),
    'totalMatching',
    (select total_count from totals)
  );
$$;

create or replace function public.get_winai_dashboard_metrics()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with recursive base as (
    select
      ai.id,
      ai.updated_at as created_at,
      public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') as outcome,
      ai.odd,
      public.winai_resolve_model_probability(ai.odd, ai.edge, ai.expected_value) as model_probability,
      links.calibration_run_id
    from public.prediction_ai ai
    left join public.prediction_ai_calibration_links links
      on links.prediction_ai_id = ai.id
  ),
  settled as (
    select *
    from base
    where outcome in ('win', 'loss', 'void')
  ),
  flat_steps as (
    select
      row_number() over (order by created_at asc nulls last, id asc)::int as step,
      created_at,
      case
        when outcome = 'win' and odd is not null and odd > 1 then odd - 1
        when outcome = 'loss' then -1::numeric
        when outcome = 'void' then 0::numeric
        else 0::numeric
      end as profit_units
    from settled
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
            when outcome = 'win' and odd is not null and odd > 1 then odd - 1
            when outcome = 'loss' then -1::numeric
            when outcome = 'void' then 0::numeric
            else 0::numeric
          end
        ),
        0::numeric
      ) as profit,
      count(*)::numeric as turnover
    from settled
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
      row_number() over (order by created_at asc nulls last, id asc)::int as rn,
      id,
      created_at,
      outcome,
      odd,
      public.winai_resolve_kelly_fraction(model_probability, odd) as stake_fraction
    from settled
    where coalesce(public.winai_resolve_kelly_fraction(model_probability, odd), 0::numeric) > 0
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
      100::numeric * eligible.stake_fraction as stake_units,
      case
        when eligible.outcome = 'win' and eligible.odd is not null and eligible.odd > 1
          then (100::numeric * eligible.stake_fraction) * (eligible.odd - 1)
        when eligible.outcome = 'loss'
          then -(100::numeric * eligible.stake_fraction)
        else 0::numeric
      end as profit_units,
      100::numeric +
        case
          when eligible.outcome = 'win' and eligible.odd is not null and eligible.odd > 1
            then (100::numeric * eligible.stake_fraction) * (eligible.odd - 1)
          when eligible.outcome = 'loss'
            then -(100::numeric * eligible.stake_fraction)
          else 0::numeric
        end as bankroll_after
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
      previous.bankroll_after * eligible.stake_fraction as stake_units,
      case
        when eligible.outcome = 'win' and eligible.odd is not null and eligible.odd > 1
          then (previous.bankroll_after * eligible.stake_fraction) * (eligible.odd - 1)
        when eligible.outcome = 'loss'
          then -(previous.bankroll_after * eligible.stake_fraction)
        else 0::numeric
      end as profit_units,
      previous.bankroll_after +
        case
          when eligible.outcome = 'win' and eligible.odd is not null and eligible.odd > 1
            then (previous.bankroll_after * eligible.stake_fraction) * (eligible.odd - 1)
          when eligible.outcome = 'loss'
            then -(previous.bankroll_after * eligible.stake_fraction)
          else 0::numeric
        end as bankroll_after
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
  run_rollup_base as (
    select
      runs.id as run_id,
      runs.activated_at as activated_at,
      count(*) filter (where settled.outcome = 'win')::int as wins,
      count(*) filter (where settled.outcome = 'loss')::int as losses,
      count(*) filter (where settled.outcome = 'void')::int as voids,
      count(*) filter (where settled.outcome in ('win', 'loss', 'void'))::int as settled_count
    from public.prediction_calibration_runs runs
    left join settled
      on settled.calibration_run_id = runs.id
    group by runs.id, runs.activated_at
  ),
  run_rollup as (
    select
      run_id,
      activated_at,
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
          order by run_rollup.activated_at asc, run_rollup.run_id asc
        )
        from run_rollup
      ),
      '[]'::jsonb
    )
  );
$$;

revoke all on function public.get_winai_valuebets_page(integer, text, text) from public;
revoke all on function public.get_winai_bankroll_bets_page(integer, text) from public;
revoke all on function public.get_winai_dashboard_metrics() from public;

grant execute on function public.get_winai_valuebets_page(integer, text, text) to authenticated;
grant execute on function public.get_winai_valuebets_page(integer, text, text) to service_role;
grant execute on function public.get_winai_bankroll_bets_page(integer, text) to authenticated;
grant execute on function public.get_winai_bankroll_bets_page(integer, text) to service_role;
grant execute on function public.get_winai_dashboard_metrics() to authenticated;
grant execute on function public.get_winai_dashboard_metrics() to service_role;
