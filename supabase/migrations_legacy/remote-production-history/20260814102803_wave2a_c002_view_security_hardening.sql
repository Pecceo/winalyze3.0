-- WAVE 2A — C-002 VIEW REMEDIATION
-- STAGING VALIDATED ONLY
-- DO NOT RUN ON PRODUCTION WITHOUT EXPLICIT AUTHORIZATION
--
-- Chiude C-002: 11 view public senza security_invoker girano con i privilegi
-- del proprietario (postgres, che e' anche owner delle base table e con
-- relforcerowsecurity=false ne BYPASSA la RLS). Sette di esse restituiscono ai
-- ruoli client righe che il client NON puo' ottenere leggendo direttamente le
-- base table. Misurato in produzione (2C.5) e riprodotto in staging (2C.6).
--
-- STRATEGIA: dove l'accesso client viene CHIUSO, la semantica della view non
-- viene toccata (cambiarla senza un consumer dimostrato sposterebbe il rischio
-- invece di eliminarlo — 15_WAVE2_REMEDIATION_PLAN.md §19). Dove invece
-- l'accesso client RESTA APERTO ad authenticated, la semantica DEVE passare a
-- security_invoker: una view definer ancora leggibile continuerebbe a girare
-- con i privilegi dell'owner e resterebbe un bypass RLS latente, pronto a
-- riaprirsi se le policy delle base table diventassero piu' restrittive.
-- Questa e' la correzione introdotta in FASE 2C.6.2.
--
-- SCOPE: 3 gruppi + igiene ACL, elenco ESPLICITO. Nessun ON ALL, nessun LIKE,
--        nessuna discovery dinamica dei bersagli.
--
--   2A-1  5 view  leak per anon E authenticated -> REVOKE SELECT a entrambi
--   2A-2  2 view  leak solo per anon            -> REVOKE SELECT ad anon,
--                                                  authenticated CONSERVATO,
--                                                  security_invoker = true
--   2A-3  4 view  nessun leak, nessun consumer  -> REVOKE SELECT a entrambi
--   igiene 13 view + matview: revoca dei privilegi write/non-CRUD inerti
--
-- NON TOCCATI (appartengono a 2B/2C/2D):
--   * EXECUTE delle funzioni e default FUNCTION privileges
--   * get_winai_* / get_player_synopsis_summary / refresh_ai_stats_*
--   * search_path delle funzioni
--   * service_role, postgres, supabase_admin
--   * default privileges delle TABLE
--   * SELECT su home_leagues_with_colors e team_match_flow_stats
--     (contratto frontend documentato: handoff §7, ground truth dai log API)
--   * security_invoker delle 9 view a revoca totale: nessun client vi accede
--     piu', e le loro basi sono deny-all — sotto invoker restituirebbero 0
--     righe anche a postgres. La revoca e' gia' la chiusura completa.
--   * security_invoker di vw_player_importance: target FROZEN su REVOKE
--   * SELECT sulla matview (nessun leak: tutte e 5 le basi sono leggibili
--     pubblicamente; il finding materialized_view_in_api e' igiene, non
--     confidenzialita')
--
-- RE-RUN SAFETY: SAFE TO RE-RUN. REVOKE di un privilegio gia' assente e' no-op;
-- ALTER VIEW SET (security_invoker = true) su una view che gia' lo ha e' un
-- no-op sul valore di reloptions.


BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- ---------------------------------------------------------------------------
-- PRECONDIZIONI: le 13 view + la matview devono esistere tutte.
-- Discovery dinamica usata SOLO come assertion, mai per scegliere i bersagli.
-- ---------------------------------------------------------------------------
DO $precheck$
DECLARE
  missing text := '';
  r       text;
BEGIN
  FOREACH r IN ARRAY ARRAY[
    'home_leagues_with_colors','team_match_flow_stats','v_prediction_performance_base',
    'vw_fixture_absences','vw_market_consensus_novig','vw_model_performance',
    'vw_playable_performance','vw_player_importance','vw_team_quality_stats',
    'vw_team_xg_stats','vw_value_bets_playable','vw_value_bets_staked',
    'vw_value_bets_vs_consensus','ai_stats_opponent_role_allowed_cache'
  ] LOOP
    IF to_regclass('public.'||r) IS NULL THEN
      missing := missing || ' ' || r;
    END IF;
  END LOOP;

  IF missing <> '' THEN
    RAISE EXCEPTION 'WAVE2A PRECHECK FALLITO — oggetti in scope mancanti:%', missing;
  END IF;
END
$precheck$;

-- ---------------------------------------------------------------------------
-- GRUPPO 2A-1 — leak confermato per ENTRAMBI i ruoli client.
-- ---------------------------------------------------------------------------
REVOKE SELECT ON TABLE
    public.vw_value_bets_playable,
    public.vw_value_bets_staked,
    public.vw_value_bets_vs_consensus,
    public.vw_playable_performance,
    public.vw_team_xg_stats
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- GRUPPO 2A-2 — leak confermato SOLO per anon.
-- authenticated legge gia' prediction_emissions/prediction_settlements
-- direttamente: per lui la view non e' un bypass. SELECT conservato in attesa
-- di evidenza sul consumer (15_WAVE2_REMEDIATION_PLAN.md §8 domanda 1).
-- ---------------------------------------------------------------------------
REVOKE SELECT ON TABLE
    public.v_prediction_performance_base,
    public.vw_model_performance
  FROM anon;

-- ---------------------------------------------------------------------------
-- GRUPPO 2A-2 — semantica: da DEFINER a INVOKER (FASE 2C.6.2).
-- Sono le uniche due view che restano leggibili da un ruolo client: finche'
-- girano come owner, il fatto che oggi non perdano nulla per authenticated
-- dipende dalle policy delle basi, non dalla view. Con security_invoker=true
-- la view esegue con i privilegi del CHIAMANTE e la RLS di
-- prediction_emissions / prediction_settlements viene applicata davvero:
-- il bypass latente sparisce e il result set di authenticated resta identico
-- (policy `authenticated USING(true)` su entrambe le basi — misurato, non
-- assunto: harness sezione H, H-PAYLOAD-EQ / H-RLS-COMPAT).
-- Le altre 11 view NON vengono toccate.
-- ---------------------------------------------------------------------------
ALTER VIEW public.v_prediction_performance_base SET (security_invoker = true);
ALTER VIEW public.vw_model_performance          SET (security_invoker = true);

-- ---------------------------------------------------------------------------
-- GRUPPO 2A-3 — nessun leak, nessun consumer dimostrato.
-- Preferita la revoca dell'accesso alla modifica di security_invoker (§19).
-- ---------------------------------------------------------------------------
REVOKE SELECT ON TABLE
    public.vw_fixture_absences,
    public.vw_market_consensus_novig,
    public.vw_team_quality_stats,
    public.vw_player_importance
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- IGIENE ACL — privilegi write e non-CRUD sulle 13 view.
-- Sono INERTI oggi (11 view non sono updatable; le 2 value-bet lo sono ma
-- Wave 0 ne ha gia' revocato le scritture), ma diventerebbero attivi se una
-- view fosse resa updatable o dotata di trigger INSTEAD OF. SELECT non e'
-- toccato qui: e' governato dai tre gruppi sopra.
-- ---------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE
    public.home_leagues_with_colors,
    public.team_match_flow_stats,
    public.v_prediction_performance_base,
    public.vw_fixture_absences,
    public.vw_market_consensus_novig,
    public.vw_model_performance,
    public.vw_playable_performance,
    public.vw_player_importance,
    public.vw_team_quality_stats,
    public.vw_team_xg_stats,
    public.vw_value_bets_playable,
    public.vw_value_bets_staked,
    public.vw_value_bets_vs_consensus
  FROM anon, authenticated;

-- Matview: MAINTAIN e' gia' stato revocato da Wave 1.5 e NON viene ritoccato.
-- Restano i 6 privilegi inerti (PostgreSQL non consente comunque INSERT/UPDATE/
-- DELETE/TRUNCATE/trigger/FK su una matview). SELECT resta invariato.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE
    public.ai_stats_opponent_role_allowed_cache
  FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- POSTCONDIZIONI IN-TRANSACTION: sollevano eccezione, non stampano soltanto.
-- ---------------------------------------------------------------------------
DO $postcheck$
DECLARE
  n_leak_select   int;
  n_kept_select   int;
  n_contract      int;
  n_mv_select     int;
  n_mv_maintain   int;
  n_noncrud       int;
  n_definer       int;
  n_invoker       int;
  n_definer_readable int;
BEGIN
  -- 1) le 9 view a revoca totale non devono piu' essere leggibili dai client
  SELECT count(*) INTO n_leak_select
    FROM (VALUES ('anon'),('authenticated')) r(ro)
    CROSS JOIN (VALUES
      ('vw_value_bets_playable'),('vw_value_bets_staked'),('vw_value_bets_vs_consensus'),
      ('vw_playable_performance'),('vw_team_xg_stats'),('vw_fixture_absences'),
      ('vw_market_consensus_novig'),('vw_team_quality_stats'),('vw_player_importance')) v(rel)
   WHERE has_table_privilege(r.ro, ('public.'||v.rel)::regclass, 'SELECT');
  IF n_leak_select <> 0 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: % SELECT client residui sulle 9 view a revoca totale', n_leak_select;
  END IF;

  -- 2) gruppo 2A-2: anon negato, authenticated CONSERVATO
  SELECT count(*) INTO n_kept_select
    FROM (VALUES ('v_prediction_performance_base'),('vw_model_performance')) v(rel)
   WHERE has_table_privilege('anon', ('public.'||v.rel)::regclass, 'SELECT');
  IF n_kept_select <> 0 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: anon conserva SELECT su % view del gruppo 2A-2', n_kept_select;
  END IF;

  SELECT count(*) INTO n_kept_select
    FROM (VALUES ('v_prediction_performance_base'),('vw_model_performance')) v(rel)
   WHERE has_table_privilege('authenticated', ('public.'||v.rel)::regclass, 'SELECT');
  IF n_kept_select <> 2 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: authenticated ha perso SELECT sul gruppo 2A-2 (atteso 2, trovato %)', n_kept_select;
  END IF;

  -- 3) contratto frontend preservato
  SELECT count(*) INTO n_contract
    FROM (VALUES ('anon'),('authenticated')) r(ro)
    CROSS JOIN (VALUES ('home_leagues_with_colors'),('team_match_flow_stats')) v(rel)
   WHERE has_table_privilege(r.ro, ('public.'||v.rel)::regclass, 'SELECT');
  IF n_contract <> 4 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: contratto frontend rotto (atteso 4 SELECT, trovato %)', n_contract;
  END IF;

  -- 4) matview: SELECT invariato, MAINTAIN ancora chiuso da Wave 1.5
  SELECT count(*) INTO n_mv_select
    FROM (VALUES ('anon'),('authenticated')) r(ro)
   WHERE has_table_privilege(r.ro, 'public.ai_stats_opponent_role_allowed_cache', 'SELECT');
  IF n_mv_select <> 2 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: SELECT sulla matview alterato (atteso 2, trovato %)', n_mv_select;
  END IF;

  SELECT count(*) INTO n_mv_maintain
    FROM (VALUES ('anon'),('authenticated')) r(ro)
   WHERE has_table_privilege(r.ro, 'public.ai_stats_opponent_role_allowed_cache', 'MAINTAIN');
  IF n_mv_maintain <> 0 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: MAINTAIN client ricomparso sulla matview (Wave 1.5 regredita)';
  END IF;

  -- 5) igiene: zero privilegi write/non-CRUD client su 13 view + matview
  SELECT count(*) INTO n_noncrud
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN (VALUES ('anon'),('authenticated')) r(ro)
    CROSS JOIN (VALUES ('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER'),('MAINTAIN')) p(pv)
   WHERE n.nspname = 'public' AND c.relkind IN ('v','m')
     AND has_table_privilege(r.ro, c.oid, p.pv);
  IF n_noncrud <> 0 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: % privilegi write/non-CRUD client residui su view/matview', n_noncrud;
  END IF;

  -- 6) semantica: SOLO le 2 view del gruppo 2A-2 passano a invoker.
  --    11 view definer - 2 = 9. Un valore diverso significa che la migration
  --    ha toccato la semantica di una view fuori scope.
  SELECT count(*) INTO n_definer
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'v'
     AND coalesce(array_to_string(c.reloptions, ','), '') !~ 'security_invoker=(true|on)';
  IF n_definer <> 9 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: reloptions alterate — view definer attese 9, trovate %', n_definer;
  END IF;

  -- 7) le due view del gruppo 2A-2 devono essere esattamente quelle diventate
  --    invoker, per nome: un conteggio da solo non lo dimostrerebbe.
  SELECT count(*) INTO n_invoker
    FROM (VALUES ('v_prediction_performance_base'),('vw_model_performance')) v(rel)
    JOIN pg_class c ON c.oid = ('public.'||v.rel)::regclass
   WHERE coalesce(array_to_string(c.reloptions, ','), '') ~ 'security_invoker=(true|on)';
  IF n_invoker <> 2 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: gruppo 2A-2 non e'' passato a security_invoker (attese 2, trovate %)', n_invoker;
  END IF;

  -- 8) nessuna view definer deve restare leggibile da un ruolo client:
  --    e' la condizione di sicurezza che chiude C-002, indipendentemente dal lint.
  SELECT count(*) INTO n_definer_readable
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'v'
     AND coalesce(array_to_string(c.reloptions, ','), '') !~ 'security_invoker=(true|on)'
     AND (has_table_privilege('anon', c.oid, 'SELECT')
       OR has_table_privilege('authenticated', c.oid, 'SELECT'));
  IF n_definer_readable <> 0 THEN
    RAISE EXCEPTION 'WAVE2A POSTCHECK: % view definer ancora leggibili dai ruoli client', n_definer_readable;
  END IF;

  RAISE NOTICE 'WAVE2A POSTCHECK OK — 0 SELECT client sulle 9 view revocate, authenticated preservato '
               'sulle 2 del gruppo 2A-2 ora security_invoker, contratto frontend intatto, matview '
               'SELECT invariato e MAINTAIN chiuso, 0 privilegi write/non-CRUD residui, 9 view definer '
               'residue e nessuna di esse raggiungibile dai ruoli client';
END
$postcheck$;

COMMIT;
;
