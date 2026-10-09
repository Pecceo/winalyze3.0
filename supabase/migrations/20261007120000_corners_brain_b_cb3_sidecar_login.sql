-- C-B3.5 dedicated runtime principal for the Corners Brain B Python SIDECAR.
-- Separate from the n8n quote-capture login: the sidecar MUST NOT reuse winai_shadow_capture_login.
--
-- CONTAINS NO SECRET: no password, no DSN, no token. The role is created WITHOUT a password and
-- therefore CANNOT log in until the operator sets one OUT-OF-BAND (see PROVISIONING_RUNBOOK.md).
--
-- Privilege model (least privilege; verified via read-only audit 2026-10-07):
--   * membership in winai_shadow_writer  -> INSERT + SELECT on research_corners.cb3_shadow_episode
--     (RLS insert policy cb3_p_writer_insert targets winai_shadow_writer; members inherit it),
--     SELECT on shadow.shadow_price_quotes_raw and public.fixtures. UPDATE/DELETE on the episode
--     table remain FALSE (write-once + delete-block preserved).
--   * two EXTRA read grants the _v3 runtime needs and that winai_shadow_writer does NOT already carry:
--       - public.match_statistics : SQL_SETTLED joins it to build frozen corner/shots state labels.
--       - public.seasons          : SQL_SETTLED / SQL_UPCOMING join it for the season name.
--     Granted directly to the sidecar login (NOT widened on winai_shadow_writer) to keep blast radius
--     minimal. These are READ-only; no write privilege beyond episode INSERT is conferred.
--
-- Requires a role with CREATEROLE/superuser to apply (unlike the owner-scoped table migrations).
-- Apply via the official migration path and record it in the ledger (do NOT hand-insert).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_cb3_sidecar_login') THEN
    CREATE ROLE winai_cb3_sidecar_login
      LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS INHERIT;
  END IF;
END
$$;

GRANT winai_shadow_writer TO winai_cb3_sidecar_login;

GRANT SELECT ON public.match_statistics TO winai_cb3_sidecar_login;

GRANT SELECT ON public.seasons          TO winai_cb3_sidecar_login;

-- Defense-in-depth: ensure the dedicated login never bypasses RLS even if a future default changes.
ALTER ROLE winai_cb3_sidecar_login NOBYPASSRLS;
