-- Compare V2 Wave 2 final blinded coverage preflight.
--
-- The query identifies fixture ids and availability/provenance state only.
-- Statistical values are used solely inside frozen eligibility predicates and
-- are never projected. No holdout prediction or outcome score is calculated.

with
parameters as (
  select
    '2026-09-09 00:00:00+00'::timestamptz as holdout_start,
    clock_timestamp() as observed_at
),
latest_result as (
  select distinct on (ledger.source_entity_key)
    ledger.source_entity_key,
    (ledger.payload ->> 'fixture_id')::integer as fixture_id,
    (ledger.payload ->> 'league_id')::integer as league_id,
    (ledger.payload ->> 'kickoff_at')::timestamptz as kickoff_at
  from compare_v2.availability_ledger ledger
  cross join parameters
  where ledger.source_type = 'fixture_result'
    and ledger.source_quality_state = 'certified'
    and ledger.availability_certification_basis = 'live_system_observation'
    and ledger.ingestion_mode = 'LIVE'
    and ledger.payload ->> 'status' = 'FT'
    and coalesce(ledger.payload ->> 'fixture_id', '') ~ '^[0-9]+$'
    and coalesce(ledger.payload ->> 'league_id', '') ~ '^[0-9]+$'
    and coalesce(ledger.payload ->> 'kickoff_at', '') <> ''
    and (ledger.payload ->> 'kickoff_at')::timestamptz >= parameters.holdout_start
    and (ledger.payload ->> 'league_id')::integer not in (27, 390, 486, 609)
    and compare_v2.availability_revision_is_certified(ledger.id, parameters.observed_at)
  order by ledger.source_entity_key, ledger.first_available_at desc, ledger.id desc
),
latest_statistics as (
  select distinct on (ledger.source_entity_key)
    ledger.source_entity_key,
    ledger.id as statistics_ledger_id,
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
typed as (
  select
    result.*,
    statistics.statistics_ledger_id,
    statistics.statistics,
    case when jsonb_typeof(statistics.statistics -> 'shots_home') = 'number' then (statistics.statistics ->> 'shots_home')::numeric end as shots_home,
    case when jsonb_typeof(statistics.statistics -> 'shots_away') = 'number' then (statistics.statistics ->> 'shots_away')::numeric end as shots_away,
    case when jsonb_typeof(statistics.statistics -> 'shots_on_target_home') = 'number' then (statistics.statistics ->> 'shots_on_target_home')::numeric end as sot_home,
    case when jsonb_typeof(statistics.statistics -> 'shots_on_target_away') = 'number' then (statistics.statistics ->> 'shots_on_target_away')::numeric end as sot_away,
    case when jsonb_typeof(statistics.statistics -> 'corners_home') = 'number' then (statistics.statistics ->> 'corners_home')::numeric end as corners_home,
    case when jsonb_typeof(statistics.statistics -> 'corners_away') = 'number' then (statistics.statistics ->> 'corners_away')::numeric end as corners_away,
    case when jsonb_typeof(statistics.statistics -> 'fouls_home') = 'number' then (statistics.statistics ->> 'fouls_home')::numeric end as fouls_home,
    case when jsonb_typeof(statistics.statistics -> 'fouls_away') = 'number' then (statistics.statistics ->> 'fouls_away')::numeric end as fouls_away,
    case when jsonb_typeof(statistics.statistics -> 'saves_home') = 'number' then (statistics.statistics ->> 'saves_home')::numeric end as saves_home,
    case when jsonb_typeof(statistics.statistics -> 'saves_away') = 'number' then (statistics.statistics ->> 'saves_away')::numeric end as saves_away,
    case when jsonb_typeof(statistics.statistics -> 'offsides_home') = 'number' then (statistics.statistics ->> 'offsides_home')::numeric end as offsides_home,
    case when jsonb_typeof(statistics.statistics -> 'offsides_away') = 'number' then (statistics.statistics ->> 'offsides_away')::numeric end as offsides_away
  from latest_result result
  left join latest_statistics statistics using (source_entity_key)
),
classified as (
  select
    *,
    statistics_ledger_id is not null as availability_eligible,
    shots_home >= 0 and shots_away >= 0
      and sot_home >= 0 and sot_away >= 0
      and sot_home <= shots_home and sot_away <= shots_away
      and corners_home >= 0 and corners_away >= 0
      and fouls_home >= 0 and fouls_away >= 0
      and not (fouls_home = 0 and fouls_away = 0)
      and saves_home >= 0 and saves_away >= 0
      and offsides_home >= 0 and offsides_away >= 0
      and not (
        shots_home = 0 and shots_away = 0
        and sot_home = 0 and sot_away = 0
        and corners_home = 0 and corners_away = 0
      ) as six_market_policy_eligible
  from typed
),
eligible as (
  select fixture_id, league_id, kickoff_at
  from classified
  where availability_eligible and six_market_policy_eligible
),
excluded as (
  select
    classified.fixture_id,
    classified.league_id,
    classified.kickoff_at,
    classified.source_entity_key,
    (
      select count(*)::integer
      from compare_v2.availability_ledger ledger
      where ledger.source_type = 'fixture_statistics_ft'
        and ledger.source_entity_key = classified.source_entity_key
    ) as statistics_revision_any_count,
    exists (
      select 1 from public.match_statistics raw
      where raw.fixture_id = classified.fixture_id
    ) as raw_match_statistics_present
  from classified
  where not availability_eligible
),
canonical as (
  select
    '[' || string_agg(fixture_id::text, ',' order by fixture_id) || ']' as fixture_ids_canonical_json,
    jsonb_agg(fixture_id order by fixture_id) as fixture_ids,
    count(*)::integer as fixture_count
  from eligible
),
by_league as (
  select league_id, count(*)::integer as eligible_count
  from eligible
  group by league_id
),
by_date as (
  select kickoff_at::date as kickoff_date, count(*)::integer as eligible_count
  from eligible
  group by kickoff_at::date
),
markets(market) as (
  values ('shots'), ('shots_on_target'), ('corners'), ('fouls'), ('saves'), ('offsides')
)
select jsonb_build_object(
  'observed_at', (select observed_at from parameters),
  'holdout_start', (select holdout_start from parameters),
  'outcome_values_projected', false,
  'holdout_scored', false,
  'completed_fixture_count', (select count(*) from classified),
  'eligible_counts', (
    select jsonb_object_agg(market, (select fixture_count from canonical) order by market)
    from markets
  ),
  'excluded', (
    select jsonb_agg(jsonb_build_object(
      'fixture_id', fixture_id,
      'league_id', league_id,
      'kickoff_at', kickoff_at,
      'reason_code', 'NO_CERTIFIED_LIVE_STATISTICS_REVISION',
      'statistics_revision_any_count', statistics_revision_any_count,
      'raw_match_statistics_present', raw_match_statistics_present
    ) order by fixture_id)
    from excluded
  ),
  'available_but_policy_ineligible_count', (
    select count(*) from classified
    where availability_eligible and not six_market_policy_eligible
  ),
  'fixture_ids', (select fixture_ids from canonical),
  'fixture_set_canonicalization', 'UTF-8 compact JSON array of ascending integer fixture IDs',
  'fixture_set_sha256', (
    select encode(
      extensions.digest(convert_to(fixture_ids_canonical_json, 'UTF8'), 'sha256'),
      'hex'
    )
    from canonical
  ),
  'by_league', (
    select jsonb_agg(to_jsonb(item) order by league_id) from by_league item
  ),
  'by_date', (
    select jsonb_agg(to_jsonb(item) order by kickoff_date) from by_date item
  )
) as final_blinded_preflight;
