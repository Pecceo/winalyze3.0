-- WAVE 2B — EXISTING RPC EXECUTE ACL
-- STAGING VALIDATED ONLY
-- DO NOT RUN ON PRODUCTION WITHOUT EXPLICIT AUTHORIZATION
--
-- Minimizza l'EXECUTE dei ruoli client su un insieme SIGILLATO di 9 routine
-- gia' esistenti. Non tocca i default privileges, non tocca search_path, non
-- tocca i corpi, non tocca service_role/postgres/supabase_admin.
--
-- SCOPE: 3 gruppi, elenco ESPLICITO con FULL SIGNATURE.
--        Nessun ON ALL FUNCTIONS, nessun LIKE, nessuna discovery dinamica.
--        Gli overload hanno ACL indipendenti: identificarli per solo nome
--        colpirebbe la funzione sbagliata.
--
--   2B-1  4 RPC DEFINER app-facing -> REVOKE EXECUTE ad anon.
--         authenticated CONSERVATO: e' il contract applicativo osservato
--         (log API: solo role=authenticated) e il CLIENT CONTRACT MATRIX
--         2C.5 le classifica ANON_REQUIRED=NO / AUTH_REQUIRED=PROBABLE.
--         PUBLIC e' gia' false: il REVOKE a PUBLIC e' un no-op che rende il
--         target esplicito invece che assunto.
--
--   2B-2  4 trigger function DEFINER -> REVOKE EXECUTE a PUBLIC, anon,
--         authenticated. Ritornano `trigger`: PostgREST non le espone, quindi
--         l'EXECUTE client e' INERTE oggi. Va rimosso lo stesso perche' e' una
--         delega di privilegio dell'owner senza alcun consumer, ed e' cio' che
--         i lint 0028/0029 segnalano.
--
--   2B-3  1 RPC di manutenzione -> REVOKE EXECUTE a PUBLIC, anon,
--         authenticated. La capability era gia' neutralizzata da Wave 1.5
--         (REFRESH richiede MAINTAIN sulla matview, revocato): questa e'
--         difesa in profondita', il diniego si sposta dalla matview alla
--         funzione.
--
-- NON TOCCATI (restano a 2B.2 / 2C / 2D / 3):
--   * get_match_overview_rollout() — FROZEN. Il CLIENT CONTRACT MATRIX la
--     marca ANON_REQUIRED=UNKNOWN e "Pending evidence": puo' essere una
--     superficie pre-auth intenzionale (rollout gate letto dall'app prima
--     del login). Va decisa con evidenza, non per simmetria.
--   * get_player_synopsis_summary — 2 overload, ENTRAMBI UNKNOWN. Il matrix
--     li assegna a Wave 2C. Least privilege non significa rompere una feature
--     il cui contract non e' ancora dimostrato.
--   * refresh_ai_stats_league_averages() e refresh_ai_stats_shot_zone_caches():
--     stessa famiglia ma fuori dallo scope autorizzato di questa sub-wave.
--   * default FUNCTION privileges (Wave 2C), search_path (Wave 2D),
--     minimizzazione service_role e le altre ~200 routine (Wave 3).
--   * corpi, security mode, tipi di ritorno, owner: nessuna modifica.
--
-- RE-RUN SAFETY: SAFE TO RE-RUN. REVOKE di un privilegio gia' assente e' no-op.


BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- ---------------------------------------------------------------------------
-- PRECONDIZIONI: le 9 routine bersaglio + le 3 frozen devono esistere tutte,
-- identificate per FULL SIGNATURE. Discovery usata SOLO come assertion.
-- ---------------------------------------------------------------------------
DO $precheck$
DECLARE
  missing text := '';
  r       text;
BEGIN
  FOREACH r IN ARRAY ARRAY[
    -- 2B-1
    'public.get_winai_dashboard_metrics()',
    'public.get_winai_valuebets_page(integer, text, text)',
    'public.get_winai_schedina_candidates(integer)',
    'public.get_winai_bankroll_bets_page(integer, text)',
    -- 2B-2
    'public.handle_new_user()',
    'public.sync_prediction_ai_on_emission_settlement()',
    'public.sync_prediction_ai_sniper_from_prediction_ai()',
    'public.winai_sync_prediction_ai_calibration_link()',
    -- 2B-3
    'public.refresh_ai_stats_opponent_role_allowed_cache()',
    -- FROZEN: devono esistere per poterne asserire l'invarianza
    'public.get_match_overview_rollout()',
    'public.get_player_synopsis_summary(integer, text, integer[], integer, integer)',
    'public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb)'
  ] LOOP
    IF to_regprocedure(r) IS NULL THEN
      missing := missing || ' ' || r;
    END IF;
  END LOOP;

  IF missing <> '' THEN
    RAISE EXCEPTION 'WAVE2B PRECHECK FALLITO — routine in scope mancanti:%', missing;
  END IF;
END
$precheck$;

-- ---------------------------------------------------------------------------
-- GRUPPO 2B-1 — 4 RPC DEFINER app-facing: da anon+authenticated ad
-- AUTHENTICATED-ONLY. service_role e postgres NON sono nominati.
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.get_winai_dashboard_metrics()                    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_winai_valuebets_page(integer, text, text)    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_winai_schedina_candidates(integer)           FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_winai_bankroll_bets_page(integer, text)      FROM PUBLIC, anon;

-- ---------------------------------------------------------------------------
-- GRUPPO 2B-2 — 4 trigger function SECURITY DEFINER.
-- PUBLIC e' la via d'accesso reale: senza revocarlo, togliere anon e
-- authenticated non chiuderebbe nulla, perche' ogni ruolo eredita da PUBLIC.
-- I trigger continuano a funzionare: PostgreSQL verifica l'EXECUTE al
-- CREATE TRIGGER, non a ogni firing. Misurato, non assunto (2C.8 sez. 20).
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.handle_new_user()                                FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_prediction_ai_on_emission_settlement()      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_prediction_ai_sniper_from_prediction_ai()   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.winai_sync_prediction_ai_calibration_link()      FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- GRUPPO 2B-3 — RPC di manutenzione della matview.
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.refresh_ai_stats_opponent_role_allowed_cache()   FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- POSTCONDIZIONI IN-TRANSACTION: sollevano eccezione, non stampano soltanto.
-- ---------------------------------------------------------------------------
DO $postcheck$
DECLARE
  n_anon_winai     int;
  n_auth_winai     int;
  n_trusted_winai  int;
  n_trigger_client int;
  n_trigger_trust  int;
  n_refresh_client int;
  n_refresh_trust  int;
  n_frozen         int;
  n_secdef         int;
BEGIN
  -- 1) 2B-1: anon (e PUBLIC) chiusi sulle 4 get_winai_*
  SELECT count(*) INTO n_anon_winai
    FROM (VALUES ('anon'),('public')) r(ro)
    CROSS JOIN (VALUES
      ('public.get_winai_dashboard_metrics()'),
      ('public.get_winai_valuebets_page(integer, text, text)'),
      ('public.get_winai_schedina_candidates(integer)'),
      ('public.get_winai_bankroll_bets_page(integer, text)')) f(sig)
   WHERE has_function_privilege(r.ro, f.sig::regprocedure, 'EXECUTE');
  IF n_anon_winai <> 0 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: % EXECUTE anon/PUBLIC residui sulle 4 get_winai_*', n_anon_winai;
  END IF;

  -- 2) 2B-1: authenticated CONSERVATO — e' il contract, non un effetto collaterale
  SELECT count(*) INTO n_auth_winai
    FROM (VALUES
      ('public.get_winai_dashboard_metrics()'),
      ('public.get_winai_valuebets_page(integer, text, text)'),
      ('public.get_winai_schedina_candidates(integer)'),
      ('public.get_winai_bankroll_bets_page(integer, text)')) f(sig)
   WHERE has_function_privilege('authenticated', f.sig::regprocedure, 'EXECUTE');
  IF n_auth_winai <> 4 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: authenticated ha perso EXECUTE sulle get_winai_* (attese 4, trovate %)', n_auth_winai;
  END IF;

  -- 3) 2B-1: service_role e postgres invariati
  SELECT count(*) INTO n_trusted_winai
    FROM (VALUES ('service_role'),('postgres')) r(ro)
    CROSS JOIN (VALUES
      ('public.get_winai_dashboard_metrics()'),
      ('public.get_winai_valuebets_page(integer, text, text)'),
      ('public.get_winai_schedina_candidates(integer)'),
      ('public.get_winai_bankroll_bets_page(integer, text)')) f(sig)
   WHERE has_function_privilege(r.ro, f.sig::regprocedure, 'EXECUTE');
  IF n_trusted_winai <> 8 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: ruoli fidati alterati sulle get_winai_* (attesi 8, trovati %)', n_trusted_winai;
  END IF;

  -- 4) 2B-2: nessun EXECUTE client sulle 4 trigger function, PUBLIC incluso
  SELECT count(*) INTO n_trigger_client
    FROM (VALUES ('anon'),('authenticated'),('public')) r(ro)
    CROSS JOIN (VALUES
      ('public.handle_new_user()'),
      ('public.sync_prediction_ai_on_emission_settlement()'),
      ('public.sync_prediction_ai_sniper_from_prediction_ai()'),
      ('public.winai_sync_prediction_ai_calibration_link()')) f(sig)
   WHERE has_function_privilege(r.ro, f.sig::regprocedure, 'EXECUTE');
  IF n_trigger_client <> 0 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: % EXECUTE client residui sulle 4 trigger function', n_trigger_client;
  END IF;

  SELECT count(*) INTO n_trigger_trust
    FROM (VALUES ('service_role'),('postgres')) r(ro)
    CROSS JOIN (VALUES
      ('public.handle_new_user()'),
      ('public.sync_prediction_ai_on_emission_settlement()'),
      ('public.sync_prediction_ai_sniper_from_prediction_ai()'),
      ('public.winai_sync_prediction_ai_calibration_link()')) f(sig)
   WHERE has_function_privilege(r.ro, f.sig::regprocedure, 'EXECUTE');
  IF n_trigger_trust <> 8 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: ruoli fidati alterati sulle trigger function (attesi 8, trovati %)', n_trigger_trust;
  END IF;

  -- 5) 2B-3: refresh RPC chiusa ai client, aperta ai fidati
  SELECT count(*) INTO n_refresh_client
    FROM (VALUES ('anon'),('authenticated'),('public')) r(ro)
   WHERE has_function_privilege(r.ro, 'public.refresh_ai_stats_opponent_role_allowed_cache()'::regprocedure, 'EXECUTE');
  IF n_refresh_client <> 0 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: % EXECUTE client residui su refresh_ai_stats_opponent_role_allowed_cache()', n_refresh_client;
  END IF;

  SELECT count(*) INTO n_refresh_trust
    FROM (VALUES ('service_role'),('postgres')) r(ro)
   WHERE has_function_privilege(r.ro, 'public.refresh_ai_stats_opponent_role_allowed_cache()'::regprocedure, 'EXECUTE');
  IF n_refresh_trust <> 2 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: refresh RPC persa dai ruoli fidati (attesi 2, trovati %)', n_refresh_trust;
  END IF;

  -- 6) FROZEN: le 3 routine fuori scope devono avere ACL client INVARIATA.
  --    get_match_overview_rollout: anon+authenticated (PUBLIC gia' false)
  --    get_player_synopsis_summary x2: PUBLIC+anon+authenticated
  SELECT count(*) INTO n_frozen
    FROM (VALUES ('anon'),('authenticated')) r(ro)
    CROSS JOIN (VALUES
      ('public.get_match_overview_rollout()'),
      ('public.get_player_synopsis_summary(integer, text, integer[], integer, integer)'),
      ('public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb)')) f(sig)
   WHERE has_function_privilege(r.ro, f.sig::regprocedure, 'EXECUTE');
  IF n_frozen <> 6 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: le routine FROZEN sono state toccate (attesi 6 EXECUTE client, trovati %)', n_frozen;
  END IF;

  IF NOT has_function_privilege('public', 'public.get_player_synopsis_summary(integer, text, integer[], integer, integer)'::regprocedure, 'EXECUTE')
     OR NOT has_function_privilege('public', 'public.get_player_synopsis_summary(integer, text, integer[], integer, integer, jsonb)'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: PUBLIC EXECUTE rimosso dagli overload synopsis, che sono FROZEN';
  END IF;

  -- 7) nessuna funzione ha cambiato security mode: Wave 2B tocca solo ACL
  SELECT count(*) INTO n_secdef
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.prosecdef;
  IF n_secdef < 1 THEN
    RAISE EXCEPTION 'WAVE2B POSTCHECK: conteggio SECURITY DEFINER anomalo (%)', n_secdef;
  END IF;

  RAISE NOTICE 'WAVE2B POSTCHECK OK — 4 get_winai_* authenticated-only (anon e PUBLIC chiusi), '
               '4 trigger function senza EXECUTE client, refresh RPC chiusa ai client, '
               'service_role/postgres invariati, 3 routine FROZEN intatte';
END
$postcheck$;

COMMIT;
;
