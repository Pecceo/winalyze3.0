
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='10s';
DO $verify$
BEGIN
 IF md5(replace(pg_get_functiondef('public.ingest_premium_odds_payload(jsonb)'::regprocedure), E'\r', ''))
  <> 'a42b80813542204157ce98392f53544c'
 OR position('ingest_premium_odds_logged_candidate' IN pg_get_functiondef('public.ingest_premium_odds_payload(jsonb)'::regprocedure)) <> 0
 THEN RAISE EXCEPTION 'B7D6_NO_CLEANUP: deployment changed'; END IF;
END $verify$;
SET LOCAL ROLE winai_function_owner;
DROP FUNCTION public.ingest_premium_odds_logged_candidate(jsonb) RESTRICT;
RESET ROLE;
