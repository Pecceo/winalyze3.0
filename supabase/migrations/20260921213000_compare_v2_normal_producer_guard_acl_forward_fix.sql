begin;

-- The original migration attempted these revocations while the current role
-- was not the owner of the trigger helpers. Revoke the default PUBLIC execute
-- grant as postgres without changing any producer data or runtime API grant.
revoke all on function compare_v2.producer_release_immutable_guard(),
  compare_v2.producer_batch_update_guard(),compare_v2.producer_claim_update_guard(),
  compare_v2.producer_claim_attempt_update_guard()
from public,anon,authenticated,service_role,compare_v2_producer_runtime,
  compare_v2_producer_runner_login;

commit;
