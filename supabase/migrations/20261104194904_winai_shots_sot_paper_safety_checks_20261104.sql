
ALTER TABLE public.prediction_ai
  ADD CONSTRAINT winai_paper_is_not_playable
  CHECK (winai_stage IS DISTINCT FROM 'PAPER' OR
         (is_playable IS FALSE AND suggested_stake IS NULL));
ALTER TABLE public.prediction_ai_sniper
  ADD CONSTRAINT winai_shots_sot_sniper_publish_only
  CHECK (winai_origin IS DISTINCT FROM 'WINAI_SHOTS_SOT'
         OR winai_publish_state = 'PUBLISHED');
ALTER TABLE public.prediction_ai_paper_events
  ADD CONSTRAINT fk_winai_paper_event_run_key
  FOREIGN KEY (run_key)
  REFERENCES public.prediction_ai_paper_runs(run_key);

