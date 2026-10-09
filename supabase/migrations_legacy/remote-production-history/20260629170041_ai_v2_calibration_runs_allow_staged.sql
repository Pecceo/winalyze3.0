ALTER TABLE public.prediction_calibration_runs
  DROP CONSTRAINT prediction_calibration_runs_status_check;
ALTER TABLE public.prediction_calibration_runs
  ADD CONSTRAINT prediction_calibration_runs_status_check
  CHECK (status = ANY (ARRAY['building','staged','active','archived','failed']));;
