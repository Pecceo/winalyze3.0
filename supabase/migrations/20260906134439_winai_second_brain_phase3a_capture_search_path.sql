-- Phase 3A introduced exactly one new security advisor WARN:
--   function_search_path_mutable on public.capture_prediction_episode_event
-- Phase 1 held the standard of "zero new WARN", so it is closed here rather
-- than carried. Every object the function touches is already schema-qualified
-- (public.prediction_episode_*, public.fixtures) and every builtin it calls is
-- pg_catalog, so pinning the path changes no behaviour -- verified in staging
-- before applying: insert + decision_changed both captured, decision_class
-- correct, model context attached, zero capture failures.
--
-- SET LOCAL ROLE is required, not optional: winai_function_owner is INHERIT
-- FALSE (2C.26B), so postgres being a member of it does NOT confer ownership
-- rights implicitly. Plain ALTER FUNCTION as postgres fails with
-- "42501 must be owner of function". RESET ROLE must close the transaction so
-- apply_migration's own bookkeeping insert can still run as postgres.
set local role winai_function_owner;

alter function public.capture_prediction_episode_event()
  set search_path = pg_catalog, public;

reset role;;
