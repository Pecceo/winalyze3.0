-- WAVE 1.5 — STAGING VALIDATED SECURITY REMEDIATION
-- DO NOT RUN ON PRODUCTION UNTIL EXPLICITLY AUTHORIZED
-- Validato in staging locale in FASE 2C.4.2:
--   RED -> EXPLOIT CONFERMATO -> UP -> GREEN -> DOWN -> RED -> REAPPLY -> GREEN
--
-- WAVE 1.5 — Chiusura del gap sui privilegi NON-CRUD e dei DEFAULT PRIVILEGES.
--
-- Chiude il gap rilevato dopo Wave 1: anon/authenticated possiedono privilegi che
-- PostgREST non usa e che nessun requisito applicativo giustifica.
--   MAINTAIN    119 tabelle   (PostgreSQL 17: VACUUM/ANALYZE/REINDEX/CLUSTER/
--                              REFRESH MATVIEW/LOCK TABLE)
--   TRUNCATE     76 tabelle   (NON coperto dalla RLS)
--   REFERENCES   77 tabelle   (DDL-time)
--   TRIGGER      77 tabelle   (DDL-time)
--   Totale: 698 revoche puntuali su 119 tabelle.
--
-- DUE STRATI, entrambi necessari:
--   1) REVOKE sugli oggetti ESISTENTI       <- pulisce lo stato attuale
--   2) ALTER DEFAULT PRIVILEGES             <- impedisce che la prossima CREATE TABLE
--                                              ricrei esattamente cio' che si e' revocato
-- Senza lo strato 2 questa migration e' una pulizia temporanea.
--
-- NON TOCCATI:
--   * SELECT/INSERT/UPDATE/DELETE — sono i verbi che PostgREST mappa su HTTP e sono
--     protetti dalla RLS. La loro minimizzazione e' materia di Wave 2/3.
--   * postgres — e' owner, non e' raggiunto da REVOKE. n8n resta operativo.
--   * service_role — invariato per progetto, minimizzazione rinviata a Wave 3.
--   * il default ACL di supabase_admin — il deploy role NON puo' modificarlo
--     (pg_has_role('postgres','supabase_admin','USAGE') = false). Residual path
--     documentato in 11_WAVE1_5_DEFAULT_PRIVILEGES.md §6. NESSUNA ESCALATION.
--   * il default ACL FUNCTION — stessa root cause ma appartiene a Wave 2.
--   * le 13 view con MAINTAIN inerte — igiene rinviata (MAINTAIN su una view non
--     abilita alcun comando di manutenzione: e' la matview il caso materiale).
--
-- MATERIALIZED VIEW INCLUSA (blocco 1.5-B, promosso a obbligatorio in 2C.4.2):
--   public.ai_stats_opponent_role_allowed_cache
--   In PostgreSQL 17 MAINTAIN e' il privilegio che autorizza REFRESH MATERIALIZED
--   VIEW. In staging e' stato DIMOSTRATO che anon, con la sola publishable key,
--   esegue il REFRESH via PostgREST attraverso la RPC SECURITY INVOKER
--   refresh_ai_stats_opponent_role_allowed_cache(): HTTP 204 e refreshed_at
--   modificato. Il REFRESH prende un AccessExclusiveLock (misurato) e blocca i
--   lettori. Revocare MAINTAIN chiude il path lasciando SELECT intatto.
--   L'EXECUTE della funzione NON viene toccato: e' materia di Wave 2. Difesa in
--   profondita': la RPC resta invocabile ma il suo corpo fallisce.
--
-- SCOPE: 119 tabelle, lista ESPLICITA da 11_WAVE1_5_TARGET_MATRIX.csv.
--        Nessun ON ALL TABLES, nessun LIKE, nessuna discovery dinamica.
--
-- RE-RUN SAFETY: SAFE TO RE-RUN. REVOKE di un privilegio gia' assente e' un no-op.
--        Per questo l'UP revoca tutti e 4 i privilegi su tutte e 119 le tabelle:
--        le classi B e C ne hanno gia' alcuni assenti e restano invariate.
--        Il DOWN invece e' per classe, perche' deve ripristinare lo stato ESATTO.


BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- ---------------------------------------------------------------------------
-- PRECONDIZIONI: le 119 tabelle in scope devono esistere TUTTE.
-- ---------------------------------------------------------------------------
DO $precheck$
DECLARE
  missing text := '';
  t       text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'ai_backtest_betting','ai_backtest_calibration','ai_backtest_decisions',
    'ai_backtest_features','ai_backtest_lambdas','ai_backtest_league_avg',
    'ai_backtest_predictions','ai_backtest_probs_1h','ai_backtest_probs_ft',
    'ai_backtest_report','ai_backtest_signals','ai_backtest_team_matches',
    'ai_bt2_bets','ai_bt2_core','ai_bt2_ctx',
    'ai_bt2_elo','ai_bt2_feat','ai_bt2_fixagg_brier',
    'ai_bt2_fixagg_roi','ai_bt2_lambdas','ai_bt2_lg',
    'ai_bt2_matches','ai_bt2_pform','ai_bt2_picks',
    'ai_bt2_pm_base','ai_bt2_pm_model','ai_bt2_pm_novig',
    'ai_bt2_pm_picks','ai_bt2_preds','ai_bt2_probs',
    'ai_bt2_rank','ai_bt2_ref','ai_bt2_report',
    'ai_bt2_rest','ai_bt2_stats_preds','ai_bt2_xg',
    'ai_shadow_emissions','ai_shadow_runs','ai_stats_analysis_queue',
    'ai_stats_league_averages','ai_stats_league_shot_zone_averages','ai_stats_market_registry',
    'ai_stats_player_shot_profile','ai_stats_team_shot_concession','ballcoordinates',
    'bookmakers','coaches','countries',
    'dispersion_factors','events','feature_snapshots',
    'fixture_mapping_sofascore','fixtures','league_colors',
    'league_market_profiles','league_teams','leagues',
    'lineups','market_whitelist','markets',
    'match_statistics','model_params','observability_alerts',
    'observability_daily_reports','observability_health_snapshots','odds_snapshots',
    'plans','player_away_stats','player_away_stats_per90',
    'player_general_stats','player_general_stats_per90','player_home_stats',
    'player_home_stats_per90','player_stats_match','player_transfers',
    'players','prediction_ai','prediction_ai_calibration_links',
    'prediction_ai_sniper','prediction_ai_sync_log','prediction_calibration_buckets',
    'prediction_calibration_buckets_backup_20260326','prediction_calibration_buckets_backup_20260411','prediction_calibration_runs',
    'prediction_calibrators','prediction_emissions','prediction_settlements',
    'premium_odds','processed_fixtures','profiles',
    'referee_statistics','referee_team_statistics','referees',
    'seasons','shotmap_import_runs','sidelined',
    'sofascore_matchup_mapping','sofascore_player_mapping','sofascore_shots_staging',
    'sofascore_team_mapping','standings','team_away_stats',
    'team_coaches','team_colors','team_elo',
    'team_general_stats','team_home_stats','team_last10_away_stats',
    'team_last10_general_stats','team_last10_home_stats','team_last5_away_stats',
    'team_last5_general_stats','team_last5_home_stats','team_memberships',
    'team_quality_stats','team_rivals','team_xg_stats',
    'teams','type'
  ] LOOP
    IF to_regclass('public.'||t) IS NULL THEN
      missing := missing || ' ' || t;
    END IF;
  END LOOP;

  IF missing <> '' THEN
    RAISE EXCEPTION 'WAVE1.5 PRECHECK FALLITO — tabelle in scope mancanti:%', missing;
  END IF;
END
$precheck$;

-- ---------------------------------------------------------------------------
-- STRATO 1 — Revoca dei 4 privilegi non-CRUD sugli oggetti ESISTENTI.
-- Privilegi nominati uno per uno: mai ALL, per simmetria del rollback.
-- ---------------------------------------------------------------------------
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE
    public.ai_backtest_betting,
    public.ai_backtest_calibration,
    public.ai_backtest_decisions,
    public.ai_backtest_features,
    public.ai_backtest_lambdas,
    public.ai_backtest_league_avg,
    public.ai_backtest_predictions,
    public.ai_backtest_probs_1h,
    public.ai_backtest_probs_ft,
    public.ai_backtest_report,
    public.ai_backtest_signals,
    public.ai_backtest_team_matches,
    public.ai_bt2_bets,
    public.ai_bt2_core,
    public.ai_bt2_ctx,
    public.ai_bt2_elo,
    public.ai_bt2_feat,
    public.ai_bt2_fixagg_brier,
    public.ai_bt2_fixagg_roi,
    public.ai_bt2_lambdas,
    public.ai_bt2_lg,
    public.ai_bt2_matches,
    public.ai_bt2_pform,
    public.ai_bt2_picks,
    public.ai_bt2_pm_base,
    public.ai_bt2_pm_model,
    public.ai_bt2_pm_novig,
    public.ai_bt2_pm_picks,
    public.ai_bt2_preds,
    public.ai_bt2_probs,
    public.ai_bt2_rank,
    public.ai_bt2_ref,
    public.ai_bt2_report,
    public.ai_bt2_rest,
    public.ai_bt2_stats_preds,
    public.ai_bt2_xg,
    public.ai_shadow_emissions,
    public.ai_shadow_runs,
    public.ai_stats_analysis_queue,
    public.ai_stats_league_averages,
    public.ai_stats_league_shot_zone_averages,
    public.ai_stats_market_registry,
    public.ai_stats_player_shot_profile,
    public.ai_stats_team_shot_concession,
    public.ballcoordinates,
    public.bookmakers,
    public.coaches,
    public.countries,
    public.dispersion_factors,
    public.events,
    public.feature_snapshots,
    public.fixture_mapping_sofascore,
    public.fixtures,
    public.league_colors,
    public.league_market_profiles,
    public.league_teams,
    public.leagues,
    public.lineups,
    public.market_whitelist,
    public.markets,
    public.match_statistics,
    public.model_params,
    public.observability_alerts,
    public.observability_daily_reports,
    public.observability_health_snapshots,
    public.odds_snapshots,
    public.plans,
    public.player_away_stats,
    public.player_away_stats_per90,
    public.player_general_stats,
    public.player_general_stats_per90,
    public.player_home_stats,
    public.player_home_stats_per90,
    public.player_stats_match,
    public.player_transfers,
    public.players,
    public.prediction_ai,
    public.prediction_ai_calibration_links,
    public.prediction_ai_sniper,
    public.prediction_ai_sync_log,
    public.prediction_calibration_buckets,
    public.prediction_calibration_buckets_backup_20260326,
    public.prediction_calibration_buckets_backup_20260411,
    public.prediction_calibration_runs,
    public.prediction_calibrators,
    public.prediction_emissions,
    public.prediction_settlements,
    public.premium_odds,
    public.processed_fixtures,
    public.profiles,
    public.referee_statistics,
    public.referee_team_statistics,
    public.referees,
    public.seasons,
    public.shotmap_import_runs,
    public.sidelined,
    public.sofascore_matchup_mapping,
    public.sofascore_player_mapping,
    public.sofascore_shots_staging,
    public.sofascore_team_mapping,
    public.standings,
    public.team_away_stats,
    public.team_coaches,
    public.team_colors,
    public.team_elo,
    public.team_general_stats,
    public.team_home_stats,
    public.team_last10_away_stats,
    public.team_last10_general_stats,
    public.team_last10_home_stats,
    public.team_last5_away_stats,
    public.team_last5_general_stats,
    public.team_last5_home_stats,
    public.team_memberships,
    public.team_quality_stats,
    public.team_rivals,
    public.team_xg_stats,
    public.teams,
    public.type
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- STRATO 1-bis — MATERIALIZED VIEW: revoca del solo MAINTAIN.
-- SELECT NON viene toccato (la lettura resta quella di oggi, C-002 e' Wave 2).
-- ---------------------------------------------------------------------------
REVOKE MAINTAIN ON TABLE public.ai_stats_opponent_role_allowed_cache FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- STRATO 2 — Default privileges per gli oggetti FUTURI creati da postgres.
-- Allinea il default ESATTAMENTE al target degli oggetti esistenti: si tolgono
-- D (TRUNCATE), x (REFERENCES), t (TRIGGER), m (MAINTAIN); resta arwd (CRUD).
-- postgres e service_role non vengono toccati.
-- ---------------------------------------------------------------------------
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- POSTCONDIZIONI IN-TRANSACTION: sollevano eccezione, non stampano soltanto.
-- ---------------------------------------------------------------------------
DO $postcheck$
DECLARE
  scope   text[] := ARRAY[
    'ai_backtest_betting','ai_backtest_calibration','ai_backtest_decisions',
    'ai_backtest_features','ai_backtest_lambdas','ai_backtest_league_avg',
    'ai_backtest_predictions','ai_backtest_probs_1h','ai_backtest_probs_ft',
    'ai_backtest_report','ai_backtest_signals','ai_backtest_team_matches',
    'ai_bt2_bets','ai_bt2_core','ai_bt2_ctx',
    'ai_bt2_elo','ai_bt2_feat','ai_bt2_fixagg_brier',
    'ai_bt2_fixagg_roi','ai_bt2_lambdas','ai_bt2_lg',
    'ai_bt2_matches','ai_bt2_pform','ai_bt2_picks',
    'ai_bt2_pm_base','ai_bt2_pm_model','ai_bt2_pm_novig',
    'ai_bt2_pm_picks','ai_bt2_preds','ai_bt2_probs',
    'ai_bt2_rank','ai_bt2_ref','ai_bt2_report',
    'ai_bt2_rest','ai_bt2_stats_preds','ai_bt2_xg',
    'ai_shadow_emissions','ai_shadow_runs','ai_stats_analysis_queue',
    'ai_stats_league_averages','ai_stats_league_shot_zone_averages','ai_stats_market_registry',
    'ai_stats_player_shot_profile','ai_stats_team_shot_concession','ballcoordinates',
    'bookmakers','coaches','countries',
    'dispersion_factors','events','feature_snapshots',
    'fixture_mapping_sofascore','fixtures','league_colors',
    'league_market_profiles','league_teams','leagues',
    'lineups','market_whitelist','markets',
    'match_statistics','model_params','observability_alerts',
    'observability_daily_reports','observability_health_snapshots','odds_snapshots',
    'plans','player_away_stats','player_away_stats_per90',
    'player_general_stats','player_general_stats_per90','player_home_stats',
    'player_home_stats_per90','player_stats_match','player_transfers',
    'players','prediction_ai','prediction_ai_calibration_links',
    'prediction_ai_sniper','prediction_ai_sync_log','prediction_calibration_buckets',
    'prediction_calibration_buckets_backup_20260326','prediction_calibration_buckets_backup_20260411','prediction_calibration_runs',
    'prediction_calibrators','prediction_emissions','prediction_settlements',
    'premium_odds','processed_fixtures','profiles',
    'referee_statistics','referee_team_statistics','referees',
    'seasons','shotmap_import_runs','sidelined',
    'sofascore_matchup_mapping','sofascore_player_mapping','sofascore_shots_staging',
    'sofascore_team_mapping','standings','team_away_stats',
    'team_coaches','team_colors','team_elo',
    'team_general_stats','team_home_stats','team_last10_away_stats',
    'team_last10_general_stats','team_last10_home_stats','team_last5_away_stats',
    'team_last5_general_stats','team_last5_home_stats','team_memberships',
    'team_quality_stats','team_rivals','team_xg_stats',
    'teams','type'
  ];
  privs   text[] := ARRAY['TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'];
  t       text;
  p       text;
  r       text;
  n_resid int := 0;
  n_pg    int := 0;
  n_svc   int := 0;
  def_acl text;
  n_defacl int := 0;
BEGIN
  FOREACH t IN ARRAY scope LOOP
    -- 1) nessun privilegio non-CRUD residuo per i ruoli client
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      FOREACH p IN ARRAY privs LOOP
        IF has_table_privilege(r, to_regclass('public.'||t), p) THEN
          n_resid := n_resid + 1;
          RAISE WARNING 'WAVE1.5 residuo: % conserva % su %', r, p, t;
        END IF;
      END LOOP;
    END LOOP;
    -- 2) i runtime fidati restano intatti su tutti e 4
    IF (SELECT bool_and(has_table_privilege('postgres', to_regclass('public.'||t), pv))
          FROM unnest(privs) AS pv) THEN
      n_pg := n_pg + 1;
    END IF;
    IF (SELECT bool_and(has_table_privilege('service_role', to_regclass('public.'||t), pv))
          FROM unnest(privs) AS pv) THEN
      n_svc := n_svc + 1;
    END IF;
  END LOOP;

  IF n_resid <> 0 THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: % privilegi client residui (atteso 0)', n_resid;
  END IF;

  -- 1-bis) matview: MAINTAIN revocato, SELECT intatto
  IF has_table_privilege('anon', 'public.ai_stats_opponent_role_allowed_cache', 'MAINTAIN')
     OR has_table_privilege('authenticated', 'public.ai_stats_opponent_role_allowed_cache', 'MAINTAIN') THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: MAINTAIN ancora presente sulla matview';
  END IF;
  IF NOT (has_table_privilege('anon', 'public.ai_stats_opponent_role_allowed_cache', 'SELECT')
      AND has_table_privilege('authenticated', 'public.ai_stats_opponent_role_allowed_cache', 'SELECT')) THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: SELECT sulla matview alterato (non doveva esserlo)';
  END IF;
  IF n_pg <> 119 THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: postgres intatto solo su % tabelle su 119', n_pg;
  END IF;
  IF n_svc <> 119 THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: service_role alterato — intatto su % su 119', n_svc;
  END IF;

  -- 3) il default ACL di postgres su public.TABLES non deve piu' contenere D/x/t/m
  SELECT coalesce((SELECT string_agg(a::text, ',' ORDER BY a::text)
                     FROM unnest(d.defaclacl) a), 'EMPTY{}')
    INTO def_acl
    FROM pg_default_acl d
    JOIN pg_namespace n ON n.oid = d.defaclnamespace
   WHERE d.defaclrole = 'postgres'::regrole
     AND n.nspname = 'public' AND d.defaclobjtype = 'r';

  IF def_acl IS NULL THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: riga pg_default_acl postgres/public/TABLE assente';
  END IF;
  -- Il confronto e' sul SINGOLO aclitem del ruolo via aclexplode, NON sulla
  -- stringa concatenata: un LIKE sull'ACL intera troverebbe la 'D' di
  -- postgres=arwdDxtm e fallirebbe a torto.
  SELECT count(*) INTO n_defacl
    FROM pg_default_acl d
    JOIN pg_namespace n2 ON n2.oid = d.defaclnamespace
    CROSS JOIN LATERAL aclexplode(d.defaclacl) ax
   WHERE d.defaclrole = 'postgres'::regrole
     AND n2.nspname = 'public' AND d.defaclobjtype = 'r'
     AND ax.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid)
     AND ax.privilege_type IN ('TRUNCATE','REFERENCES','TRIGGER','MAINTAIN');

  IF n_defacl <> 0 THEN
    RAISE EXCEPTION 'WAVE1.5 POSTCHECK: default ACL client conserva % privilegi non-CRUD -> %',
                    n_defacl, def_acl;
  END IF;

  RAISE NOTICE 'WAVE1.5 POSTCHECK OK — 0 privilegi client non-CRUD su 119 tabelle, '
               'postgres e service_role intatti, default ACL postgres/public/TABLE = %', def_acl;
END
$postcheck$;

COMMIT;

-- DOPO IL COMMIT: rieseguire lo snapshot canonico.
-- Diff atteso: 698 righe privilege (da true a false) + 1 riga default_acl.
-- TEST OBBLIGATORIO (staging): creare una tabella NUOVA e verificare che
-- anon/authenticated NON ricevano TRUNCATE/REFERENCES/TRIGGER/MAINTAIN.;
