begin;

-- Wave 1 uses a new serving function and immutable release row; v1 is untouched.
set local lock_timeout = '5s';
set local statement_timeout = '120s';

insert into compare_v2.app_serving_releases (
  release_key,serving_contract_version,deployment_manifest_hash,
  deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,universe_version
) values (
  'compare_v2_app_v2','2.0.0',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'future_winalyze_v1_excludes_27_390_486_609'
);
insert into compare_v2.producer_releases (
  producer_release_id,app_release_key,package_manifest_sha256,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,bridge_provenance_hash,universe_version,
  lookahead,max_attempts_per_cycle,max_claims_per_batch
) values (
  'compare_v2_producer_1_1_0','compare_v2_app_v2',
  'a230ff2f9cadb9f9e900ef51c619039a51eba19685ea92e7fc792d3d81f3bebe',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d',
  'future_winalyze_v1_excludes_27_390_486_609',interval '7 days',3,20
);

set local role winai_function_owner;

create function public.get_compare_v2_fixture_payload_v2(p_fixture_id integer)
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
  v_wave1_count integer;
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
  where release.release_key = 'compare_v2_app_v2';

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

  if v_emission.selector_outputs->>'wave1_registry_version' is distinct from 'compare_v2_wave1_selector_v1'
    or jsonb_typeof(v_emission.selector_outputs->'wave1_selectors') is distinct from 'array' then
    return;
  end if;
  select count(*) into v_wave1_count
  from jsonb_array_elements(v_emission.selector_outputs->'wave1_selectors') s
  where s->>'selector_id' in (
    'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
    'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under'
  ) and s->>'computation_status' = 'COMPUTED'
    and s->>'product_status' = 'READY'
    and s->>'feature_snapshot_id' = v_emission.feature_snapshot_id
    and s->>'source_revision_set_hash' = v_emission.source_revision_set_hash
    and s->>'deployment_manifest_hash' = v_emission.deployment_manifest_hash
    and s->>'frozen_selector_registry_hash' = '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4'
    and s->>'universe_version' = v_emission.universe_version
    and s->>'fixture_id' = p_fixture_id::text
    and s->>'derivation_contract' = 'compare_v2_wave1_selector_v1'
    and s->>'provenance_hash' ~ '^[0-9a-f]{64}$'
    and jsonb_typeof(s->'value') = 'object';
  if jsonb_array_length(v_emission.selector_outputs->'wave1_selectors') <> 8
    or v_wave1_count <> 8
    or (select count(distinct s->>'selector_id') from jsonb_array_elements(v_emission.selector_outputs->'wave1_selectors') s) <> 8 then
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

  for v_selector in
    select value from jsonb_array_elements(v_emission.selector_outputs->'wave1_selectors') as elements(value)
  loop
    v_value := v_selector->'value';
    v_lines := '[]'::jsonb;
    if v_selector->>'selector_id' = 'uo_match_1h' then
      foreach v_line in array array['0.5','1.5','2.5'] loop
        v_lines := v_lines || jsonb_build_array(jsonb_build_object(
          'line',v_line::numeric,
          'over_percent',(v_value->v_line->>'over')::numeric * 100,
          'under_percent',(v_value->v_line->>'under')::numeric * 100));
      end loop;
      v_markets := v_markets || jsonb_build_object('uo_match_1h',jsonb_build_object(
        'selector_id','uo_match_1h','family','GOALS','period','H1','scope','match','status','READY',
        'provenance_hash',v_selector->>'provenance_hash','lines',v_lines));
    elsif v_selector->>'selector_id' = 'uo_team_1h' then
      foreach v_side in array array['home','away'] loop
        foreach v_line in array array['0.5','1.5'] loop
          v_lines := v_lines || jsonb_build_array(jsonb_build_object(
            'side',v_side,'line',v_line::numeric,
            'over_percent',(v_value->v_side->v_line->>'over')::numeric * 100,
            'under_percent',(v_value->v_side->v_line->>'under')::numeric * 100));
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('uo_team_1h',jsonb_build_object(
        'selector_id','uo_team_1h','family','GOALS','period','H1','scope','team','status','READY',
        'provenance_hash',v_selector->>'provenance_hash','lines',v_lines));
    elsif v_selector->>'selector_id' = 'c06_gng_uo' then
      foreach v_line in array array['0.5','1.5','2.5','3.5','4.5'] loop
        foreach v_result in array array['goal','nogoal'] loop
          foreach v_total_side in array array['over','under'] loop
            v_lines := v_lines || jsonb_build_array(jsonb_build_object(
              'line',v_line::numeric,'goal_side',v_result,'total_side',v_total_side,
              'probability_percent',(v_value->v_line->>(v_result||'_'||v_total_side))::numeric * 100));
          end loop;
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('c06_gng_uo',jsonb_build_object(
        'selector_id','c06_gng_uo','family','GOAL_COMBO','period','FT','scope','match','status','READY',
        'provenance_hash',v_selector->>'provenance_hash','outcomes',v_lines));
    elsif v_selector->>'selector_id' = 'c16_uo_home_away' then
      foreach v_line in array array['0.5','1.5','2.5','3.5','4.5'] loop
        foreach v_result in array array['over','under'] loop
          foreach v_total_side in array array['over','under'] loop
            v_lines := v_lines || jsonb_build_array(jsonb_build_object(
              'line',v_line::numeric,'home_side',v_result,'away_side',v_total_side,
              'probability_percent',(v_value->v_line->>('home_'||v_result||'_away_'||v_total_side))::numeric * 100));
          end loop;
        end loop;
      end loop;
      v_markets := v_markets || jsonb_build_object('c16_uo_home_away',jsonb_build_object(
        'selector_id','c16_uo_home_away','family','GOAL_COMBO','period','FT','scope','match','status','READY',
        'provenance_hash',v_selector->>'provenance_hash','outcomes',v_lines));
    else
      foreach v_line in array array['0.5','1.5','2.5','3.5','4.5'] loop
        v_lines := v_lines || jsonb_build_array(jsonb_build_object(
          'line',v_line::numeric,
          'yes_percent',(v_value->v_line->>'yes')::numeric * 100,
          'no_percent',(v_value->v_line->>'no')::numeric * 100));
      end loop;
      v_markets := v_markets || jsonb_build_object(v_selector->>'selector_id',jsonb_build_object(
        'selector_id',v_selector->>'selector_id','family','GOAL_COMBO','period','FT','scope','match','status','READY',
        'provenance_hash',v_selector->>'provenance_hash','lines',v_lines));
    end if;
  end loop;

  if not (v_markets ?& array[
    'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
    'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under'])
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)')
    or jsonb_array_length(v_markets->'uo_match_1h'->'lines') <> 3
    or jsonb_array_length(v_markets->'uo_team_1h'->'lines') <> 4
    or jsonb_array_length(v_markets->'c06_gng_uo'->'outcomes') <> 20
    or jsonb_array_length(v_markets->'c16_uo_home_away'->'outcomes') <> 20
    or jsonb_array_length(v_markets->'cc_goal_or_over'->'lines') <> 5
    or jsonb_array_length(v_markets->'cc_goal_or_under'->'lines') <> 5
    or jsonb_array_length(v_markets->'cc_nogoal_or_over'->'lines') <> 5
    or jsonb_array_length(v_markets->'cc_nogoal_or_under'->'lines') <> 5 then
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

create function compare_v2.producer_persist_emission_v2(
  p_claim_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text
) returns uuid
language plpgsql volatile security definer set search_path='' as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_release compare_v2.producer_releases%rowtype; v_emission uuid; v_kickoff timestamptz;
  v_ready integer; v_unique integer; v_wave1_ready integer; v_wave1_unique integer; v_markets jsonb;
begin
  if jsonb_typeof(p_selector_outputs)<>'object' or jsonb_typeof(p_selector_outputs->'selectors')<>'array'
    or jsonb_array_length(p_selector_outputs->'selectors')<>59
    or p_selector_outputs->>'wave1_registry_version' is distinct from 'compare_v2_wave1_selector_v1'
    or jsonb_typeof(p_selector_outputs->'wave1_selectors') is distinct from 'array'
    or jsonb_array_length(p_selector_outputs->'wave1_selectors')<>8
    or jsonb_typeof(p_selector_status_summary)<>'object' or jsonb_typeof(p_availability_notes)<>'array'
    or coalesce(p_provenance_root_hash,'')!~'^[0-9a-f]{64}$' then
    raise exception using errcode='22023',message='compare_v2: producer emission payload is invalid';
  end if;
  select count(distinct selector->>'selector_id') into v_unique from jsonb_array_elements(p_selector_outputs->'selectors') selector;
  select count(*) into v_ready from jsonb_array_elements(p_selector_outputs->'selectors') selector
  where selector->>'selector_id' in ('btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo')
    and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY';
  if v_unique<>59 or v_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: producer output is not a complete app-servable emission';
  end if;
  select count(distinct selector->>'selector_id'),count(*) filter (
    where selector->>'selector_id' in (
      'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
      'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under')
      and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY'
      and selector->>'derivation_contract'='compare_v2_wave1_selector_v1'
      and jsonb_typeof(selector->'value')='object'
  ) into v_wave1_unique,v_wave1_ready
  from jsonb_array_elements(p_selector_outputs->'wave1_selectors') selector;
  if v_wave1_unique<>8 or v_wave1_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: incomplete Wave 1 selector output';
  end if;
  select * into v_pa from compare_v2.producer_claim_attempts where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim from compare_v2.producer_claims where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state<>'SCORER_SUCCEEDED' or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer emission attempt is not authorized';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_fixture:'||v_claim.fixture_id::text,0));
  select * into strict v_attempt from compare_v2.forecast_inference_attempts where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_release from compare_v2.producer_releases where producer_release_id=v_claim.producer_release_id;
  if v_release.producer_release_id <> 'compare_v2_producer_1_1_0'
    or v_release.app_release_key <> 'compare_v2_app_v2' then
    raise exception using errcode='22023',message='compare_v2: Wave 1 release identity mismatch';
  end if;
  select event_time into v_kickoff from compare_v2.availability_ledger where id=v_claim.schedule_ledger_id;
  if clock_timestamp()>=v_kickoff or v_source.source_revision_set_hash<>v_claim.source_revision_set_hash then
    raise exception using errcode='22023',message='compare_v2: producer emission violates frozen prospective state';
  end if;
  insert into compare_v2.forecast_emissions(
    fixture_id,attempt_id,availability_cutoff_at,feature_snapshot_id,source_revision_set_hash,
    deployment_manifest_hash,contract_registry_hash,universe_version,availability_status,
    selector_status_summary,availability_notes,bridge_provenance_hash,
    deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,
    provenance_root_hash,selector_outputs
  ) values (
    v_claim.fixture_id,v_attempt.attempt_id,v_attempt.availability_cutoff_at,v_source.feature_snapshot_id,
    v_source.source_revision_set_hash,v_release.deployment_manifest_hash,v_release.selector_registry_hash,
    v_release.universe_version,'AVAILABILITY_CERTIFIED',p_selector_status_summary,p_availability_notes,
    v_release.bridge_provenance_hash,v_release.deployment_manifest_internal_hash,v_release.selector_registry_hash,
    v_release.source_dependency_manifest_hash,p_provenance_root_hash,p_selector_outputs
  ) returning emission_id into v_emission;
  insert into compare_v2.forecast_emission_events(emission_id,event_type) values(v_emission,'created');
  insert into compare_v2.forecast_emission_feature_lineage(emission_id,feature_key,source_revision_set_hash)
  values(v_emission,'compare_v2:producer_feature_snapshot_root',v_source.source_revision_set_hash);

  -- A new version may prospectively refresh a fixture previously emitted by
  -- the normal v1 producer. Retire only normal-producer emissions, never a
  -- bounded-shadow emission that happens to share frozen artifact identity.
  insert into compare_v2.forecast_emission_events(emission_id,event_type,reason)
  select e.emission_id,'invalidated','superseded_by:'||v_emission::text
  from compare_v2.forecast_emissions e
  join compare_v2.producer_claims previous_claim
    on previous_claim.emission_id=e.emission_id
   and previous_claim.producer_release_id in (
     'compare_v2_producer_1_0_0','compare_v2_producer_1_1_0'
   )
  join lateral (
    select ev.event_type from compare_v2.forecast_emission_events ev
    where ev.emission_id=e.emission_id order by ev.recorded_at desc,ev.id desc limit 1
  ) lifecycle on lifecycle.event_type='created'
  where e.emission_id<>v_emission and e.fixture_id=v_claim.fixture_id;

  -- Validate the exact production serving projection before this transaction
  -- can become visible. Any malformed/partial frozen output rolls back the new
  -- emission and every supersession event together.
  select markets into v_markets
  from public.get_compare_v2_fixture_payload_v2(v_claim.fixture_id)
  where emission_id=v_emission and readiness='READY';
  if not found
    or not (v_markets ?& array[
      'btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo',
      'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
      'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under'])
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)')
    or jsonb_array_length(v_markets->'uo_match'->'lines')<>5
    or jsonb_array_length(v_markets->'uo_team'->'lines')<>10
    or jsonb_array_length(v_markets->'multigol_match'->'ranges')<>14
    or jsonb_array_length(v_markets->'multigol_team'->'ranges')<>28
    or jsonb_array_length(v_markets->'c22_2t_1x2_uo'->'outcomes')<>18
    or jsonb_array_length(v_markets->'uo_match_1h'->'lines')<>3
    or jsonb_array_length(v_markets->'uo_team_1h'->'lines')<>4
    or jsonb_array_length(v_markets->'c06_gng_uo'->'outcomes')<>20
    or jsonb_array_length(v_markets->'c16_uo_home_away'->'outcomes')<>20 then
    raise exception using errcode='22023',message='compare_v2: producer emission fails the app serving contract';
  end if;

  update compare_v2.producer_claim_attempts set state='SUCCEEDED',finished_at=clock_timestamp()
    where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims set state='SUCCEEDED',emission_id=v_emission,
    lease_expires_at=null,completed_at=clock_timestamp() where producer_claim_id=v_claim.producer_claim_id;
  return v_emission;
end $$;

revoke all on function public.get_compare_v2_fixture_payload_v2(integer)
  from public,anon,authenticated,service_role;
grant execute on function public.get_compare_v2_fixture_payload_v2(integer)
  to authenticated;
revoke all on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
  from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
  to compare_v2_producer_runtime;

reset role;
commit;
