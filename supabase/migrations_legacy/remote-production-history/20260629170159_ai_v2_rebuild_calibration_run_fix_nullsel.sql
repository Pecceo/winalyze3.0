CREATE OR REPLACE FUNCTION public.fn_rebuild_calibration_run(
  p_model text DEFAULT 'ai_v1',
  p_lookback_days int DEFAULT 365,
  p_min_sample int DEFAULT 80,
  p_bucket_width numeric DEFAULT 0.1
) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_run_id bigint;
  v_src int;
  v_specific int; v_fallback int; v_default int;
BEGIN
  SELECT count(*) INTO v_src
  FROM public.prediction_settlements s
  WHERE s.outcome IN ('win','loss') AND s.prob_raw IS NOT NULL
    AND s.settled_at >= now() - make_interval(days => p_lookback_days);

  INSERT INTO public.prediction_calibration_runs
    (raw_model_version, created_at, activated_at, source_rows, min_bucket_sample, bucket_width, lookback_days, status, notes)
  VALUES
    (p_model, now(), NULL, v_src, p_min_sample, p_bucket_width, p_lookback_days, 'staged',
     'auto-rebuild via fn_rebuild_calibration_run')
  RETURNING id INTO v_run_id;

  CREATE TEMP TABLE tmp_s ON COMMIT DROP AS
  SELECT market_key, selection_key, prob_raw,
         (outcome='win')::int AS win,
         least(floor(prob_raw / p_bucket_width)::int, (1.0/p_bucket_width)::int - 1) AS b
  FROM public.prediction_settlements
  WHERE outcome IN ('win','loss') AND prob_raw IS NOT NULL
    AND settled_at >= now() - make_interval(days => p_lookback_days);

  -- SPECIFIC: richiede selection_key NON nullo (altrimenti collide col fallback)
  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, selection_key,
         b*p_bucket_width, least(b*p_bucket_width+p_bucket_width,1),
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         false, v_run_id, 'specific', now()
  FROM tmp_s WHERE selection_key IS NOT NULL
  GROUP BY market_key, selection_key, b
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_specific = ROW_COUNT;

  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, NULL,
         b*p_bucket_width, least(b*p_bucket_width+p_bucket_width,1),
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         false, v_run_id, 'market_fallback', now()
  FROM tmp_s GROUP BY market_key, b
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_fallback = ROW_COUNT;

  INSERT INTO public.prediction_calibration_buckets
    (market_key, selection_key, prob_bucket_low, prob_bucket_high, sample_size, wins, losses,
     balance_ratio, avg_predicted_prob, actual_win_rate, calibration_factor, is_default,
     calibration_run_id, bucket_scope, updated_at)
  SELECT market_key, NULL, 0, 1,
         count(*), sum(win), sum(1-win),
         CASE WHEN greatest(sum(win),sum(1-win))>0 THEN least(sum(win),sum(1-win))::numeric/greatest(sum(win),sum(1-win)) ELSE 0 END,
         avg(prob_raw), avg(win::numeric),
         CASE WHEN avg(prob_raw)>0 THEN avg(win::numeric)/avg(prob_raw) ELSE NULL END,
         true, v_run_id, 'market_default', now()
  FROM tmp_s GROUP BY market_key
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_default = ROW_COUNT;

  RETURN jsonb_build_object(
    'run_id', v_run_id, 'status','staged', 'source_rows', v_src,
    'specific', v_specific, 'market_fallback', v_fallback, 'market_default', v_default);
END; $$;;
