-- POSTGRES/PUBLIC FUTURE TABLE + SEQUENCE DEFAULT HARDENING
-- STAGING VALIDATED ONLY
-- EXISTING OBJECTS NOT MODIFIED
--
-- FASE 2C.23 — reproducible migration payload (validated in local staging only;
-- NOT applied to production by 2C.23).
--
-- Scope (exact, do not widen):
--   creator role : postgres
--   schema       : public                (IN SCHEMA public — never global)
--   object types : TABLE, SEQUENCE
--
-- Effect: removes anon/authenticated from the FUTURE-object default privileges.
--   TABLE    future default: anon/authenticated -> NONE ; service_role/postgres preserved.
--   SEQUENCE future default: anon/authenticated -> NONE ; service_role/postgres preserved.
--
-- Not touched: existing object ACL, supabase_admin defaults, FUNCTION defaults,
-- global (defaclnamespace=0) defaults, any other schema. No DML, no ALTER TABLE/
-- SEQUENCE, no RLS/policy, no CREATE/DROP.
--
-- The TABLE REVOKE names all eight table privileges for defensive clarity; the
-- current client default is only arwd, so TRUNCATE/REFERENCES/TRIGGER/MAINTAIN are
-- already absent and their inclusion is a no-op (proven in staging on PG17).

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE SELECT, USAGE, UPDATE
  ON SEQUENCES FROM anon, authenticated;;
