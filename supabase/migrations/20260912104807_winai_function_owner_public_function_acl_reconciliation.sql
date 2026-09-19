begin;

-- Phase 7.7B1.4C: winai_function_owner remains allowed to create its
-- legitimate public-schema objects, but no longer gives service_role an
-- automatic EXECUTE grant. Future public RPCs require an exact grant in their
-- own governed migration.
set local lock_timeout = '5s';

set local role winai_function_owner;
alter default privileges for role winai_function_owner in schema public
  revoke execute on functions from service_role;

-- The complete current owner inventory is intentionally signature-specific.
-- Trigger functions do not require direct caller EXECUTE; trigger invocation
-- is governed by their trigger bindings, not this ACL.
revoke execute on function
  public.capture_prediction_episode_event(),
  public.emit_fixture_goal_model_emission(integer,text,text,text,text,numeric,numeric,timestamptz,timestamptz),
  public.fixture_goal_model_emissions_assert_lifecycle_integrity(),
  public.fixture_goal_model_emissions_enforce_payload_immutability(),
  public.fixture_goal_model_emissions_validate_canonical_pre_match(),
  public.get_fixture_goal_model_canonical_emission(integer,text),
  public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text,jsonb),
  public.winai_prediction_ai_valuebet_notify()
from public, anon, authenticated, service_role;

-- Exact direct service-role RPC allowlist. Each remains SECURITY INVOKER;
-- this migration changes only EXECUTE ACLs, not business or RLS semantics.
grant execute on function
  public.emit_fixture_goal_model_emission(integer,text,text,text,text,numeric,numeric,timestamptz,timestamptz),
  public.get_fixture_goal_model_canonical_emission(integer,text),
  public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text,jsonb)
to service_role;
reset role;

commit;
