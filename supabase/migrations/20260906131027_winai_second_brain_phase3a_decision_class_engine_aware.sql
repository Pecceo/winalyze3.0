-- The two engines carry DISJOINT gate vocabularies in meta. Measured over the
-- last 10 days of production:
--   ai_stats_v2 (17,620): can_enter_prediction_ai 17,620 | qualifies_value_bet 17,620
--                         skip_reason 5,337 | risk_flags 17,620 | gate_version 17,620
--                         value_bet_block_reason 0
--   ai_v1       (33,568): value_bet_block_reason 33,568 (NULL on 203 = the accepted ones)
--                         can_enter_prediction_ai 0 | qualifies_value_bet 0
--                         skip_reason 0 | risk_flags 0 | gate_version 0
-- A single flat CASE therefore mislabels both engines: AI Stats rejections fall
-- through to 'unknown' (no block reason exists), and AI 2.0 acceptances fall
-- through to 'unknown' (their block reason is present-but-NULL, not absent).
-- Dispatch on the vocabulary actually present instead.
set local role winai_function_owner;

create or replace function public.capture_prediction_episode_event()
returns trigger
language plpgsql
as $function$
declare
  k_excluded constant text[] := array[
    'id', 'last_updated',
    'emitted_at', 'emitted_at_first', 'minutes_to_kickoff_at_emit',
    'settlement_status', 'settlement_result', 'actual_value', 'actual_label', 'settled_at',
    'closing_status', 'closing_odd_id', 'odds_closing', 'implied_probability_closing',
    'closing_captured_at', 'closing_source_updated_at', 'closing_minutes_to_kickoff',
    'clv_odds_abs', 'clv_odds_pct', 'clv_implied_prob_abs', 'clv_implied_prob_rel_pct'
  ];
  v_new_fp    text;
  v_old_fp    text;
  v_reason    text;
  v_meta      jsonb;
  v_snapshot  jsonb;
  v_model_sha text;
  v_rest      jsonb;
  v_ko        timestamptz;
  v_ko_prov   text;
  v_mtk       integer;
  v_class     text;
begin
  v_new_fp := md5((to_jsonb(new) - k_excluded)::text);

  if tg_op = 'UPDATE' then
    v_old_fp := md5((to_jsonb(old) - k_excluded)::text);
    if v_old_fp = v_new_fp then
      if exists (select 1 from public.prediction_episode_events e
                  where e.prediction_key = new.prediction_key) then
        return null;
      end if;
      v_reason := 'baseline_no_prior_event';
    else
      v_reason := 'decision_changed';
    end if;
  else
    v_reason := 'insert';
  end if;

  v_meta     := coalesce(new.meta, '{}'::jsonb);
  v_snapshot := v_meta -> 'model_snapshot';
  v_rest     := v_meta - 'model_snapshot';

  if v_snapshot is not null then
    v_model_sha := encode(sha256(convert_to(v_snapshot::text, 'UTF8')), 'hex');
    insert into public.prediction_episode_model_snapshots (model_sha, snapshot, byte_size)
    values (v_model_sha, v_snapshot, octet_length(v_snapshot::text))
    on conflict (model_sha) do nothing;
  end if;

  -- engine-aware decision class
  if v_meta ? 'can_enter_prediction_ai' then          -- AI Stats V24 vocabulary
    if coalesce((v_meta->>'can_enter_prediction_ai')::boolean, false)
       or coalesce((v_meta->>'qualifies_value_bet')::boolean, false) then
      v_class := 'accepted';
    elsif (v_meta->>'skip_reason') is not null then
      v_class := 'skipped';
    else
      v_class := 'rejected';
    end if;
  elsif v_meta ? 'value_bet_block_reason' then        -- AI 2.0 vocabulary
    if (v_meta->>'value_bet_block_reason') is null then
      v_class := 'accepted';
    else
      v_class := 'rejected';
    end if;
  else
    v_class := 'unknown';
  end if;

  begin
    select f.date into v_ko from public.fixtures f where f.id = new.fixture_id;
    if v_ko is not null then
      v_ko_prov := 'fixtures_date_at_capture';
      v_mtk := floor(extract(epoch from (v_ko - clock_timestamp())) / 60.0)::int;
    else
      v_ko_prov := 'unavailable';
    end if;
  exception when others then
    v_ko := null; v_ko_prov := 'lookup_failed';
  end;

  insert into public.prediction_episode_events (
    prediction_key, source_emission_id, fixture_id, league_id, market_id, market_key,
    market_family, correlation_family, bookmaker_id, odd_id, selection_key, selection_label,
    scope, side, direction, line, line_key, total, handicap, entity_id, team_id, card_id,
    raw_model_version, decision_version, gate_version,
    evaluated_at, engine_emitted_at, engine_emitted_at_first,
    fixture_kickoff_at, kickoff_provenance, minutes_to_kickoff, decision_is_prematch,
    model_probability_pre_blend, prob_raw, prob_cal, prob_final, probability_source,
    expected, used_lambda, lambda_home, lambda_away, lambda_total, model_sha,
    calibration_run_id_used, calibration_applied, calibration_source, calibration_reason,
    calibration_factor, calibration_sample_size, calibration_reliability_effective,
    calibration_bucket_distance, calibration_prob_delta, calibration_guard_passed,
    decision_odds, decision_implied_prob, fair_prob_novig, market_overround,
    edge, edge_novig, expected_value,
    decision_class, quality_class, market_skill_class, value_bet_block_reason, skip_reason,
    confidence, bet_score, is_playable, market_status, gate_thresholds, risk_flags,
    meta_rest, decision_fingerprint, prev_decision_fingerprint, capture_reason,
    source_txid, tg_op
  ) values (
    new.prediction_key, new.id, new.fixture_id, new.league_id, new.market_id, new.market_key,
    new.market_family, new.correlation_family, new.bookmaker_id, new.odd_id,
    new.selection_key, new.selection_label, new.scope, new.side, new.direction,
    new.line, new.line_key, new.total, new.handicap, new.entity_id, new.team_id, new.card_id,
    new.raw_model_version, v_meta->>'decision_version', v_meta->>'gate_version',
    clock_timestamp(), new.emitted_at, new.emitted_at_first,
    v_ko, v_ko_prov, v_mtk,
    case when v_ko is null then null else clock_timestamp() <= v_ko end,
    (v_meta->>'model_probability_pre_blend')::numeric, new.prob_raw, new.prob_cal,
    (v_meta->>'prob')::numeric, new.probability_source,
    new.expected, new.used_lambda, new.lambda_home, new.lambda_away, new.lambda_total,
    v_model_sha,
    new.calibration_run_id_used, new.calibration_applied, new.calibration_source,
    new.calibration_reason, new.calibration_factor, new.calibration_sample_size,
    new.calibration_reliability_effective, new.calibration_bucket_distance,
    new.calibration_prob_delta, new.calibration_guard_passed,
    new.odds_decimal, new.implied_probability, new.fair_prob_novig, new.market_overround,
    new.edge, new.edge_novig, new.expected_value,
    v_class,
    new.quality_class, v_meta->>'market_skill_class',
    v_meta->>'value_bet_block_reason', v_meta->>'skip_reason',
    new.confidence, new.bet_score,
    (v_meta->>'is_playable')::boolean, v_meta->>'market_status',
    v_meta->'gate_thresholds', v_meta->'risk_flags',
    v_rest, v_new_fp, v_old_fp, v_reason,
    txid_current(), tg_op
  );

  return null;

exception when others then
  begin
    insert into public.prediction_episode_capture_health
      (prediction_key, source_emission_id, tg_op, sqlstate, message)
    values (new.prediction_key, new.id, tg_op, sqlstate, left(sqlerrm, 500));
  exception when others then
    null;
  end;
  return null;
end;
$function$;

reset role;;
