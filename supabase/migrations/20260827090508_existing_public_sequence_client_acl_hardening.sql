-- WINAI FASE 2C.22B — EXISTING PUBLIC SEQUENCE CLIENT ACL CLEANUP (UP)
-- Applied to the hosted production migration history on 2026-08-27.
-- Recovered into source control on 2026-08-27 after detecting history drift.
-- The exact hosted payload is archived under migrations_legacy/remote-production-history/.
--
-- Revokes client (anon, authenticated) SELECT / USAGE / UPDATE on exactly the 21
-- existing public sequences that are currently fully client-open. STATIC allowlist:
--   * object-specific ON SEQUENCE with 21 fully-qualified names
--   * NO ON ALL SEQUENCES, NO dynamic SQL, NO catalog-driven target discovery
--   * NO ALTER DEFAULT PRIVILEGES, NO table/function ACL, NO RLS/policy change
--   * NO service_role / postgres revoke
--
-- Preserves: postgres (owner), service_role (rwU). Does NOT mention the 3
-- already-closed sequences (prediction_calibrators/emissions/settlements_id_seq).
--
-- Effect: 21 sequences x 2 roles x 3 privileges = 126 client capabilities -> closed.

REVOKE SELECT, USAGE, UPDATE ON SEQUENCE
  public.ai_shadow_emissions_id_seq,
  public.ai_shadow_runs_id_seq,
  public.ballcoordinates_id_seq,
  public.dispersion_factors_id_seq,
  public.league_colors_id_seq,
  public.league_teams_id_seq,
  public.match_overview_generations_id_seq,
  public.model_params_id_seq,
  public.observability_alerts_id_seq,
  public.observability_daily_reports_id_seq,
  public.observability_health_snapshots_id_seq,
  public.odds_snapshots_id_seq,
  public.prediction_ai_id_seq,
  public.prediction_ai_sniper_id_seq,
  public.prediction_ai_sync_log_id_seq,
  public.prediction_calibration_buckets_id_seq,
  public.prediction_calibration_runs_id_seq,
  public.shotmap_import_runs_id_seq,
  public.standings_id_seq,
  public.team_colors_id_seq,
  public.team_memberships_id_seq
FROM anon, authenticated;;
