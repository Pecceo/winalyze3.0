SET LOCAL ROLE winai_function_owner;
CREATE FUNCTION public.winai_prediction_ai_sniper_notify_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO pg_catalog, pg_temp
AS $function$
BEGIN
  PERFORM pg_catalog.pg_notify(
    'winai_sniper_insert',
    pg_catalog.json_build_object('sniper_id', NEW.id)::text
  );
  RETURN NEW;
END;
$function$;
GRANT EXECUTE ON FUNCTION public.winai_prediction_ai_sniper_notify_insert() TO postgres;
RESET ROLE;
CREATE TRIGGER trg_prediction_ai_sniper_notify_insert
AFTER INSERT ON public.prediction_ai_sniper
FOR EACH ROW
EXECUTE FUNCTION public.winai_prediction_ai_sniper_notify_insert();
