-- C-B3.5 sidecar RLS read-visibility fix for public.match_statistics.
--
-- ROOT CAUSE (verified read-only as admin/BYPASSRLS on project qxzlnjjzvljtdyewyjhb, 2026-10-07):
--   public.match_statistics has RLS ENABLED (relrowsecurity=t, relforcerowsecurity=f) with a single
--   permissive SELECT policy `match_statistics_public_read` TO {anon, authenticated} USING (true).
--   winai_cb3_sidecar_login HOLDS the table GRANT SELECT (migration 20261007120000) but is NOT a
--   target of ANY RLS SELECT policy and is NOBYPASSRLS. Under RLS, GRANT SELECT without a matching
--   policy yields 0 rows. Consequence: the transfer runtime SQL_SETTLED(_LEAGUE) JOIN on
--   match_statistics returns 0 settled rows -> home_prior_matches=0 / away_prior_matches=0 ->
--   degenerate (identical) Brain A predictions for league 567. The table is NOT empty
--   (28,589 rows total; 1,484 for league 567). This is a visibility gap, not data loss.
--
-- FIX (minimal, additive, reversible): add ONE permissive SELECT-only policy that targets ONLY the
--   dedicated sidecar login. Permissive policies are OR-combined, so this strictly ADDS the sidecar's
--   read visibility and changes nothing else.
--     * SELECT only. No INSERT/UPDATE/DELETE policy is created (reads only; the sidecar's table ACL
--       already excludes writes on match_statistics).
--     * winai_cb3_sidecar_login ONLY. anon/authenticated/service_role are NOT touched or widened.
--     * No BYPASSRLS granted. No row data modified. No other table changed.
--     * `match_statistics_public_read` is left exactly as-is.
--
-- Ownership / apply: public.match_statistics is owned by the project superuser role (postgres);
--   CREATE POLICY requires table ownership, so apply via the official migration path as the same
--   owner/superuser role that created match_statistics_public_read (no SET ROLE needed; unlike the
--   winai_shadow_owner-scoped research_corners migrations). Idempotent / re-runnable.
--
-- Dependency: role winai_cb3_sidecar_login is created in migration 20261007120000 (earlier
--   timestamp), so it exists when this migration runs under ordered apply.
--
-- RLS posture: ENABLE/FORCE row-level security on match_statistics is intentionally NOT changed.

DROP POLICY IF EXISTS match_statistics_cb3_sidecar_read ON public.match_statistics;

CREATE POLICY match_statistics_cb3_sidecar_read
  ON public.match_statistics
  AS PERMISSIVE
  FOR SELECT
  TO winai_cb3_sidecar_login
  USING (true);
