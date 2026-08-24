-- SENSITIVE PREDICTION/CALIBRATION TABLE CRUD HARDENING
-- STAGING VALIDATED ONLY
-- DO NOT RUN ON PRODUCTION WITHOUT EXPLICIT AUTHORIZATION
-- ---------------------------------------------------------------------------
-- FASE 2C.15 — UP
-- ---------------------------------------------------------------------------
-- Rimuove la capacita' di scrittura dei due ruoli client su cinque tabelle
-- sensibili del motore di prediction/calibration.
--
-- SCOPE ESATTO: 5 tabelle x 2 ruoli x 3 privilegi = 30 revoche.
--
-- NON tocca: SELECT, TRUNCATE/REFERENCES/TRIGGER/MAINTAIN, RLS, policy,
-- service_role, postgres, owner, default privileges, routine ACL, corpi delle
-- routine, trigger, dati. Nessun wildcard, nessuna discovery dinamica:
-- ogni bersaglio e' nominato staticamente.
--
-- Perche' serve: le cinque tabelle concedono oggi INSERT/UPDATE/DELETE ad anon
-- e authenticated a livello di ACL. Il diniego arriva solo dalla RLS (nessuna
-- write policy esiste). E' capacita' latente: una sola policy permissiva
-- aggiunta per errore in futuro la renderebbe immediatamente sfruttabile.
-- Dopo questa wave il diniego avviene al TABLE PRIVILEGE GATE, un layer prima.
--
-- Atomico. Rieseguibile: REVOKE su un privilegio gia' assente e' un no-op.
-- ---------------------------------------------------------------------------


BEGIN;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_calibration_runs    FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_calibration_buckets FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_ai                  FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_ai_sniper           FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.market_whitelist               FROM anon, authenticated;

-- Postcheck nella stessa transazione: se una sola delle 30 capacita' effettive
-- sopravvive, la transazione non viene confermata.
DO $postcheck$
DECLARE
  t text;
  p text;
  r text;
  n int := 0;
BEGIN
  FOREACH t IN ARRAY ARRAY['prediction_calibration_runs','prediction_calibration_buckets',
                           'prediction_ai','prediction_ai_sniper','market_whitelist'] LOOP
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      FOREACH p IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
        IF has_table_privilege(r, format('public.%I', t), p) THEN
          RAISE EXCEPTION 'POSTCHECK FALLITO: % conserva % su public.%', r, p, t;
        END IF;
        n := n + 1;
      END LOOP;
      -- SELECT deve restare intatto: e' fuori scope
      IF NOT has_table_privilege(r, format('public.%I', t), 'SELECT') THEN
        RAISE EXCEPTION 'POSTCHECK FALLITO: % ha perso SELECT su public.% (fuori scope)', r, t;
      END IF;
    END LOOP;
    -- backend intatto
    IF NOT (has_table_privilege('service_role', format('public.%I', t), 'INSERT')
        AND has_table_privilege('service_role', format('public.%I', t), 'UPDATE')
        AND has_table_privilege('service_role', format('public.%I', t), 'DELETE')) THEN
      RAISE EXCEPTION 'POSTCHECK FALLITO: service_role ha perso I/U/D su public.%', t;
    END IF;
    IF NOT (has_table_privilege('postgres', format('public.%I', t), 'INSERT')
        AND has_table_privilege('postgres', format('public.%I', t), 'UPDATE')
        AND has_table_privilege('postgres', format('public.%I', t), 'DELETE')) THEN
      RAISE EXCEPTION 'POSTCHECK FALLITO: postgres ha perso I/U/D su public.%', t;
    END IF;
  END LOOP;
  RAISE NOTICE 'POSTCHECK OK: % capacita di scrittura client chiuse su 5 tabelle', n;
END $postcheck$;

COMMIT;;
