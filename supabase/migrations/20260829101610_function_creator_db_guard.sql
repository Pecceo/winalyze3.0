-- WINAI FASE 2C.26E — DB-NATIVE FUNCTION CREATOR GUARD — UP
-- STAGING-VALIDATED. NOT APPLIED TO PRODUCTION IN THIS PHASE.
--
-- PURPOSE
--   Level-3 control. The 2C.26D repo linter cannot see DDL that never passes through the
--   repository: a direct MCP apply_migration, a psql / SQL-editor session, or an n8n
--   Postgres node. This event trigger runs INSIDE the database, so it fires for every
--   client, and it inspects the RESULTING catalog object rather than the SQL text —
--   which is why it also catches dynamic SQL that defeats static analysis.
--
-- DECISION RULE (public schema, FUNCTION/PROCEDURE DDL only)
--   owner = winai_function_owner                      -> ALLOW
--   owner = postgres AND signature in frozen baseline -> ALLOW (190 legacy signatures)
--   owner = postgres AND signature NOT in baseline    -> BLOCK
--   any other owner                                   -> BLOCK (no silent allow)
--   extension-member object (pg_depend deptype='e')   -> EXEMPT (platform lifecycle)
--
-- SCOPE / NON-SCOPE
--   Only schema public. Never fires policy on extensions/pgmq/private/storage/auth/
--   graphql/cron/realtime/vault or any other schema.
--   Only CREATE/ALTER FUNCTION and CREATE/ALTER PROCEDURE. DROP is deliberately NOT
--   governed here (see report 62, "DROP policy" and "DROP+CREATE limitation").
--
-- THREAT MODEL CEILING (measured, not assumed — see report 62)
--   PostgreSQL refuses ALTER EVENT TRIGGER ... OWNER TO a non-superuser, so this trigger
--   is necessarily owned by postgres, and postgres can DROP it in one statement. This
--   guard stops ACCIDENTAL and UNGUARDED DDL. It is not a boundary against a determined
--   privileged operator. Removal is loud (catalog-visible) and asserted by the gate.
--
-- Idempotency contract: PRE requires the guard ABSENT; this migration applies exactly once.
BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Baseline table (storage option A — protected table, see report 62)
-- ---------------------------------------------------------------------------
-- Lives in private (postgres-owned, never exposed through PostgREST).
-- Contains ONLY: schema, full identity signature, expected owner. No application data.
CREATE TABLE private.winai_legacy_function_baseline (
  schema_name    text    NOT NULL,
  signature      text    NOT NULL,
  expected_owner text    NOT NULL,
  CONSTRAINT winai_legacy_function_baseline_pk PRIMARY KEY (schema_name, signature),
  CONSTRAINT winai_legacy_function_baseline_owner_ck CHECK (expected_owner = 'postgres'),
  CONSTRAINT winai_legacy_function_baseline_schema_ck CHECK (schema_name = 'public')
);

COMMENT ON TABLE private.winai_legacy_function_baseline IS
  'FASE 2C.26E frozen legacy baseline: the 190 postgres-owned public functions that predate '
  'the dedicated creator role. Read by private.winai_function_creator_guard(). NEVER '
  'auto-synced from the live catalog — changes require a reviewed migration (see report 62).';

-- Privilege model: no client role may read or write the policy baseline.
REVOKE ALL ON TABLE private.winai_legacy_function_baseline FROM PUBLIC;
REVOKE ALL ON TABLE private.winai_legacy_function_baseline FROM anon, authenticated, service_role;
-- winai_function_owner is deliberately NOT granted anything: the guard short-circuits to
-- ALLOW on wfo-owned results before it ever reads the baseline.

-- ---------------------------------------------------------------------------
-- 2. Guard function
-- ---------------------------------------------------------------------------
-- Owner: postgres. A dedicated guard-owner role was evaluated and rejected — it would
-- require granting that role CREATE on private, and it buys no boundary, because the
-- event trigger itself is forced to be postgres-owned (measured: ALTER EVENT TRIGGER
-- OWNER TO non-superuser is refused). See report 62, "trigger function owner/security".
--
-- SECURITY DEFINER: makes the baseline read deterministic regardless of which role issued
-- the DDL (winai_function_owner has no privileges on private). The DEFINER risk is minimal
-- because a RETURNS event_trigger function cannot be invoked directly by any client — only
-- the event trigger machinery can call it. It reads catalogs and the baseline only, uses no
-- dynamic SQL, touches no application data, and pins search_path.
CREATE FUNCTION private.winai_function_creator_guard()
RETURNS event_trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $guard$
DECLARE
  r          record;
  v_owner    text;
  v_sig      text;
  v_inbase   boolean;
BEGIN
  -- Fast path: leave every irrelevant command tag immediately, before any catalog or
  -- baseline work. CREATE TABLE / ALTER TABLE / CREATE INDEX pay only this comparison.
  IF TG_TAG NOT IN ('CREATE FUNCTION', 'ALTER FUNCTION', 'CREATE PROCEDURE', 'ALTER PROCEDURE') THEN
    RETURN;
  END IF;

  FOR r IN
    SELECT c.objid, c.schema_name
    FROM pg_catalog.pg_event_trigger_ddl_commands() c
    WHERE c.classid = 'pg_catalog.pg_proc'::pg_catalog.regclass
  LOOP
    -- Schema scope: public only. Platform schemas are never policed.
    IF r.schema_name IS DISTINCT FROM 'public' THEN
      CONTINUE;
    END IF;

    -- Extension members are platform lifecycle (CREATE/ALTER EXTENSION). In production all
    -- 35 non-postgres public functions are exactly these (pg_trgm 31, unaccent 4).
    IF EXISTS (
      SELECT 1 FROM pg_catalog.pg_depend d
      WHERE d.classid = 'pg_catalog.pg_proc'::pg_catalog.regclass
        AND d.objid = r.objid
        AND d.deptype = 'e'
    ) THEN
      CONTINUE;
    END IF;

    SELECT pg_catalog.pg_get_userbyid(p.proowner),
           p.proname || '(' || pg_catalog.pg_get_function_identity_arguments(p.oid) || ')'
      INTO v_owner, v_sig
      FROM pg_catalog.pg_proc p
     WHERE p.oid = r.objid;

    -- Fail-closed: identity must be resolvable and unambiguous.
    IF v_owner IS NULL OR v_sig IS NULL THEN
      RAISE EXCEPTION
        'WINAI_FN_GUARD: cannot resolve function identity for oid % — blocking (fail-closed)', r.objid
        USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- ALLOW: the dedicated application function creator.
    IF v_owner = 'winai_function_owner' THEN
      CONTINUE;
    END IF;

    IF v_owner = 'postgres' THEN
      -- Fail-closed: a missing, unreadable or malformed baseline blocks.
      BEGIN
        SELECT EXISTS (
          SELECT 1 FROM private.winai_legacy_function_baseline b
          WHERE b.schema_name = 'public'
            AND b.signature = v_sig
            AND b.expected_owner = 'postgres'
        ) INTO v_inbase;
      EXCEPTION WHEN OTHERS THEN
        RAISE EXCEPTION
          'WINAI_FN_GUARD: legacy baseline unavailable (%) — blocking public function "%" (fail-closed)',
          SQLERRM, v_sig
          USING ERRCODE = 'insufficient_privilege';
      END;

      IF v_inbase THEN
        CONTINUE;  -- ALLOW: frozen legacy signature, maintained in place.
      END IF;

      RAISE EXCEPTION
        'WINAI_FN_GUARD: public function "%" would be owned by postgres but is not in the frozen legacy baseline', v_sig
        USING ERRCODE = 'insufficient_privilege',
              HINT = 'Create application functions under the dedicated creator: SET LOCAL ROLE winai_function_owner;';
    END IF;

    -- Any other owner (service_role, anon, authenticated, arbitrary): never silently allowed.
    RAISE EXCEPTION
      'WINAI_FN_GUARD: public function "%" has unrecognized owner "%" — blocking (fail-closed)', v_sig, v_owner
      USING ERRCODE = 'insufficient_privilege',
            HINT = 'Allowed owners: winai_function_owner, or postgres for frozen legacy signatures.';
  END LOOP;
END
$guard$;

COMMENT ON FUNCTION private.winai_function_creator_guard() IS
  'FASE 2C.26E DB-native function creator guard. Fires on ddl_command_end for public '
  'FUNCTION/PROCEDURE DDL and blocks any result not owned by winai_function_owner or by '
  'postgres for a frozen baseline signature. Fail-closed.';

REVOKE ALL ON FUNCTION private.winai_function_creator_guard() FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 3. Event trigger
-- ---------------------------------------------------------------------------
-- Name chosen so it sorts AFTER every Supabase-managed ddl_command_end trigger
-- (issue_pg_cron_access, issue_pg_graphql_access, issue_pg_net_access, pgrst_ddl_watch).
-- Ordering is irrelevant to correctness — DDL is transactional, so a block rolls back the
-- side effects of triggers that already ran — but firing last keeps platform behaviour
-- unchanged on the allow path. Proven in staging, see report 62.
CREATE EVENT TRIGGER winai_function_creator_guard
  ON ddl_command_end
  EXECUTE FUNCTION private.winai_function_creator_guard();

COMMIT;;
