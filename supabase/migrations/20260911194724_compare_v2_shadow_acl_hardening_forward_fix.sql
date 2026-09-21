begin;

-- Phase 7.7B1.3 forward-only security repair.
-- The prior foundation created its control tables as postgres, whose scoped
-- default table ACL grants service_role broad access.  Ownership was then
-- transferred to winai_function_owner, so a later REVOKE as postgres was not
-- an effective owner-grantor revocation.  Remove the existing ACLs while
-- acting as the actual table owner, then remove only that scoped root default.
set local lock_timeout = '5s';

set local role winai_function_owner;
revoke all privileges on table
  compare_v2.shadow_control_events,
  compare_v2.shadow_readiness_governance_events,
  compare_v2.shadow_attempt_outcomes
  from service_role;
reset role;

-- Do not alter sequence or function defaults here.  Their purpose and
-- compatibility are audited separately; this narrowly prevents only future
-- postgres-owned compare_v2 tables from inheriting service_role table rights.
alter default privileges for role postgres in schema compare_v2
  revoke all privileges on tables from service_role;

commit;
