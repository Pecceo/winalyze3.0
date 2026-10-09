-- Ricalibrazione automatica: ricostruisce i bucket da prediction_settlements in una NUOVA run.
-- status='staged' => NON usata in produzione finche' non attivata manualmente (switch atomico).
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

  LOCK TABLE public.prediction_calibration_runs IN SHARE ROW EXCLUSIVE MODE;
  SELECT coalesce(max(id),0)+1 INTO v_run_id FROM public.prediction_calibration_runs;

  INSERT INTO public.prediction_calibration_runs
    (id, raw_model_version, created_at, activated_at, source_rows, min_bucket_sample, bucket_width, lookback_days, status, notes)
  VALUES
    (v_run_id, p_model, now(), NULL, v_src, p_min_sample, p_bucket_width, p_lookback_days, 'staged',
     'auto-rebuild via fn_rebuild_calibration_run');

  CREATE TEMP TABLE tmp_s ON COMMIT DROP AS
  SELECT market_key, selection_key, prob_raw,
         (outcome='win')::int AS win,
         least(floor(prob_raw / p_bucket_width)::int, (1.0/p_bucket_width)::int - 1) AS b
  FROM public.prediction_settlements
  WHERE outcome IN ('win','loss') AND prob_raw IS NOT NULL
    AND settled_at >= now() - make_interval(days => p_lookback_days);

  -- SPECIFIC: market_key + selection_key + decile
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
  FROM tmp_s GROUP BY market_key, selection_key, b
  HAVING count(*) >= p_min_sample;
  GET DIAGNOSTICS v_specific = ROW_COUNT;

  -- MARKET_FALLBACK: market_key + decile (selection_key null)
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

  -- MARKET_DEFAULT: market_key intero range [0,1], is_default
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
END; $$;

-- Switch atomico: attiva una run staged e archivia le altre dello stesso modello.
CREATE OR REPLACE FUNCTION public.fn_activate_calibration_run(p_run_id bigint)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE v_model text;
BEGIN
  SELECT raw_model_version INTO v_model FROM public.prediction_calibration_runs WHERE id=p_run_id;
  IF v_model IS NULL THEN RAISE EXCEPTION 'run % non trovata', p_run_id; END IF;

  UPDATE public.prediction_calibration_runs
     SET status='archived'
   WHERE raw_model_version=v_model AND status='active' AND id<>p_run_id;

  UPDATE public.prediction_calibration_runs
     SET status='active', activated_at=now()
   WHERE id=p_run_id;

  RETURN jsonb_build_object('activated', p_run_id, 'model', v_model);
END; $$;

COMMENT ON FUNCTION public.fn_rebuild_calibration_run(text,int,int,numeric) IS
  'Ricostruisce i bucket di calibrazione in una run staged (non attiva). Schedulare settimanale; attivare con fn_activate_calibration_run dopo confronto.';;
