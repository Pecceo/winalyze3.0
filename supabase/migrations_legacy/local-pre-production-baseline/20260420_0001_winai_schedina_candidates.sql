-- Migration: add WinAI schedina candidate read model
-- Date: 2026-04-20

create or replace function public.get_winai_schedina_candidates(
  limit_count integer default 240
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with input as (
    select greatest(1, least(coalesce(limit_count, 240), 240)) as total_limit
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
      ai.expected_value as raw_expected_value,
      ai.edge as raw_edge,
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
      and fixtures.date is not null
      and fixtures.date >= timezone('utc', now())
      and ai.odd is not null
      and ai.odd > 1.15
  ),
  resolved as (
    select
      base.*,
      coalesce(base.raw_expected_value, (base."modelProbability" * base.odd) - 1) as "expectedValue",
      coalesce(base.raw_edge, base."modelProbability" - (1 / nullif(base.odd, 0))) as edge
    from base
    where base."modelProbability" is not null
  ),
  eligible as (
    select
      resolved.*,
      greatest(
        0::numeric,
        least(
          1::numeric,
          case
            when resolved."confidenceScore" is null then 0::numeric
            when resolved."confidenceScore" > 1 then resolved."confidenceScore" / 100
            else resolved."confidenceScore"
          end
        )
      ) as normalized_confidence
    from resolved
    where resolved."expectedValue" > 0
  ),
  scored as (
    select
      eligible.*,
      greatest(
        (
          0.28 * eligible."modelProbability" +
          0.38 * greatest(0::numeric, least(1::numeric, eligible."expectedValue" / 0.35)) +
          0.20 * eligible.normalized_confidence +
          0.14 * greatest(0::numeric, least(1::numeric, 1 - (abs(eligible.odd - 2.45) / 2.20)))
        ),
        (
          0.49 * eligible."modelProbability" +
          0.10 * greatest(0::numeric, least(1::numeric, eligible."expectedValue" / 0.35)) +
          0.33 * eligible.normalized_confidence +
          0.08 * greatest(0::numeric, least(1::numeric, 1 - (abs(eligible.odd - 1.55) / 0.70)))
        ),
        (
          0.34 * eligible."modelProbability" +
          0.24 * greatest(0::numeric, least(1::numeric, eligible."expectedValue" / 0.35)) +
          0.18 * greatest(0::numeric, least(1::numeric, eligible.edge / 0.18)) +
          0.24 * eligible.normalized_confidence
        )
      ) as quality_score
    from eligible
  ),
  page as (
    select *
    from scored
    order by quality_score desc, "kickoffAt" asc, id desc
    limit (select total_limit from input)
  ),
  totals as (
    select count(*)::bigint as total_count
    from scored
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
          order by page.quality_score desc, page."kickoffAt" asc, page.id desc
        )
        from page
      ),
      '[]'::jsonb
    ),
    'nextCursor', null,
    'totalMatching', (select total_count from totals)
  );
$$;

revoke all on function public.get_winai_schedina_candidates(integer) from public;
grant execute on function public.get_winai_schedina_candidates(integer) to authenticated;
grant execute on function public.get_winai_schedina_candidates(integer) to service_role;
