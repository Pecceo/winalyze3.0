-- =====================================================================
-- PROPOSTA (DESIGN-ONLY - NON APPLICATA IN PRODUZIONE)
-- Tabella di telemetria per il writer lineups pre-match.
--
-- Chiude R1: senza una destinazione persistente lo `status` prodotto da
-- proposed/replace_lineups_failsafe.sql non viene letto da nessuno, perche'
-- in produzione EXECUTIONS_DATA_SAVE_ON_SUCCESS=none (le esecuzioni riuscite
-- non vengono nemmeno salvate).
--
-- Modellata su public.shotmap_import_runs, che e' il precedente gia' presente
-- in questo progetto per il log di una run di ingestion (provider, mode,
-- status, contatori, notes, meta jsonb). Nessuna architettura nuova.
--
-- Il secondo livello (alerting) NON introduce tabelle: riusa
-- public.observability_alerts, gia' viva e consumata dal workflow
-- "WinAlyze Health Monitor" (attivo, ogni 15 min, con nodo Telegram Alert).
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.lineup_sync_runs (
  id                  bigserial PRIMARY KEY,
  provider            text        NOT NULL DEFAULT 'sportmonks',
  fixture_id          bigint      NOT NULL,
  status              text        NOT NULL,
  raw_rows            integer     NOT NULL DEFAULT 0,
  input_rows          integer     NOT NULL DEFAULT 0,
  duplicate_rows      integer     NOT NULL DEFAULT 0,
  upserted_rows       integer     NOT NULL DEFAULT 0,
  missing_player_rows integer     NOT NULL DEFAULT 0,
  missing_player_ids  jsonb       NOT NULL DEFAULT '[]'::jsonb,
  final_rows          integer     NOT NULL DEFAULT 0,
  attempt             integer     NOT NULL DEFAULT 1,
  execution_id        text,
  workflow_id         text,
  retry_window_open   boolean,
  notes               text,
  meta                jsonb       NOT NULL DEFAULT '{}'::jsonb,
  observed_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lineup_sync_runs_fixture
  ON public.lineup_sync_runs (fixture_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_lineup_sync_runs_status
  ON public.lineup_sync_runs (status, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_lineup_sync_runs_observed
  ON public.lineup_sync_runs (observed_at DESC);

COMMENT ON TABLE public.lineup_sync_runs IS
  'Una riga per esecuzione di Lineup_single_fixture_child. status: complete | '
  'partial_retry_needed | refused_empty_payload | refused_unresolvable_payload | '
  'db_error | unknown_status.';
COMMENT ON COLUMN public.lineup_sync_runs.attempt IS
  'Numero di tentativi per lo stesso fixture nelle 3 ore precedenti, calcolato '
  'dalla tabella stessa: n8n non espone il contatore di retry al sotto-workflow.';
COMMENT ON COLUMN public.lineup_sync_runs.retry_window_open IS
  'true se il fixture e'' ancora dentro la finestra di polling di '
  'Lineup_every_minutes_parent (date BETWEEN now()+15min AND now()+120min), '
  'cioe'' se un retry automatico avverra'' ancora. false = stop condition '
  'raggiunta, nessun ulteriore tentativo pre-match.';;
