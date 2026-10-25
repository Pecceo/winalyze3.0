-- APP-02 A2: PROPOSTA NON ESEGUITA. Fuori da supabase/migrations intenzionalmente.
-- NON applicare prima di snapshot schema/dati, verifica drift/ACL/RLS e autorizzazione.
-- Baseline view locale: 20260822165712_production_schema_baseline.sql.
-- Metadati live list_tables confermano league_colors: id int, background_color/text_color nullable, RLS attiva.
-- Richiede PostgreSQL 15+ e view security_invoker gia esistente.
-- Definizione view, policy/ACL e righe live ancora PENDING. Nessun SQL remoto eseguito.

-- PRECHECK read-only da eseguire solo in una successiva fase autorizzata:
-- SELECT version();
-- SELECT pg_get_viewdef('public.home_leagues_with_colors'::regclass,true);
-- SELECT reloptions, relacl FROM pg_class
--   WHERE oid IN ('public.home_leagues_with_colors'::regclass,'public.league_colors'::regclass);
-- SELECT column_name,data_type,is_nullable FROM information_schema.columns
--   WHERE table_schema='public' AND table_name IN ('league_colors','home_leagues_with_colors');
-- SELECT * FROM pg_policies WHERE schemaname='public' AND tablename IN ('league_colors','leagues','countries');
-- Salvare anche owner, GRANT, dipendenze view, righe league_colors, PK/FK e conteggio ID.
-- STOP se differiscono dalla baseline o esistono gia i nuovi campi.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
-- Volutamente senza IF NOT EXISTS: il drift deve fallire, non essere ignorato.
ALTER TABLE public.league_colors
  ADD COLUMN gradient_start_color text,
  ADD COLUMN gradient_end_color text,
  ADD COLUMN logo_backplate_color text,
  ADD CONSTRAINT league_colors_a2_pair CHECK (
    (gradient_start_color IS NULL AND gradient_end_color IS NULL) OR
    (gradient_start_color IS NOT NULL AND gradient_end_color IS NOT NULL
     AND gradient_start_color ~ '^#[0-9A-F]{6}$'
     AND gradient_end_color ~ '^#[0-9A-F]{6}$')),
  ADD CONSTRAINT league_colors_a2_backplate CHECK (
    logo_backplate_color IS NULL OR logo_backplate_color ~ '^#[0-9A-F]{6}$');

-- Upsert delle 30 coppie: righe legacy esistenti preservate; nuove righe con
-- background_color/text_color NULL secondo lo schema live. FK leagues deve esistere.
-- Il backfill deve aggiornare 30 righe o interrompere l'intera transazione.
DO $a2$
DECLARE affected integer;
BEGIN
  INSERT INTO public.league_colors (id, gradient_start_color, gradient_end_color)
  SELECT v.id, v.start_color, v.end_color FROM (VALUES
  (8, '#F3EAFE', '#8361BD'),
  (564, '#FFB258', '#64233D'),
  (384, '#11A7F8', '#062166'),
  (82, '#F74855', '#4D102B'),
  (301, '#107FF6', '#051C6D'),
  (72, '#FFBD66', '#A64B32'),
  (462, '#1C9CBB', '#092C60'),
  (244, '#2869A2', '#102243'),
  (85, '#EAF6FF', '#719EC0'),
  (181, '#F25861', '#551529'),
  (573, '#376FD5', '#111C58'),
  (9, '#DDEBFF', '#779BCB'),
  (262, '#DECBFF', '#6435A2'),
  (453, '#64D6E8', '#07566A'),
  (444, '#318DC8', '#0B244D'),
  (968, '#D9344B', '#431529'),
  (567, '#1E699E', '#08274F'),
  (743, '#864A78', '#242044'),
  (636, '#1577BC', '#092858'),
  (304, '#1898BA', '#073A60'),
  (779, '#3767AA', '#111F52'),
  (501, '#F4E9C4', '#BDA14F'),
  (208, '#D7FFF0', '#72ACA9'),
  (944, '#148B82', '#062E3E'),
  (648, '#315C6E', '#092A3A'),
  (387, '#31AF7C', '#0C4D44'),
  (325, '#D0ECFF', '#448DB9'),
  (591, '#EB6A73', '#6B2039'),
  (600, '#E5E7EF', '#999BB6'),
  (271, '#DDD5FC', '#8B74C7')
  ) AS v(id,start_color,end_color)
  ON CONFLICT (id) DO UPDATE
    SET gradient_start_color=EXCLUDED.gradient_start_color,
        gradient_end_color=EXCLUDED.gradient_end_color;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 30 THEN
    RAISE EXCEPTION 'A2: attese 30 coppie, ottenute %. Nessuna modifica applicata.', affected;
  END IF;
END $a2$;

-- Le colonne nuove sono aggiunte IN CODA: ordine/tipi legacy preservati.
-- Ricontrollare il testo con pg_get_viewdef live prima di usare questa bozza.
CREATE OR REPLACE VIEW public.home_leagues_with_colors WITH (security_invoker=true) AS
SELECT league.id, league.name, league.logo, league.current_season_name,
       country.id AS country_id, country.name AS country_name,
       country.flag_image AS country_flag, country.code AS country_code,
       country.continent AS country_continent, colors.background_color,
       colors.gradient_start_color, colors.gradient_end_color, colors.logo_backplate_color
FROM public.leagues league
LEFT JOIN public.countries country ON country.id=league.country
LEFT JOIN public.league_colors colors ON colors.id=league.id;
-- Nessuna modifica di background_color/text_color, policy, owner o GRANT.
-- Prima del COMMIT confrontare snapshot legacy con EXCEPT in entrambe le direzioni,
-- verificare 30 coppie, gli ID 244/85/208, visibilita anon/auth e divieto write dei client.
-- Il client attuale continua a selezionare SOLO le colonne legacy: nessuna dipendenza dal deploy.
-- La selezione futura dei nuovi campi richiede una patch separata autorizzata e testata.
ROLLBACK; -- DRY RUN DI DEFAULT. Sostituibile con COMMIT solo nella fase autorizzata.

-- ROLLBACK DOPO EVENTUALE COMMIT (non eseguire automaticamente):
-- 1. Ripristinare prima il client senza selezione dei nuovi campi (questo client e gia compatibile).
-- 2. Ripristinare la view ESATTA e ACL/owner da snapshot live.
--    CREATE OR REPLACE non puo togliere colonne: prevedere drop/recreate transazionale
--    SOLO dopo verifica dipendenze e senza CASCADE; se ci sono dipendenze, nuovo piano.
-- 3. Ripristinare la view legacy prima di eliminare i tre campi/constraint.
--    Per le righe inserite dal backfill: identificare gli ID assenti nello snapshot,
--    eliminare SOLO se non modificati successivamente; altrimenti conservare e riesaminare.
-- 4. In alternativa lasciare le colonne nullable inutilizzate come rollback a basso rischio.
-- 5. Confrontare vecchie righe/ACL/RLS e smoke GET con anon/auth, poi autorizzare COMMIT.
