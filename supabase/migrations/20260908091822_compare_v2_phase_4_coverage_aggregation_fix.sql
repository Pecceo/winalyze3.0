begin;

-- The initial Phase 4 materializer grouped exclusions correctly but used the
-- number of groups as the total.  Centralising coverage at insert time fixes
-- every subsequent immutable run without mutating the already recorded run.
create or replace function compare_v2.research_phase4_assign_run_coverage()
returns trigger language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
begin
  with classified as (
    select statistics.fixture_id is not null as has_statistics,
      statistics.fouls_home, statistics.fouls_away, statistics.yellow_cards_home, statistics.yellow_cards_away,
      statistics.possession_home, statistics.possession_away
    from compare_v2.research_phase4_raw_fixtures fixture
    left join compare_v2.research_phase4_raw_statistics statistics
      on statistics.import_id = fixture.import_id and statistics.fixture_id = fixture.fixture_id
    where fixture.import_id = new.import_id and fixture.kickoff < new.max_fixture_kickoff
  ), eligibility as (
    select case
      when not has_statistics then 'missing_match_statistics'
      when new.metric_key = 'FOULS_FT' and (fouls_home is null or fouls_away is null) then 'missing_fouls'
      when new.metric_key = 'FOULS_FT' and (fouls_home < 0 or fouls_away < 0) then 'negative_fouls'
      when new.metric_key = 'FOULS_FT' and fouls_home = 0 and fouls_away = 0 then 'suspicious_fouls_zero_pair'
      when new.metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home is null or yellow_cards_away is null) then 'missing_yellow_cards'
      when new.metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home < 0 or yellow_cards_away < 0) then 'negative_yellow_cards'
      when new.metric_key = 'POSSESSION_FT' and (possession_home is null or possession_away is null) then 'missing_possession'
      when new.metric_key = 'POSSESSION_FT' and (possession_home < 0 or possession_away < 0 or possession_home > 100 or possession_away > 100) then 'possession_out_of_range'
      when new.metric_key = 'POSSESSION_FT' and possession_home + possession_away not between 99 and 101 then 'possession_sum_outside_rounding'
      else null end as exclusion_reason
    from classified
  ), grouped as (
    select exclusion_reason, count(*) as row_count from eligibility group by exclusion_reason
  )
  select jsonb_build_object(
    'metric_key', new.metric_key,
    'ft_fixture_rows', coalesce(sum(row_count), 0),
    'eligible_rows', coalesce(sum(row_count) filter(where exclusion_reason is null), 0),
    'ineligible_rows', coalesce(sum(row_count) filter(where exclusion_reason is not null), 0),
    'exclusions', coalesce(jsonb_object_agg(exclusion_reason, row_count) filter(where exclusion_reason is not null), '{}'::jsonb)
  ) into new.coverage from grouped;
  return new;
end;
$$;

create trigger trg_research_phase4_dataset_runs_assign_coverage
before insert on compare_v2.research_phase4_dataset_runs
for each row execute function compare_v2.research_phase4_assign_run_coverage();
revoke execute on function compare_v2.research_phase4_assign_run_coverage() from public,anon,authenticated;
grant execute on function compare_v2.research_phase4_assign_run_coverage() to service_role;
commit;
