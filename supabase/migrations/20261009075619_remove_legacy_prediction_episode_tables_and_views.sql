
SET LOCAL lock_timeout = '7s';
SET LOCAL statement_timeout = '60000ms';
DROP VIEW IF EXISTS public.v_episode_cohorts RESTRICT;
DROP VIEW IF EXISTS public.v_prediction_episode_outcomes RESTRICT;
DROP TABLE IF EXISTS public.prediction_episode_events RESTRICT;
DROP TABLE IF EXISTS public.prediction_episode_model_snapshots RESTRICT;
DROP TABLE IF EXISTS public.prediction_episode_capture_health RESTRICT;
DROP TABLE IF EXISTS public.prediction_episodes RESTRICT;
