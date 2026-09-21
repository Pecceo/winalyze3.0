begin;

set local lock_timeout = '5s';

-- The app serving release is explicit and immutable. A future model release must
-- add a new reviewed release row and deliberately change the RPC binding; the
-- reader never infers a release from "latest" emission ordering.
create table compare_v2.app_serving_releases (
  release_key text primary key check (release_key ~ '^[a-z0-9_]+$'),
  serving_contract_version text not null check (serving_contract_version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  deployment_manifest_hash text not null check (deployment_manifest_hash ~ '^[0-9a-f]{64}$'),
  deployment_manifest_internal_hash text not null check (deployment_manifest_internal_hash ~ '^[0-9a-f]{64}$'),
  selector_registry_hash text not null check (selector_registry_hash ~ '^[0-9a-f]{64}$'),
  source_dependency_manifest_hash text not null check (source_dependency_manifest_hash ~ '^[0-9a-f]{64}$'),
  universe_version text not null check (length(btrim(universe_version)) > 0),
  created_at timestamptz not null default clock_timestamp()
);

insert into compare_v2.app_serving_releases (
  release_key,
  serving_contract_version,
  deployment_manifest_hash,
  deployment_manifest_internal_hash,
  selector_registry_hash,
  source_dependency_manifest_hash,
  universe_version
) values (
  'compare_v2_app_v1',
  '1.0.0',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'future_winalyze_v1_excludes_27_390_486_609'
);

create trigger trg_app_serving_releases_immutable_update
before update on compare_v2.app_serving_releases
for each row execute function compare_v2.reject_mutation();

create trigger trg_app_serving_releases_immutable_delete
before delete on compare_v2.app_serving_releases
for each row execute function compare_v2.reject_mutation();

alter table compare_v2.app_serving_releases enable row level security;
create policy compare_v2_app_owner_read_release
on compare_v2.app_serving_releases
for select to winai_function_owner
using (true);
revoke all on table compare_v2.app_serving_releases from public, anon, authenticated, service_role;

-- The existing dedicated application-function creator is infrastructure shared
-- by public RPCs. It receives read-only access to the exact private relations and
-- columns needed by this SECURITY DEFINER boundary; no DML or sequence privilege.
grant usage on schema compare_v2 to winai_function_owner;
grant select (
  release_key,
  serving_contract_version,
  deployment_manifest_hash,
  deployment_manifest_internal_hash,
  selector_registry_hash,
  source_dependency_manifest_hash,
  universe_version
) on compare_v2.app_serving_releases to winai_function_owner;
grant select (
  emission_id,
  fixture_id,
  forecast_emitted_at,
  feature_snapshot_id,
  source_revision_set_hash,
  deployment_manifest_hash,
  deployment_manifest_internal_hash,
  selector_registry_hash,
  source_dependency_manifest_hash,
  universe_version,
  availability_status,
  attempt_id,
  provenance_root_hash,
  selector_outputs
) on compare_v2.forecast_emissions to winai_function_owner;
grant select (id, emission_id, event_type, recorded_at)
on compare_v2.forecast_emission_events to winai_function_owner;

set local role winai_function_owner;

create function public.get_compare_v2_fixture_payload(p_fixture_id integer)
returns table (
  fixture_id integer,
  emission_id uuid,
  emitted_at timestamptz,
  feature_snapshot_id text,
  source_revision_set_hash text,
  deployment_manifest_hash text,
  deployment_manifest_internal_hash text,
  selector_registry_hash text,
  source_dependency_manifest_hash text,
  universe_version text,
  provenance_root_hash text,
  serving_contract_version text,
  readiness text,
  markets jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_release record;
  v_emission record;
  v_candidate_count integer;
  v_ready_count integer;
  v_selector jsonb;
  v_value jsonb;
  v_lines jsonb;
  v_team_lines jsonb;
  v_ranges jsonb;
  v_team_ranges jsonb;
  v_tackles jsonb;
  v_c22 jsonb;
  v_line text;
  v_range text;
  v_side text;
  v_result text;
  v_total_side text;
  v_threshold numeric;
  v_probability numeric;
  v_markets jsonb := '{}'::jsonb;
begin
  if p_fixture_id is null or p_fixture_id <= 0 then
    return;
  end if;

  select
    release.serving_contract_version,
    release.deployment_manifest_hash,
    release.deployment_manifest_internal_hash,
    release.selector_registry_hash,
    release.source_dependency_manifest_hash,
    release.universe_version
  into strict v_release
  from compare_v2.app_serving_releases release
  where release.release_key = 'compare_v2_app_v1';

  select count(*) into v_candidate_count
  from compare_v2.forecast_emissions e
  join lateral (
    select ev.event_type
    from compare_v2.forecast_emission_events ev
    where ev.emission_id = e.emission_id
    order by ev.recorded_at desc, ev.id desc
    limit 1
  ) lifecycle on lifecycle.event_type = 'created'
  where e.fixture_id = p_fixture_id
    and e.attempt_id is not null
    and e.availability_status = 'AVAILABILITY_CERTIFIED'
    and e.deployment_manifest_hash = v_release.deployment_manifest_hash
    and e.deployment_manifest_internal_hash = v_release.deployment_manifest_internal_hash
    and e.selector_registry_hash = v_release.selector_registry_hash
    and e.source_dependency_manifest_hash = v_release.source_dependency_manifest_hash
    and e.universe_version = v_release.universe_version
    and jsonb_typeof(e.selector_outputs) = 'object'
    and jsonb_typeof(e.selector_outputs -> 'selectors') = 'array'
    and jsonb_array_length(e.selector_outputs -> 'selectors') = 59;

  -- There is no certified supersession policy yet. Zero or multiple matching
  -- emissions both fail closed as unavailable instead of selecting by time.
  if v_candidate_count <> 1 then
    return;
  end if;

  select
    e.fixture_id,
    e.emission_id,
    e.forecast_emitted_at,
    e.feature_snapshot_id,
    e.source_revision_set_hash,
    e.deployment_manifest_hash,
    e.deployment_manifest_internal_hash,
    e.selector_registry_hash,
    e.source_dependency_manifest_hash,
    e.universe_version,
    e.provenance_root_hash,
    e.selector_outputs
  into strict v_emission
  from compare_v2.forecast_emissions e
  join lateral (
    select ev.event_type
    from compare_v2.forecast_emission_events ev
    where ev.emission_id = e.emission_id
    order by ev.recorded_at desc, ev.id desc
    limit 1
  ) lifecycle on lifecycle.event_type = 'created'
  where e.fixture_id = p_fixture_id
    and e.attempt_id is not null
    and e.availability_status = 'AVAILABILITY_CERTIFIED'
    and e.deployment_manifest_hash = v_release.deployment_manifest_hash
    and e.deployment_manifest_internal_hash = v_release.deployment_manifest_internal_hash
    and e.selector_registry_hash = v_release.selector_registry_hash
    and e.source_dependency_manifest_hash = v_release.source_dependency_manifest_hash
    and e.universe_version = v_release.universe_version
    and jsonb_typeof(e.selector_outputs) = 'object'
    and jsonb_typeof(e.selector_outputs -> 'selectors') = 'array'
    and jsonb_array_length(e.selector_outputs -> 'selectors') = 59;

  select count(*) into v_ready_count
  from jsonb_array_elements(v_emission.selector_outputs -> 'selectors') selector
  where selector ->> 'selector_id' in (
      'btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo'
    )
    and selector ->> 'computation_status' = 'COMPUTED'
    and selector ->> 'product_status' = 'READY';

  if v_ready_count <> 8 then
    return;
  end if;

  for v_selector in
    select selector
    from jsonb_array_elements(v_emission.selector_outputs -> 'selectors') selector
    where selector ->> 'selector_id' in (
        'btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo'
      )
      and selector ->> 'computation_status' = 'COMPUTED'
      and selector ->> 'product_status' = 'READY'
  loop
    v_value := v_selector -> 'value';

    if v_selector ->> 'selector_id' = 'btts' then
      v_markets := v_markets || jsonb_build_object('btts', jsonb_build_object(
        'selector_id','btts','family',v_selector->>'family','period','FT','scope',v_selector->>'scope',
        'status','READY','provenance_hash',v_selector->>'provenance_hash',
        'yes_percent',(v_value->>'yes')::numeric * 100,
        'no_percent',(v_value->>'no')::numeric * 100
      ));

    elsif v_selector ->> 'selector_id' = 'uo_match' then
      v_lines := '[]'::jsonb;
      foreach v_line in array array['0.5','1.5','2.5','3.5','4.5'] loop
        v_lines := v_lines || jsonb_build_array(jsonb_build_object(
          'line',v_line::numeric,
          'over_percent',(jsonb_extract_path_text(v_value,v_line,'over'))::numeric * 100,
          'under_percent',(jsonb_extract_path_text(v_value,v_line,'under'))::numeric * 100
        ));
      end loop;
      v_markets := v_markets || jsonb_build_object('uo_match', jsonb_build_object(
        'selector_id','uo_match','family',v_selector->>'family','period','FT','scope','match',
        'status','READY','provenance_hash',v_selector->>'provenance_hash','lines',v_lines
      ));

    elsif v_selector ->> 'selector_id' = 'uo_team' then
      v_team_lines := '[]'::jsonb;
      foreach v_side in array array['home','away'] loop
        foreach v_line in array array['0.5','1.5','2.5','3.5','4.5'] loop
          v_team_lines := v_team_lines || jsonb_build_array(jsonb_build_object(
            'side',v_side,'line',v_line::numeric,
            'over_percent',(jsonb_extract_path_text(v_value,v_side,v_line,'over'))::numeric * 100,
            'under_percent',(jsonb_extract_path_text(v_value,v_side,v_line,'under'))::numeric * 100
          ));
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('uo_team', jsonb_build_object(
        'selector_id','uo_team','family',v_selector->>'family','period','FT','scope','team',
        'status','READY','provenance_hash',v_selector->>'provenance_hash','lines',v_team_lines
      ));

    elsif v_selector ->> 'selector_id' = 'multigol_match' then
      v_ranges := '[]'::jsonb;
      foreach v_range in array array['1-2','1-3','1-4','1-5','1-6','2-3','2-4','2-5','2-6','3-4','3-5','3-6','4-6','5-6'] loop
        v_ranges := v_ranges || jsonb_build_array(jsonb_build_object(
          'range',v_range,'probability_percent',(v_value->>v_range)::numeric * 100
        ));
      end loop;
      v_markets := v_markets || jsonb_build_object('multigol_match', jsonb_build_object(
        'selector_id','multigol_match','family',v_selector->>'family','period','FT','scope','match',
        'status','READY','provenance_hash',v_selector->>'provenance_hash','ranges',v_ranges
      ));

    elsif v_selector ->> 'selector_id' = 'multigol_team' then
      v_team_ranges := '[]'::jsonb;
      foreach v_side in array array['home','away'] loop
        foreach v_range in array array['1-2','1-3','1-4','1-5','1-6','2-3','2-4','2-5','2-6','3-4','3-5','3-6','4-6','5-6'] loop
          v_team_ranges := v_team_ranges || jsonb_build_array(jsonb_build_object(
            'side',v_side,'range',v_range,
            'probability_percent',(jsonb_extract_path_text(v_value,v_side,v_range))::numeric * 100
          ));
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('multigol_team', jsonb_build_object(
        'selector_id','multigol_team','family',v_selector->>'family','period','FT','scope','team',
        'status','READY','provenance_hash',v_selector->>'provenance_hash','ranges',v_team_ranges
      ));

    elsif v_selector ->> 'selector_id' = 'possession' then
      v_markets := v_markets || jsonb_build_object('possession', jsonb_build_object(
        'selector_id','possession','family',v_selector->>'family','period','FT','scope','match',
        'status','READY','provenance_hash',v_selector->>'provenance_hash',
        'expected_home_percent',(v_value->>'home')::numeric,
        'expected_away_percent',(v_value->>'away')::numeric
      ));

    elsif v_selector ->> 'selector_id' = 'tackles' then
      v_threshold := (v_value->0->>'dynamic_line')::numeric;
      select coalesce(sum(p::numeric) filter (where ordinality - 1 > v_threshold),0) * 100
        into v_probability
      from jsonb_array_elements_text(v_value->0->'distribution'->'total_pmf') with ordinality as pmf(p,ordinality);
      v_tackles := jsonb_build_object(
        'selector_id','tackles','family',v_selector->>'family','period','FT','scope','match',
        'status','READY','provenance_hash',v_selector->>'provenance_hash',
        'expected_home',(v_value->0->'expected'->>'home')::numeric,
        'expected_away',(v_value->0->'expected'->>'away')::numeric,
        'expected_total',(v_value->0->'expected'->>'total')::numeric,
        'line',v_threshold,
        'over_percent',v_probability
      );
      select coalesce(sum(p::numeric) filter (where ordinality - 1 <= v_threshold),0) * 100
        into v_probability
      from jsonb_array_elements_text(v_value->0->'distribution'->'total_pmf') with ordinality as pmf(p,ordinality);
      v_tackles := v_tackles || jsonb_build_object('under_percent',v_probability);
      v_markets := v_markets || jsonb_build_object('tackles',v_tackles);

    elsif v_selector ->> 'selector_id' = 'c22_2t_1x2_uo' then
      v_c22 := jsonb_build_object(
        'selector_id','c22_2t_1x2_uo','family',v_selector->>'family','period','H2','scope','match',
        'status','READY','provenance_hash',v_selector->>'provenance_hash','outcomes','[]'::jsonb
      );
      foreach v_line in array array['0.5','1.5','2.5'] loop
        foreach v_result in array array['H','D','A'] loop
          foreach v_total_side in array array['OVER','UNDER'] loop
            select coalesce(sum(cell.probability),0) * 100 into v_probability
            from (
              select probability::numeric as probability,
                     home_ordinality - 1 as home_goals,
                     away_ordinality - 1 as away_goals
              from jsonb_array_elements(v_value->'h2'->'score_matrix') with ordinality as home_row(row_value,home_ordinality)
              cross join lateral jsonb_array_elements_text(home_row.row_value) with ordinality as away_cell(probability,away_ordinality)
            ) cell
            where case v_result
                    when 'H' then cell.home_goals > cell.away_goals
                    when 'D' then cell.home_goals = cell.away_goals
                    else cell.home_goals < cell.away_goals
                  end
              and case v_total_side
                    when 'OVER' then cell.home_goals + cell.away_goals > v_line::numeric
                    else cell.home_goals + cell.away_goals <= v_line::numeric
                  end;
            v_c22 := jsonb_set(v_c22,'{outcomes}',(v_c22->'outcomes') || jsonb_build_array(jsonb_build_object(
              'line',v_line::numeric,'result',v_result,'total_side',v_total_side,
              'probability_percent',v_probability
            )));
          end loop;
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('c22_2t_1x2_uo',v_c22);
    end if;
  end loop;

  if not (v_markets ?& array['btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo']) then
    return;
  end if;

  fixture_id := v_emission.fixture_id;
  emission_id := v_emission.emission_id;
  emitted_at := v_emission.forecast_emitted_at;
  feature_snapshot_id := v_emission.feature_snapshot_id;
  source_revision_set_hash := v_emission.source_revision_set_hash;
  deployment_manifest_hash := v_emission.deployment_manifest_hash;
  deployment_manifest_internal_hash := v_emission.deployment_manifest_internal_hash;
  selector_registry_hash := v_emission.selector_registry_hash;
  source_dependency_manifest_hash := v_emission.source_dependency_manifest_hash;
  universe_version := v_emission.universe_version;
  provenance_root_hash := v_emission.provenance_root_hash;
  serving_contract_version := v_release.serving_contract_version;
  readiness := 'READY';
  markets := v_markets;
  return next;
end;
$function$;

revoke all on function public.get_compare_v2_fixture_payload(integer)
from public, anon, authenticated, service_role;
grant execute on function public.get_compare_v2_fixture_payload(integer)
to authenticated;

reset role;

revoke all on table compare_v2.app_serving_releases from public, anon, authenticated, service_role;
revoke all on function public.get_compare_v2_fixture_payload(integer) from public, anon, service_role;

commit;
