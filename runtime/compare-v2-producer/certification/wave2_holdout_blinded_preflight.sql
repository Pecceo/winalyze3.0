-- Compare V2 Wave 2 blinded availability/count preflight.
--
-- This query deliberately returns only aggregate counts. It never projects
-- fixture ids, score labels, statistic values, or any market outcome.

with
parameters as (
  select
    '2026-09-09 00:00:00+00'::timestamptz as holdout_start,
    clock_timestamp() as observed_at
),
latest_result as (
  select distinct on (ledger.source_entity_key)
    ledger.source_entity_key,
    ledger.payload
  from compare_v2.availability_ledger ledger
  cross join parameters
  where ledger.source_type = 'fixture_result'
    and ledger.source_quality_state = 'certified'
    and ledger.availability_certification_basis = 'live_system_observation'
    and ledger.ingestion_mode = 'LIVE'
    and ledger.payload ->> 'status' = 'FT'
    and coalesce(ledger.payload ->> 'kickoff_at', '') <> ''
    and (ledger.payload ->> 'kickoff_at')::timestamptz >= parameters.holdout_start
    and compare_v2.availability_revision_is_certified(ledger.id, parameters.observed_at)
  order by ledger.source_entity_key, ledger.first_available_at desc, ledger.id desc
),
latest_statistics as (
  select distinct on (ledger.source_entity_key)
    ledger.source_entity_key,
    ledger.payload -> 'statistics' as statistics
  from compare_v2.availability_ledger ledger
  cross join parameters
  where ledger.source_type = 'fixture_statistics_ft'
    and ledger.source_quality_state = 'certified'
    and ledger.availability_certification_basis = 'live_system_observation'
    and ledger.ingestion_mode = 'LIVE'
    and compare_v2.availability_revision_is_certified(ledger.id, parameters.observed_at)
  order by ledger.source_entity_key, ledger.first_available_at desc, ledger.id desc
),
completed as (
  select
    (result.payload ->> 'kickoff_at')::timestamptz::date as kickoff_date,
    (result.payload ->> 'league_id')::integer as league_id,
    statistics.statistics
  from latest_result result
  left join latest_statistics statistics using (source_entity_key)
  where coalesce(result.payload ->> 'league_id', '') ~ '^[0-9]+$'
    and (result.payload ->> 'league_id')::integer not in (27, 390, 486, 609)
),
typed as (
  select
    *,
    jsonb_typeof(statistics -> 'shots_home') = 'number' as has_shots_home,
    jsonb_typeof(statistics -> 'shots_away') = 'number' as has_shots_away,
    jsonb_typeof(statistics -> 'shots_on_target_home') = 'number' as has_sot_home,
    jsonb_typeof(statistics -> 'shots_on_target_away') = 'number' as has_sot_away,
    jsonb_typeof(statistics -> 'corners_home') = 'number' as has_corners_home,
    jsonb_typeof(statistics -> 'corners_away') = 'number' as has_corners_away,
    jsonb_typeof(statistics -> 'fouls_home') = 'number' as has_fouls_home,
    jsonb_typeof(statistics -> 'fouls_away') = 'number' as has_fouls_away,
    jsonb_typeof(statistics -> 'saves_home') = 'number' as has_saves_home,
    jsonb_typeof(statistics -> 'saves_away') = 'number' as has_saves_away,
    jsonb_typeof(statistics -> 'offsides_home') = 'number' as has_offsides_home,
    jsonb_typeof(statistics -> 'offsides_away') = 'number' as has_offsides_away,
    case when jsonb_typeof(statistics -> 'shots_home') = 'number' then (statistics ->> 'shots_home')::numeric end as shots_home,
    case when jsonb_typeof(statistics -> 'shots_away') = 'number' then (statistics ->> 'shots_away')::numeric end as shots_away,
    case when jsonb_typeof(statistics -> 'shots_on_target_home') = 'number' then (statistics ->> 'shots_on_target_home')::numeric end as sot_home,
    case when jsonb_typeof(statistics -> 'shots_on_target_away') = 'number' then (statistics ->> 'shots_on_target_away')::numeric end as sot_away,
    case when jsonb_typeof(statistics -> 'corners_home') = 'number' then (statistics ->> 'corners_home')::numeric end as corners_home,
    case when jsonb_typeof(statistics -> 'corners_away') = 'number' then (statistics ->> 'corners_away')::numeric end as corners_away,
    case when jsonb_typeof(statistics -> 'fouls_home') = 'number' then (statistics ->> 'fouls_home')::numeric end as fouls_home,
    case when jsonb_typeof(statistics -> 'fouls_away') = 'number' then (statistics ->> 'fouls_away')::numeric end as fouls_away,
    case when jsonb_typeof(statistics -> 'saves_home') = 'number' then (statistics ->> 'saves_home')::numeric end as saves_home,
    case when jsonb_typeof(statistics -> 'saves_away') = 'number' then (statistics ->> 'saves_away')::numeric end as saves_away,
    case when jsonb_typeof(statistics -> 'offsides_home') = 'number' then (statistics ->> 'offsides_home')::numeric end as offsides_home,
    case when jsonb_typeof(statistics -> 'offsides_away') = 'number' then (statistics ->> 'offsides_away')::numeric end as offsides_away
  from completed
),
classified as (
  select
    *,
    has_shots_home and has_shots_away and has_sot_home and has_sot_away
      and has_corners_home and has_corners_away
      and shots_home = 0
      and shots_away = 0
      and sot_home = 0
      and sot_away = 0
      and corners_home = 0
      and corners_away = 0 as all_six_targets_zero
  from typed
),
market_rows as (
  select
    kickoff_date,
    league_id,
    market,
    statistics is not null as has_statistics_revision,
    case market
      when 'shots' then has_shots_home and has_shots_away
      when 'shots_on_target' then has_sot_home and has_sot_away and has_shots_home and has_shots_away
      when 'corners' then has_corners_home and has_corners_away
      when 'fouls' then has_fouls_home and has_fouls_away
      when 'saves' then has_saves_home and has_saves_away
      when 'offsides' then has_offsides_home and has_offsides_away
    end as required_keys_complete,
    case market
      when 'shots' then
        has_shots_home and has_shots_away
        and shots_home >= 0
        and shots_away >= 0
        and not all_six_targets_zero
      when 'shots_on_target' then
        has_sot_home and has_sot_away and has_shots_home and has_shots_away
        and sot_home >= 0
        and sot_away >= 0
        and sot_home <= shots_home
        and sot_away <= shots_away
        and not all_six_targets_zero
      when 'corners' then
        has_corners_home and has_corners_away
        and corners_home >= 0
        and corners_away >= 0
        and not all_six_targets_zero
      when 'fouls' then
        has_fouls_home and has_fouls_away
        and fouls_home >= 0
        and fouls_away >= 0
        and not (
          fouls_home = 0
          and fouls_away = 0
        )
      when 'saves' then
        has_saves_home and has_saves_away
        and saves_home >= 0
        and saves_away >= 0
      when 'offsides' then
        has_offsides_home and has_offsides_away
        and offsides_home >= 0
        and offsides_away >= 0
    end as eligible
  from classified
  cross join (
    values
      ('shots'),
      ('shots_on_target'),
      ('corners'),
      ('fouls'),
      ('saves'),
      ('offsides')
  ) markets(market)
),
market_summary as (
  select
    market,
    count(*)::integer as completed_fixture_count,
    count(*) filter (where has_statistics_revision)::integer as statistics_revision_count,
    count(*) filter (where required_keys_complete)::integer as required_keys_complete_count,
    count(*) filter (where eligible)::integer as eligible_count,
    count(*) filter (where not has_statistics_revision)::integer as missing_statistics_revision_count,
    count(*) filter (where has_statistics_revision and not required_keys_complete)::integer as missing_required_keys_count,
    count(*) filter (where required_keys_complete and not eligible)::integer as policy_ineligible_count
  from market_rows
  group by market
),
by_league as (
  select market, league_id, count(*)::integer as completed_fixture_count,
    count(*) filter (where eligible)::integer as eligible_count
  from market_rows
  group by market, league_id
),
by_date as (
  select market, kickoff_date, count(*)::integer as completed_fixture_count,
    count(*) filter (where eligible)::integer as eligible_count
  from market_rows
  group by market, kickoff_date
)
select jsonb_build_object(
  'query_observed_at', (select observed_at from parameters),
  'holdout_start', (select holdout_start from parameters),
  'outcome_values_projected', false,
  'market_summary', (
    select jsonb_agg(to_jsonb(summary) order by market) from market_summary summary
  ),
  'by_league', (
    select jsonb_agg(to_jsonb(league_counts) order by market, league_id) from by_league league_counts
  ),
  'by_date', (
    select jsonb_agg(to_jsonb(date_counts) order by market, kickoff_date) from by_date date_counts
  )
) as blinded_preflight;
