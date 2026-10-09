-- WINAI FASE 2C.26B — DEDICATED APPLICATION FUNCTION CREATOR — BOOTSTRAP UP
-- Architecture B (2C.26A, commit e990ad7). STAGING-VALIDATED. NOT for production in this phase.
--
-- Introduces ONLY the role + its membership + minimal schema privileges + its two
-- secure default-ACL scopes. Creates NO application function. Touches NO postgres/
-- platform default. Idempotency contract: PRE requires the role ABSENT (release gate
-- enforces --prod-pre role-absence); this migration applies exactly once.
--
-- Membership contract: postgres is the SOLE member, via the CREATEROLE self-grant with
-- SET TRUE, INHERIT FALSE (least surprise: postgres may SET ROLE but does NOT inherit
-- winai_function_owner as a broad identity). Under INHERIT FALSE the role's default
-- privileges can only be altered AS the role (SET ROLE), which this script does.
--
-- Run inside a single transaction (SET LOCAL is transaction-scoped).
BEGIN;

-- single clean membership row: self-grant includes SET (not INHERIT)
SET LOCAL createrole_self_grant = 'set';

CREATE ROLE winai_function_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;

-- minimal creator privileges (no table/sequence/other-schema grants)
GRANT USAGE, CREATE ON SCHEMA public TO winai_function_owner;

-- secure defaults, set AS the role (required under INHERIT FALSE membership)
SET LOCAL ROLE winai_function_owner;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;                       -- global: suppress built-in PUBLIC
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;   -- public: backend/RPC
RESET ROLE;

COMMIT;;
