BEGIN;
SET LOCAL ROLE winai_function_owner;
DROP FUNCTION IF EXISTS public.app18_realtime_e2e_probe_v1(uuid);
RESET ROLE;
DROP FUNCTION IF EXISTS app18.emit_e2e_probe_v1(uuid);
DROP TABLE IF EXISTS app18.e2e_test_rate;
COMMIT;
