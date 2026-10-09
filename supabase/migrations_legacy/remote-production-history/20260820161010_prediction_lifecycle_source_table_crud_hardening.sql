-- PREDICTION LIFECYCLE SOURCE TABLE CRUD HARDENING
-- STAGING VALIDATED ONLY
-- DO NOT RUN ON PRODUCTION WITHOUT EXPLICIT AUTHORIZATION
-- ---------------------------------------------------------------------------
-- FASE 2C.19 — UP
-- ---------------------------------------------------------------------------
-- Rimuove la capacita' di scrittura dei due ruoli client sulle due tabelle
-- sorgente del lifecycle di prediction/settlement.
--
-- SCOPE ESATTO: 2 tabelle x 2 ruoli x 3 privilegi = 12 revoche.
--
-- NON tocca: SELECT, TRUNCATE/REFERENCES/TRIGGER/MAINTAIN, RLS, policy,
-- trigger, ACL o corpi delle routine, service_role, postgres, owner,
-- default privileges, search_path, dati. Nessun wildcard, nessuna discovery
-- dinamica: ogni bersaglio e' nominato staticamente.
--
-- Perche' serve: entrambe le tabelle concedono oggi INSERT/UPDATE/DELETE ad
-- anon e authenticated a livello di ACL. Il diniego arriva solo dalla RLS
-- (nessuna write policy esiste). E' capacita' latente: una sola policy
-- permissiva aggiunta per errore la renderebbe immediatamente sfruttabile.
-- Dopo questa wave il diniego avviene al TABLE PRIVILEGE GATE, un layer prima.
--
-- Il trigger DEFINER trg_prediction_emissions_sync_ai continua a funzionare
-- per i writer fidati: gira come postgres, non come chiamante.
--
-- Atomico. Rieseguibile: REVOKE su un privilegio gia' assente e' un no-op.
-- Nessun meta-comando psql: il payload e' identico al sorgente.
-- ---------------------------------------------------------------------------

BEGIN;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_emissions   FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.prediction_settlements FROM anon, authenticated;

-- Postcheck nella stessa transazione: se una sola delle 12 capacita' effettive
-- sopravvive, la transazione non viene confermata.
DO $postcheck$
DECLARE
  t text;
  p text;
  r text;
  n int := 0;
BEGIN
  FOREACH t IN ARRAY ARRAY['prediction_emissions','prediction_settlements'] LOOP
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
  RAISE NOTICE 'POSTCHECK OK: % capacita di scrittura client chiuse su 2 tabelle', n;
END $postcheck$;

COMMIT;;
