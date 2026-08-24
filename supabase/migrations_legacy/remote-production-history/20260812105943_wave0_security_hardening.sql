-- DRAFT — DO NOT RUN ON PRODUCTION
-- FASE 2B/2C STAGING VALIDATION
--
-- WAVE 0 — Emergency low-risk closure
-- Progetto: qxzlnjjzvljtdyewyjhb   Branch: winai/security-gate
-- Design 2B: 2026-08-09 · Scope esteso e validato in staging (2C.1): 2026-08-09
--
-- Chiude C-003 (write path), C-004 (RPC definer), H-008 (policy write authenticated)
-- e l'esposizione TRUNCATE di team_rivals rilevata in 2C.0.1.
-- Non tocca alcun dato. Non modifica il corpo di alcuna funzione.
-- Non tocca postgres ne' service_role. Non modifica RLS ne' policy di team_rivals.
-- Rollback: wave0_down.sql
--
-- SCOPE: 8 change ID (0.1-0.8), 10 statement DDL, 10 oggetti mutati.
--        Il diff dello snapshot verifier deve contenere ESATTAMENTE 10 righe:
--        3 relacl (2 view + team_rivals) + 3 proacl + 4 policy scomparse.
--
-- RE-RUN SAFETY: SAFE TO RE-RUN. Tutti gli statement sono idempotenti
--        (REVOKE su privilegio gia' assente = no-op; DROP POLICY IF EXISTS).
--        Il blocco PRECONDIZIONI sotto fallisce comunque, in modo rumoroso,
--        se un oggetto in scope non esiste: meglio un errore che uno stato ambiguo.
--
-- PRECONDIZIONI OPERATIVE (vedi 02_WAVE_PLAN.md):
--   * snapshot pre_wave0.csv archiviato
--   * nessun chiamante anon/authenticated osservato negli ultimi 7 giorni sulle
--     8 relazioni/routine in scope (2 view + 3 function + 2 tabelle policy + team_rivals)
--   * validato in staging locale (FASE 2C.1) con RED -> GREEN -> ROLLBACK -> RED -> GREEN


BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- ---------------------------------------------------------------------------
-- PRECONDIZIONI: gli 8 oggetti in scope devono esistere. Se uno manca, la
-- migration si ferma qui invece di "riuscire" a meta'.
-- ---------------------------------------------------------------------------
DO $precheck$
DECLARE
  missing text := '';
BEGIN
  IF to_regclass('public.vw_value_bets_playable')  IS NULL THEN missing := missing || ' vw_value_bets_playable'; END IF;
  IF to_regclass('public.vw_value_bets_staked')    IS NULL THEN missing := missing || ' vw_value_bets_staked';   END IF;
  IF to_regclass('public.prediction_emissions')    IS NULL THEN missing := missing || ' prediction_emissions';   END IF;
  IF to_regclass('public.prediction_settlements')  IS NULL THEN missing := missing || ' prediction_settlements'; END IF;
  IF to_regclass('public.team_rivals')             IS NULL THEN missing := missing || ' team_rivals';            END IF;
  IF to_regprocedure('public.bulk_load_fixtures(jsonb)') IS NULL THEN missing := missing || ' bulk_load_fixtures(jsonb)'; END IF;
  IF to_regprocedure('public.backfill_prediction_ai_from_settled_emissions(integer)') IS NULL
     THEN missing := missing || ' backfill_prediction_ai_from_settled_emissions(integer)'; END IF;
  IF to_regprocedure('public.update_team_stats_for_fixture(integer)') IS NULL
     THEN missing := missing || ' update_team_stats_for_fixture(integer)'; END IF;

  IF missing <> '' THEN
    RAISE EXCEPTION 'WAVE0 PRECHECK FALLITO — oggetti in scope mancanti:%', missing;
  END IF;
END
$precheck$;

-- ---------------------------------------------------------------------------
-- 0.1 / 0.2  View auto-updatable: togliere ogni possibilita' di scrittura client.
--            SELECT resta concesso in Wave 0 e verra' revocato in Wave 2.
--            Privilegi elencati uno per uno: NON usare ALL, per non toccare MAINTAIN
--            e per rendere il rollback esattamente simmetrico.
-- ---------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
    ON TABLE public.vw_value_bets_playable
  FROM anon, authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
    ON TABLE public.vw_value_bets_staked
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 0.3 / 0.4 / 0.5  RPC SECURITY DEFINER senza consumatore client.
--            Firma completa obbligatoria: il database contiene overload reali.
--            service_role NON viene toccato qui (rinviato a Wave 3).
--            STATO INTERMEDIO, NON FINALE: dopo questa wave l'ACL resta
--            {postgres=X, service_role=X}. NON e' "owner-only": il target
--            owner-only si raggiunge solo in Wave 3. Vedi 02_WAVE_PLAN.md
--            "Stato intermedio vs target finale".
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.bulk_load_fixtures(p_rows jsonb)
  FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.backfill_prediction_ai_from_settled_emissions(p_fixture_id integer)
  FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.update_team_stats_for_fixture(p_fixture_id integer)
  FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 0.6 / 0.7  Policy di scrittura authenticated senza consumatore.
--            Le scritture reali avvengono come service_role (BYPASSRLS) o postgres (owner):
--            nessuno dei due usa queste policy.
--            LE POLICY *_select RESTANO: 1977 letture authenticated osservate.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS prediction_emissions_authenticated_insert  ON public.prediction_emissions;
DROP POLICY IF EXISTS prediction_emissions_authenticated_update  ON public.prediction_emissions;
DROP POLICY IF EXISTS prediction_settlements_authenticated_insert ON public.prediction_settlements;
DROP POLICY IF EXISTS prediction_settlements_authenticated_update ON public.prediction_settlements;

-- ---------------------------------------------------------------------------
-- 0.8  team_rivals — AGGIUNTO IN 2C.1 (tabella comparsa dopo il baseline 2A).
--      Stato: RLS ON con ZERO policy, ma ACL uniforme -> anon/authenticated
--      conservano INSERT/UPDATE/DELETE/TRUNCATE.
--      La RLS blocca gia' INSERT/UPDATE/DELETE a livello di RIGA, ma **non
--      copre TRUNCATE**: verificato in staging, `anon` svuota la tabella.
--      Si revoca il privilegio SQL: e' l'unica barriera possibile per TRUNCATE
--      ed elimina il rischio latente se in futuro venisse aggiunta una policy.
--
--      SELECT NON viene revocato in Wave 0 (invariato rispetto al pre-fix).
--      RLS e policy di team_rivals NON vengono toccate.
-- ---------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE
    ON TABLE public.team_rivals
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verifiche in-transaction: se una non torna il valore atteso, ROLLBACK manuale.
-- ---------------------------------------------------------------------------
-- Atteso: false per tutte e sei
SELECT has_function_privilege('anon',          'public.bulk_load_fixtures(jsonb)', 'EXECUTE')  AS anon_bulk_load,
       has_function_privilege('authenticated', 'public.bulk_load_fixtures(jsonb)', 'EXECUTE')  AS auth_bulk_load,
       has_table_privilege   ('anon',          'public.vw_value_bets_playable', 'UPDATE')      AS anon_upd_view,
       has_table_privilege   ('authenticated', 'public.vw_value_bets_staked',  'INSERT')       AS auth_ins_view,
       has_function_privilege('anon',          'public.update_team_stats_for_fixture(integer)', 'EXECUTE') AS anon_upd_stats,
       has_function_privilege('anon',          'public.backfill_prediction_ai_from_settled_emissions(integer)', 'EXECUTE') AS anon_backfill;

-- Atteso: 2 (solo le due policy *_select sopravvissute)
SELECT count(*) AS remaining_policies_on_prediction_tables
  FROM pg_policy p
  JOIN pg_class c ON c.oid = p.polrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = 'public'
   AND c.relname IN ('prediction_emissions','prediction_settlements');

-- Atteso: true (la lettura authenticated deve sopravvivere)
SELECT has_table_privilege('authenticated','public.prediction_emissions','SELECT') AS auth_can_still_select;

-- 0.8 — attesi: false, false, false, false / true (SELECT invariato) / true (RLS invariata)
SELECT has_table_privilege('anon',          'public.team_rivals','TRUNCATE') AS anon_trunc_rivals,
       has_table_privilege('authenticated', 'public.team_rivals','TRUNCATE') AS auth_trunc_rivals,
       has_table_privilege('anon',          'public.team_rivals','INSERT')   AS anon_ins_rivals,
       has_table_privilege('anon',          'public.team_rivals','DELETE')   AS anon_del_rivals,
       has_table_privilege('anon',          'public.team_rivals','SELECT')   AS anon_sel_rivals_MUST_STAY_TRUE,
       (SELECT relrowsecurity FROM pg_class WHERE oid='public.team_rivals'::regclass) AS rivals_rls_MUST_STAY_TRUE;

COMMIT;

-- DOPO IL COMMIT, fuori transazione:
--   1) rieseguire lo snapshot verifier -> post_wave0.csv
--   2) diff con pre_wave0.csv: attese ESATTAMENTE 10 righe
--      (3 relacl: 2 view + team_rivals; 3 proacl function; 4 righe policy SCOMPARSE).
--      8 e' il numero dei change ID 0.1-0.8, NON il numero di righe del diff:
--      0.6 e 0.7 raggruppano due policy ciascuno. Vedi 02_WAVE_PLAN.md.
--   3) smoke test di 02_WAVE_PLAN.md
--   4) finestra di osservazione 48h;
