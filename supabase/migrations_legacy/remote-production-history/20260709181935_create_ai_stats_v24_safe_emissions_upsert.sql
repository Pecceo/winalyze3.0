create or replace function public.upsert_prediction_emissions_stats_v24(p_payload jsonb)
returns table (
  input_rows integer,
  deduped_rows integer,
  duplicate_rows_removed integer,
  updated_rows integer,
  inserted_rows integer,
  stale_conflict_rows_deleted integer
)
language plpgsql
as $$
declare
  v_input_rows integer := 0;
  v_deduped_rows integer := 0;
  v_deleted_rows integer := 0;
  v_updated_rows integer := 0;
  v_inserted_rows integer := 0;
begin
  drop table if exists pg_temp._ai_stats_v24_emissions_norm;

  create temp table _ai_stats_v24_emissions_norm on commit drop as
  with incoming as (
    select *
    from jsonb_to_recordset(coalesce(p_payload, '[]'::jsonb)) as x(
      fixture_id integer,
      card_id text,
      prediction_key text,
      scope text,
      market_key text,
      entity_id bigint,
      team_id bigint,
      side text,
      direction text,
      line numeric,
      expected numeric,
      prob numeric,
      confidence numeric,
      odds_decimal numeric,
      prob_raw numeric,
      prob_cal numeric,
      market_id integer,
      league_id integer,
      market_family text,
      selection_label text,
      line_key text,
      total numeric,
      handicap numeric,
      implied_probability numeric,
      edge numeric,
      expected_value numeric,
      bet_score numeric,
      quality_class text,
      probability_source text,
      used_lambda numeric,
      lambda_home numeric,
      lambda_away numeric,
      lambda_total numeric,
      odd_id bigint,
      meta jsonb,
      selection_key text,
      settlement_status text,
      raw_model_version text,
      calibration_run_id_used bigint,
      bookmaker_id integer,
      correlation_family text,
      calibration_metadata_exists boolean,
      calibration_applied boolean,
      calibration_source text,
      calibration_reason text,
      calibration_wins integer,
      calibration_losses integer,
      calibration_bucket_center numeric,
      calibration_bucket_distance numeric,
      calibration_guard_passed boolean,
      calibration_sample_size integer,
      calibration_reliability_raw numeric,
      calibration_reliability_effective numeric,
      calibration_weight_effective numeric,
      calibration_shift_logit numeric,
      calibration_prob_delta numeric
    )
  ),
  normalized_raw as (
    select
      fixture_id,
      coalesce(card_id, prediction_key) as card_id,
      prediction_key,
      coalesce(scope, 'ft') as scope,
      market_key,
      entity_id,
      team_id,
      side,
      coalesce(direction, selection_key, 'unknown') as direction,
      line,
      expected,
      coalesce(prob, prob_raw, 0) as prob,
      confidence,
      odds_decimal,
      prob_raw,
      prob_cal,
      market_id,
      league_id,
      coalesce(market_family, 'STATS') as market_family,
      selection_label,
      line_key,
      total,
      handicap,
      implied_probability,
      edge,
      expected_value,
      bet_score,
      quality_class,
      coalesce(calibration_sample_size, 0) as calibration_sample_size,
      probability_source,
      used_lambda,
      lambda_home,
      lambda_away,
      lambda_total,
      odd_id,
      coalesce(meta, '{}'::jsonb) as meta,
      selection_key,
      coalesce(settlement_status, 'open') as settlement_status,
      coalesce(raw_model_version, 'ai_stats_v2') as raw_model_version,
      calibration_run_id_used,
      bookmaker_id,
      correlation_family,
      coalesce(calibration_metadata_exists, false) as calibration_metadata_exists,
      coalesce(calibration_applied, false) as calibration_applied,
      calibration_source,
      calibration_reason,
      calibration_wins,
      calibration_losses,
      calibration_bucket_center,
      calibration_bucket_distance,
      calibration_guard_passed,
      calibration_reliability_raw,
      calibration_reliability_effective,
      calibration_weight_effective,
      calibration_shift_logit,
      calibration_prob_delta
    from incoming
    where prediction_key is not null
      and fixture_id is not null
      and odd_id is not null
  ),
  ranked_odd as (
    select
      n.*,
      row_number() over (
        partition by n.odd_id
        order by
          n.expected_value desc nulls last,
          n.edge desc nulls last,
          n.odds_decimal asc nulls last,
          n.confidence desc nulls last,
          n.bet_score desc nulls last,
          n.prediction_key asc nulls last
      ) as odd_rn
    from normalized_raw n
  ),
  dedup_odd as (
    select *
    from ranked_odd
    where odd_rn = 1
  ),
  ranked_key as (
    select
      d.*,
      row_number() over (
        partition by d.prediction_key
        order by
          d.expected_value desc nulls last,
          d.edge desc nulls last,
          d.odds_decimal asc nulls last,
          d.confidence desc nulls last,
          d.bet_score desc nulls last,
          d.odd_id asc nulls last
      ) as key_rn
    from dedup_odd d
  )
  select *
  from ranked_key
  where key_rn = 1;

  select count(*) into v_input_rows
  from jsonb_to_recordset(coalesce(p_payload, '[]'::jsonb)) as x(
    fixture_id integer,
    prediction_key text,
    odd_id bigint
  )
  where prediction_key is not null
    and fixture_id is not null
    and odd_id is not null;

  select count(*) into v_deduped_rows
  from pg_temp._ai_stats_v24_emissions_norm;

  -- Se in passato la stessa quota e la stessa prediction_key sono finite su due righe diverse,
  -- teniamo la riga agganciata a odd_id e rimuoviamo solo la riga aperta/stale che bloccherebbe l'update.
  with doomed as (
    select pe.id
    from public.prediction_emissions pe
    join pg_temp._ai_stats_v24_emissions_norm n
      on pe.prediction_key = n.prediction_key
     and pe.odd_id is distinct from n.odd_id
    where coalesce(pe.settlement_status, 'open') not in ('win','loss','void','closed')
      and exists (
        select 1
        from public.prediction_emissions pe_odd
        where pe_odd.odd_id = n.odd_id
          and pe_odd.id <> pe.id
      )
  ),
  del as (
    delete from public.prediction_emissions pe
    using doomed d
    where pe.id = d.id
    returning pe.id
  )
  select count(*) into v_deleted_rows from del;

  with upd as (
    update public.prediction_emissions pe
    set
      fixture_id = n.fixture_id,
      card_id = n.card_id,
      prediction_key = n.prediction_key,
      scope = n.scope,
      market_key = n.market_key,
      entity_id = n.entity_id,
      team_id = n.team_id,
      side = n.side,
      direction = n.direction,
      line = n.line,
      expected = n.expected,
      prob = n.prob,
      confidence = n.confidence,
      odds_decimal = n.odds_decimal,
      prob_raw = n.prob_raw,
      prob_cal = n.prob_cal,
      market_id = n.market_id,
      league_id = n.league_id,
      market_family = n.market_family,
      selection_label = n.selection_label,
      line_key = n.line_key,
      total = n.total,
      handicap = n.handicap,
      implied_probability = n.implied_probability,
      edge = n.edge,
      expected_value = n.expected_value,
      bet_score = n.bet_score,
      quality_class = n.quality_class,
      has_calibration = n.calibration_applied,
      calibration_sample_size = n.calibration_sample_size,
      probability_source = n.probability_source,
      used_lambda = n.used_lambda,
      lambda_home = n.lambda_home,
      lambda_away = n.lambda_away,
      lambda_total = n.lambda_total,
      odd_id = n.odd_id,
      meta = n.meta,
      selection_key = n.selection_key,
      settlement_status = case
        when pe.settlement_status in ('win','loss','void','closed') then pe.settlement_status
        else n.settlement_status
      end,
      raw_model_version = n.raw_model_version,
      calibration_run_id_used = n.calibration_run_id_used,
      bookmaker_id = n.bookmaker_id,
      correlation_family = n.correlation_family,
      calibration_metadata_exists = n.calibration_metadata_exists,
      calibration_applied = n.calibration_applied,
      calibration_source = n.calibration_source,
      calibration_reason = n.calibration_reason,
      calibration_wins = n.calibration_wins,
      calibration_losses = n.calibration_losses,
      calibration_bucket_center = n.calibration_bucket_center,
      calibration_bucket_distance = n.calibration_bucket_distance,
      calibration_guard_passed = n.calibration_guard_passed,
      calibration_reliability_raw = n.calibration_reliability_raw,
      calibration_reliability_effective = n.calibration_reliability_effective,
      calibration_weight_effective = n.calibration_weight_effective,
      calibration_shift_logit = n.calibration_shift_logit,
      calibration_prob_delta = n.calibration_prob_delta,
      last_updated = now()
    from pg_temp._ai_stats_v24_emissions_norm n
    where (pe.odd_id = n.odd_id or pe.prediction_key = n.prediction_key)
      and coalesce(pe.settlement_status, 'open') not in ('win','loss','void','closed')
      and not exists (
        select 1 from public.prediction_emissions other
        where other.odd_id = n.odd_id
          and other.id <> pe.id
      )
      and not exists (
        select 1 from public.prediction_emissions other
        where other.prediction_key = n.prediction_key
          and other.id <> pe.id
      )
    returning pe.id
  )
  select count(*) into v_updated_rows from upd;

  with ins as (
    insert into public.prediction_emissions (
      fixture_id,
      card_id,
      prediction_key,
      scope,
      market_key,
      entity_id,
      team_id,
      side,
      direction,
      line,
      expected,
      prob,
      confidence,
      odds_decimal,
      prob_raw,
      prob_cal,
      market_id,
      league_id,
      market_family,
      selection_label,
      line_key,
      total,
      handicap,
      implied_probability,
      edge,
      expected_value,
      bet_score,
      quality_class,
      has_calibration,
      calibration_sample_size,
      probability_source,
      used_lambda,
      lambda_home,
      lambda_away,
      lambda_total,
      odd_id,
      meta,
      selection_key,
      settlement_status,
      raw_model_version,
      calibration_run_id_used,
      bookmaker_id,
      bookmaker_id_at_emit,
      odd_id_at_emit,
      odds_at_emit,
      implied_prob_at_emit,
      emitted_at_first,
      correlation_family,
      calibration_metadata_exists,
      calibration_applied,
      calibration_source,
      calibration_reason,
      calibration_wins,
      calibration_losses,
      calibration_bucket_center,
      calibration_bucket_distance,
      calibration_guard_passed,
      calibration_reliability_raw,
      calibration_reliability_effective,
      calibration_weight_effective,
      calibration_shift_logit,
      calibration_prob_delta
    )
    select
      n.fixture_id,
      n.card_id,
      n.prediction_key,
      n.scope,
      n.market_key,
      n.entity_id,
      n.team_id,
      n.side,
      n.direction,
      n.line,
      n.expected,
      n.prob,
      n.confidence,
      n.odds_decimal,
      n.prob_raw,
      n.prob_cal,
      n.market_id,
      n.league_id,
      n.market_family,
      n.selection_label,
      n.line_key,
      n.total,
      n.handicap,
      n.implied_probability,
      n.edge,
      n.expected_value,
      n.bet_score,
      n.quality_class,
      n.calibration_applied,
      n.calibration_sample_size,
      n.probability_source,
      n.used_lambda,
      n.lambda_home,
      n.lambda_away,
      n.lambda_total,
      n.odd_id,
      n.meta,
      n.selection_key,
      n.settlement_status,
      n.raw_model_version,
      n.calibration_run_id_used,
      n.bookmaker_id,
      n.bookmaker_id,
      n.odd_id,
      n.odds_decimal,
      n.implied_probability,
      now(),
      n.correlation_family,
      n.calibration_metadata_exists,
      n.calibration_applied,
      n.calibration_source,
      n.calibration_reason,
      n.calibration_wins,
      n.calibration_losses,
      n.calibration_bucket_center,
      n.calibration_bucket_distance,
      n.calibration_guard_passed,
      n.calibration_reliability_raw,
      n.calibration_reliability_effective,
      n.calibration_weight_effective,
      n.calibration_shift_logit,
      n.calibration_prob_delta
    from pg_temp._ai_stats_v24_emissions_norm n
    where not exists (
      select 1
      from public.prediction_emissions pe
      where pe.odd_id = n.odd_id
         or pe.prediction_key = n.prediction_key
    )
    on conflict (odd_id) do update set
      fixture_id = excluded.fixture_id,
      card_id = excluded.card_id,
      prediction_key = excluded.prediction_key,
      scope = excluded.scope,
      market_key = excluded.market_key,
      entity_id = excluded.entity_id,
      team_id = excluded.team_id,
      side = excluded.side,
      direction = excluded.direction,
      line = excluded.line,
      expected = excluded.expected,
      prob = excluded.prob,
      confidence = excluded.confidence,
      odds_decimal = excluded.odds_decimal,
      prob_raw = excluded.prob_raw,
      prob_cal = excluded.prob_cal,
      market_id = excluded.market_id,
      league_id = excluded.league_id,
      market_family = excluded.market_family,
      selection_label = excluded.selection_label,
      line_key = excluded.line_key,
      total = excluded.total,
      handicap = excluded.handicap,
      implied_probability = excluded.implied_probability,
      edge = excluded.edge,
      expected_value = excluded.expected_value,
      bet_score = excluded.bet_score,
      quality_class = excluded.quality_class,
      has_calibration = excluded.has_calibration,
      calibration_sample_size = excluded.calibration_sample_size,
      probability_source = excluded.probability_source,
      used_lambda = excluded.used_lambda,
      lambda_home = excluded.lambda_home,
      lambda_away = excluded.lambda_away,
      lambda_total = excluded.lambda_total,
      meta = excluded.meta,
      selection_key = excluded.selection_key,
      settlement_status = excluded.settlement_status,
      raw_model_version = excluded.raw_model_version,
      calibration_run_id_used = excluded.calibration_run_id_used,
      bookmaker_id = excluded.bookmaker_id,
      correlation_family = excluded.correlation_family,
      calibration_metadata_exists = excluded.calibration_metadata_exists,
      calibration_applied = excluded.calibration_applied,
      calibration_source = excluded.calibration_source,
      calibration_reason = excluded.calibration_reason,
      calibration_wins = excluded.calibration_wins,
      calibration_losses = excluded.calibration_losses,
      calibration_bucket_center = excluded.calibration_bucket_center,
      calibration_bucket_distance = excluded.calibration_bucket_distance,
      calibration_guard_passed = excluded.calibration_guard_passed,
      calibration_reliability_raw = excluded.calibration_reliability_raw,
      calibration_reliability_effective = excluded.calibration_reliability_effective,
      calibration_weight_effective = excluded.calibration_weight_effective,
      calibration_shift_logit = excluded.calibration_shift_logit,
      calibration_prob_delta = excluded.calibration_prob_delta,
      last_updated = now()
    where prediction_emissions.settlement_status not in ('win','loss','void','closed')
    returning id
  )
  select count(*) into v_inserted_rows from ins;

  input_rows := v_input_rows;
  deduped_rows := v_deduped_rows;
  duplicate_rows_removed := greatest(v_input_rows - v_deduped_rows, 0);
  updated_rows := v_updated_rows;
  inserted_rows := v_inserted_rows;
  stale_conflict_rows_deleted := v_deleted_rows;
  return next;
end;
$$;;
