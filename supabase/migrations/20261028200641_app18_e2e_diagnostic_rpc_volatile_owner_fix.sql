BEGIN;
SET LOCAL ROLE winai_function_owner;
ALTER FUNCTION public.app18_realtime_e2e_probe_v1(uuid) VOLATILE;
COMMIT;
