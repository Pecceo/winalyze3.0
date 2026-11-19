SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
DO $audit_guard$
DECLARE actual_count integer;
BEGIN
  WITH expected(name,kind) AS (VALUES ('model_params','r'),
('odds_snapshots','r'),
('dispersion_factors','r'),
('prediction_calibration_buckets_backup_20260326','r'),
('prediction_calibration_buckets_backup_20260411','r'),
('vw_value_bets_playable','v'),
('vw_value_bets_staked','v'),
('vw_value_bets_vs_consensus','v'),
('vw_market_consensus_novig','v'),
('vw_model_performance','v'),
('vw_playable_performance','v'),
('v_prediction_performance_base','v'))
  SELECT count(*) INTO actual_count
  FROM expected x JOIN pg_class c ON c.relname=x.name AND c.relnamespace='public'::regnamespace AND c.relkind::text=x.kind;
  IF actual_count <> 12 THEN RAISE EXCEPTION 'Scope guard failed: expected exactly 12 objects, found %', actual_count; END IF;
END $audit_guard$;
DROP VIEW public.vw_value_bets_vs_consensus RESTRICT;
DROP VIEW public.vw_value_bets_staked RESTRICT;
DROP VIEW public.vw_value_bets_playable RESTRICT;
DROP VIEW public.vw_market_consensus_novig RESTRICT;
DROP VIEW public.vw_model_performance RESTRICT;
DROP VIEW public.vw_playable_performance RESTRICT;
DROP VIEW public.v_prediction_performance_base RESTRICT;
DROP TABLE public.model_params, public.odds_snapshots, public.dispersion_factors, public.prediction_calibration_buckets_backup_20260326, public.prediction_calibration_buckets_backup_20260411 RESTRICT;
