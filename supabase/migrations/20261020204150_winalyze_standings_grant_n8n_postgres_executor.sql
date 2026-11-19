BEGIN; SET LOCAL ROLE winai_function_owner; GRANT EXECUTE ON FUNCTION public.winalyze_sync_standings_v1(jsonb) TO postgres; COMMIT;
