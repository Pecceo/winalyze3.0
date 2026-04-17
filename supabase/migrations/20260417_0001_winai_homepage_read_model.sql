-- Migration: add authenticated WinAI read model and stable calibration links
-- Date: 2026-04-17
--
-- Notes:
-- - `prediction_ai` remains restricted; WinAI reads flow through SECURITY DEFINER functions.
-- - Calibration-run ownership is persisted in a dedicated bridge table so the homepage chart
--   does not depend on client-side heuristics.

create table if not exists public.prediction_ai_calibration_links (
  prediction_ai_id bigint primary key references public.prediction_ai(id) on delete cascade,
  calibration_run_id bigint not null references public.prediction_calibration_runs(id) on delete restrict,
  basis_at timestamptz not null,
  link_source text not null default 'fixture_date',
  linked_at timestamptz not null default timezone('utc', now())
);

alter table public.prediction_ai_calibration_links enable row level security;

create index if not exists idx_prediction_ai_calibration_links_run
  on public.prediction_ai_calibration_links (calibration_run_id);

create index if not exists idx_prediction_ai_updated_at
  on public.prediction_ai (updated_at desc, id desc);

create or replace function public.winai_normalize_outcome(raw_value text)
returns text
language sql
immutable
parallel safe
as $$
  select case
    when raw_value is null or btrim(raw_value) = '' then 'pending'
    when lower(btrim(raw_value)) in ('true', 'win', 'won', '1', 'yes') then 'win'
    when lower(btrim(raw_value)) in ('false', 'loss', 'lost', '0', 'no') then 'loss'
    when lower(btrim(raw_value)) in ('void', 'push', 'refund', 'pushed') then 'void'
    when lower(btrim(raw_value)) in ('pending', 'open', 'unsettled', 'null') then 'pending'
    else 'pending'
  end;
$$;

create or replace function public.winai_prediction_basis_at(
  p_fixture_id bigint,
  p_fallback timestamptz default null
)
returns timestamptz
language sql
stable
as $$
  select coalesce(
    (select f.date from public.fixtures f where f.id = p_fixture_id),
    p_fallback,
    timezone('utc', now())
  );
$$;

create or replace function public.winai_resolve_calibration_run_id(
  p_fixture_id bigint,
  p_fallback timestamptz default null
)
returns bigint
language sql
stable
as $$
  with basis as (
    select public.winai_prediction_basis_at(p_fixture_id, p_fallback) as basis_at
  ),
  latest_before as (
    select runs.id
    from public.prediction_calibration_runs runs
    cross join basis
    where runs.activated_at <= basis.basis_at
    order by runs.activated_at desc, runs.id desc
    limit 1
  ),
  earliest_run as (
    select runs.id
    from public.prediction_calibration_runs runs
    order by runs.activated_at asc, runs.id asc
    limit 1
  )
  select coalesce(
    (select id from latest_before),
    (select id from earliest_run)
  );
$$;

create or replace function public.winai_resolve_model_probability(
  p_odd numeric,
  p_edge numeric default null,
  p_expected_value numeric default null
)
returns numeric
language sql
immutable
parallel safe
as $$
  select case
    when p_odd is null or p_odd <= 1 then null
    when p_edge is not null then greatest(0::numeric, least(1::numeric, p_edge + (1 / p_odd)))
    when p_expected_value is not null
      then greatest(0::numeric, least(1::numeric, (p_expected_value + 1) / p_odd))
    else null
  end;
$$;

create or replace function public.winai_resolve_kelly_fraction(
  p_probability numeric,
  p_odd numeric
)
returns numeric
language sql
immutable
parallel safe
as $$
  with inputs as (
    select
      p_probability as probability,
      p_odd as odd,
      p_odd - 1 as b
  ),
  kelly as (
    select
      case
        when odd is null or odd <= 1 or probability is null then null
        when (((b * probability) - (1 - probability)) / nullif(b, 0)) <= 0 then 0::numeric
        else greatest(
          0.005::numeric,
          least(
            0.02::numeric,
            ((((b * probability) - (1 - probability)) / nullif(b, 0)) * 0.25)
          )
        )
      end as fraction
    from inputs
  )
  select fraction from kelly;
$$;

create or replace function public.winai_sync_prediction_ai_calibration_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_basis_at timestamptz;
  resolved_run_id bigint;
begin
  resolved_basis_at := public.winai_prediction_basis_at(new.fixture_id, new.updated_at);
  resolved_run_id := public.winai_resolve_calibration_run_id(new.fixture_id, new.updated_at);

  if resolved_run_id is null then
    delete from public.prediction_ai_calibration_links
    where prediction_ai_id = new.id;
    return new;
  end if;

  insert into public.prediction_ai_calibration_links (
    prediction_ai_id,
    calibration_run_id,
    basis_at,
    link_source
  )
  values (
    new.id,
    resolved_run_id,
    resolved_basis_at,
    case
      when exists (select 1 from public.fixtures f where f.id = new.fixture_id and f.date is not null)
        then 'fixture_date'
      else 'updated_at'
    end
  )
  on conflict (prediction_ai_id) do update
  set calibration_run_id = excluded.calibration_run_id,
      basis_at = excluded.basis_at,
      link_source = excluded.link_source,
      linked_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists trg_prediction_ai_sync_calibration_link on public.prediction_ai;

create trigger trg_prediction_ai_sync_calibration_link
after insert or update of fixture_id, updated_at
on public.prediction_ai
for each row
execute function public.winai_sync_prediction_ai_calibration_link();

insert into public.prediction_ai_calibration_links (
  prediction_ai_id,
  calibration_run_id,
  basis_at,
  link_source
)
select
  ai.id,
  public.winai_resolve_calibration_run_id(ai.fixture_id, ai.updated_at) as calibration_run_id,
  public.winai_prediction_basis_at(ai.fixture_id, ai.updated_at) as basis_at,
  case
    when exists (select 1 from public.fixtures f where f.id = ai.fixture_id and f.date is not null)
      then 'fixture_date'
    else 'updated_at'
  end as link_source
from public.prediction_ai ai
where public.winai_resolve_calibration_run_id(ai.fixture_id, ai.updated_at) is not null
on conflict (prediction_ai_id) do update
set calibration_run_id = excluded.calibration_run_id,
    basis_at = excluded.basis_at,
    link_source = excluded.link_source,
    linked_at = timezone('utc', now());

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
      nullif(btrim(cursor), '') as raw_cursor,
      case
        when outcome_filter is null or btrim(outcome_filter) = '' then null
        when lower(btrim(outcome_filter)) = 'all' then null
        when lower(btrim(outcome_filter)) in ('win', 'loss', 'void', 'pending')
          then lower(btrim(outcome_filter))
        else null
      end as normalized_outcome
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
      leagues.name as "leagueName",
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
    left join public.markets markets
      on markets.id = ai.market_id
    cross join input
    where input.normalized_outcome is null
      or public.winai_normalize_outcome(to_jsonb(ai)->>'is_winning') = input.normalized_outcome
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
            'leagueName', page."leagueName",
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
      row_number() over (order by created_at asc nulls last, id asc) as rn,
      id,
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
revoke all on function public.get_winai_dashboard_metrics() from public;

grant execute on function public.get_winai_valuebets_page(integer, text, text) to authenticated;
grant execute on function public.get_winai_valuebets_page(integer, text, text) to service_role;
grant execute on function public.get_winai_dashboard_metrics() to authenticated;
grant execute on function public.get_winai_dashboard_metrics() to service_role;
