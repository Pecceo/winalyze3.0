SET LOCAL ROLE winai_function_owner;
CREATE OR REPLACE FUNCTION public.capture_prediction_episode_event()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog', 'public'
AS $retired$
BEGIN
  RETURN NULL;
END;
$retired$;
RESET ROLE;
