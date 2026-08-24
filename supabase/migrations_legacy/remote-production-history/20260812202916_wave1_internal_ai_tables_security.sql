-- WAVE 1 — STAGING VALIDATED SECURITY REMEDIATION
-- DO NOT RUN ON PRODUCTION UNTIL EXPLICITLY AUTHORIZED
--
-- WAVE 1 — Tabelle interne AI / backtest (42 tabelle, oggi RLS OFF)
-- Chiude C-001.
-- Validato in staging locale in FASE 2C.3: RED -> GREEN -> ROLLBACK -> RED -> REAPPLY -> GREEN.
--
-- Modello a due strati, in quest'ordine:
--   1) REVOKE dei privilegi SQL  <- intervento PRIMARIO
--   2) ENABLE ROW LEVEL SECURITY <- difesa in profondita' (default deny), NON sostitutiva
--
-- Perche' entrambi:
--   * la RLS NON copre TRUNCATE: con il privilegio TRUNCATE ancora concesso, anon potrebbe
--     svuotare la tabella anche con RLS attiva;
--   * il REVOKE da solo basterebbe oggi, ma la RLS protegge dal caso in cui un grant venga
--     reintrodotto per errore o da una default privilege.
--
-- FORCE ROW LEVEL SECURITY NON viene usata: il proprietario postgres la bypasserebbe comunque
-- in quanto owner, mentre assoggetterebbe alle policy proprio le scritture n8n.
-- Vedi 00_CURRENT_STATE.md §0.1.
--
-- PRIVILEGI REVOCATI: i 7 nominati (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES,
-- TRIGGER). NON si usa ALL, per due ragioni:
--   a) il rollback resta esattamente simmetrico;
--   b) MAINTAIN (bit 'm', PostgreSQL 17) non viene toccato.
-- RESIDUO NOTO E ACCETTATO: dopo Wave 1 anon/authenticated conservano MAINTAIN
-- (ACL = "anon=m/postgres"). MAINTAIN consente VACUUM/ANALYZE/REINDEX/CLUSTER, NON
-- consente alcun accesso ai dati: non e' un canale di lettura ne' di scrittura.
-- La sua revoca e' rinviata alla wave di hardening che tocchera' anche service_role.
--
-- service_role NON viene toccato in questa wave (rinviato a Wave 3).
-- postgres e' proprietario: non e' raggiunto da REVOKE e continua a operare.
--
-- SCOPE: 42 tabelle, lista ESPLICITA. Nessun LIKE, nessuna discovery dinamica:
--        la migration opera solo sull'elenco pre-approvato di 06_WAVE1_MANIFEST.csv.
--
-- RE-RUN SAFETY: SAFE TO RE-RUN. REVOKE di un privilegio gia' assente e' un no-op;
--        ENABLE ROW LEVEL SECURITY su tabella gia' abilitata e' un no-op.
--
-- PRECONDIZIONI: snapshot pre_wave1 archiviato (snapshot_wave1.sql);
--                traffico ultimi 7gg sulle 42 tabelle = solo postgres;
--                riclassificazione INTERNAL_ONLY riconfermata in FASE 2C.3 §3.


BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- ---------------------------------------------------------------------------
-- PRECONDIZIONI: le 42 tabelle in scope devono esistere TUTTE.
-- Se una manca, la migration si ferma qui invece di "riuscire" a meta'.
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
    'ai_bt2_bets','ai_bt2_core','ai_bt2_ctx','ai_bt2_elo','ai_bt2_feat',
    'ai_bt2_fixagg_brier','ai_bt2_fixagg_roi','ai_bt2_lambdas','ai_bt2_lg',
    'ai_bt2_matches','ai_bt2_pform','ai_bt2_picks','ai_bt2_pm_base',
    'ai_bt2_pm_model','ai_bt2_pm_novig','ai_bt2_pm_picks','ai_bt2_preds',
    'ai_bt2_probs','ai_bt2_rank','ai_bt2_ref','ai_bt2_report','ai_bt2_rest',
    'ai_bt2_stats_preds','ai_bt2_xg',
    'ai_shadow_emissions','ai_shadow_runs',
    'ai_stats_league_averages','ai_stats_league_shot_zone_averages',
    'ai_stats_player_shot_profile','ai_stats_team_shot_concession'
  ] LOOP
    IF to_regclass('public.'||t) IS NULL THEN
      missing := missing || ' ' || t;
    END IF;
  END LOOP;

  IF missing <> '' THEN
    RAISE EXCEPTION 'WAVE1 PRECHECK FALLITO — tabelle in scope mancanti:%', missing;
  END IF;
END
$precheck$;

-- ---------------------------------------------------------------------------
-- STRATO 1 — Revoca dei privilegi SQL ai ruoli client.
-- Privilegi nominati uno per uno (non ALL): vedi nota MAINTAIN in testata.
-- ---------------------------------------------------------------------------
REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE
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
    public.ai_stats_league_averages,
    public.ai_stats_league_shot_zone_averages,
    public.ai_stats_player_shot_profile,
    public.ai_stats_team_shot_concession
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- STRATO 2 — ENABLE RLS (default deny: nessuna policy verra' creata).
-- Ogni ALTER prende un lock ACCESS EXCLUSIVE ma e' metadata-only e istantaneo.
-- ---------------------------------------------------------------------------
ALTER TABLE public.ai_backtest_betting                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_calibration            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_decisions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_features               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_lambdas                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_league_avg             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_predictions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_probs_1h               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_probs_ft               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_report                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_signals                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_backtest_team_matches           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_bets                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_core                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_ctx                         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_elo                         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_feat                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_fixagg_brier                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_fixagg_roi                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_lambdas                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_lg                          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_matches                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_pform                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_picks                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_pm_base                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_pm_model                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_pm_novig                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_pm_picks                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_preds                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_probs                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_rank                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_ref                         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_report                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_rest                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_stats_preds                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_bt2_xg                          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_shadow_emissions                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_shadow_runs                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_stats_league_averages           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_stats_league_shot_zone_averages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_stats_player_shot_profile       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_stats_team_shot_concession      ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- POSTCONDIZIONI IN-TRANSACTION.
-- Asserzioni che sollevano eccezione (e quindi ROLLBACK) invece di limitarsi a
-- stampare un conteggio. Valutate sull'elenco ESPLICITO, non su LIKE.
-- ---------------------------------------------------------------------------
DO $postcheck$
DECLARE
  scope    text[] := ARRAY[
    'ai_backtest_betting','ai_backtest_calibration','ai_backtest_decisions',
    'ai_backtest_features','ai_backtest_lambdas','ai_backtest_league_avg',
    'ai_backtest_predictions','ai_backtest_probs_1h','ai_backtest_probs_ft',
    'ai_backtest_report','ai_backtest_signals','ai_backtest_team_matches',
    'ai_bt2_bets','ai_bt2_core','ai_bt2_ctx','ai_bt2_elo','ai_bt2_feat',
    'ai_bt2_fixagg_brier','ai_bt2_fixagg_roi','ai_bt2_lambdas','ai_bt2_lg',
    'ai_bt2_matches','ai_bt2_pform','ai_bt2_picks','ai_bt2_pm_base',
    'ai_bt2_pm_model','ai_bt2_pm_novig','ai_bt2_pm_picks','ai_bt2_preds',
    'ai_bt2_probs','ai_bt2_rank','ai_bt2_ref','ai_bt2_report','ai_bt2_rest',
    'ai_bt2_stats_preds','ai_bt2_xg',
    'ai_shadow_emissions','ai_shadow_runs',
    'ai_stats_league_averages','ai_stats_league_shot_zone_averages',
    'ai_stats_player_shot_profile','ai_stats_team_shot_concession'
  ];
  privs    text[] := ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'];
  t        text;
  p        text;
  r        text;
  n_rls    int := 0;
  n_resid  int := 0;
  n_pol    int := 0;
  n_force  int := 0;
  n_pg     int := 0;
BEGIN
  FOREACH t IN ARRAY scope LOOP
    -- 1) RLS deve essere ON
    IF (SELECT relrowsecurity FROM pg_class WHERE oid = to_regclass('public.'||t)) THEN
      n_rls := n_rls + 1;
    END IF;
    -- 2) FORCE non deve mai essere attiva
    IF (SELECT relforcerowsecurity FROM pg_class WHERE oid = to_regclass('public.'||t)) THEN
      n_force := n_force + 1;
    END IF;
    -- 3) nessuna policy deve essere stata creata
    n_pol := n_pol + (SELECT count(*) FROM pg_policy WHERE polrelid = to_regclass('public.'||t));
    -- 4) nessun privilegio client residuo fra i 7 revocati
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      FOREACH p IN ARRAY privs LOOP
        IF has_table_privilege(r, to_regclass('public.'||t), p) THEN
          n_resid := n_resid + 1;
          RAISE WARNING 'WAVE1 residuo: % conserva % su %', r, p, t;
        END IF;
      END LOOP;
    END LOOP;
    -- 5) postgres deve restare operativo
    IF has_table_privilege('postgres', to_regclass('public.'||t), 'SELECT')
       AND has_table_privilege('postgres', to_regclass('public.'||t), 'INSERT') THEN
      n_pg := n_pg + 1;
    END IF;
  END LOOP;

  IF n_rls <> 42 THEN
    RAISE EXCEPTION 'WAVE1 POSTCHECK: RLS attiva su % tabelle su 42', n_rls;
  END IF;
  IF n_force <> 0 THEN
    RAISE EXCEPTION 'WAVE1 POSTCHECK: FORCE RLS attiva su % tabelle (atteso 0)', n_force;
  END IF;
  IF n_pol <> 0 THEN
    RAISE EXCEPTION 'WAVE1 POSTCHECK: create % policy (atteso 0)', n_pol;
  END IF;
  IF n_resid <> 0 THEN
    RAISE EXCEPTION 'WAVE1 POSTCHECK: % privilegi client residui', n_resid;
  END IF;
  IF n_pg <> 42 THEN
    RAISE EXCEPTION 'WAVE1 POSTCHECK: postgres operativo solo su % tabelle su 42', n_pg;
  END IF;

  RAISE NOTICE 'WAVE1 POSTCHECK OK — 42 RLS ON, 0 FORCE, 0 policy, 0 privilegi client, postgres operativo su 42';
END
$postcheck$;

COMMIT;

-- DOPO IL COMMIT: rieseguire snapshot_wave1.sql.
-- Diff atteso vs pre_wave1: 42 righe relacl + 42 righe rls + 588 righe privilege
-- (42 tabelle x 2 ruoli x 7 privilegi da true a false; MAINTAIN resta true).
-- Finestra di osservazione: 72 ore (i job di backtest sono sporadici).
;
