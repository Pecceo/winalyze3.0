-- Snapshot "as-of" delle feature pre-partita: abilita il backtest senza leakage.
-- Le tabelle team_*_stats vengono sovrascritte dal trigger sui risultati: senza snapshot
-- il backtest storico e' impossibile. Qui congeliamo lo stato pre-match per ogni fixture.

CREATE TABLE IF NOT EXISTS public.feature_snapshots AS
SELECT g.*, now() AS captured_at
FROM public.get_fixture_value_context(1) g
WITH NO DATA;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conrelid='public.feature_snapshots'::regclass AND contype='p'
  ) THEN
    ALTER TABLE public.feature_snapshots ADD PRIMARY KEY (fixture_id);
  END IF;
END$$;

ALTER TABLE public.feature_snapshots ALTER COLUMN captured_at SET DEFAULT now();
ALTER TABLE public.feature_snapshots ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.feature_snapshots IS
  'Stato pre-partita congelato (get_fixture_value_context) per ogni fixture. Una riga per fixture (prima cattura). Base per backtest senza leakage.';

-- Cattura: solo fixture imminenti non ancora giocate e non gia snapshottate.
CREATE OR REPLACE FUNCTION public.fn_capture_feature_snapshots(p_horizon interval DEFAULT '5 days')
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v_count int;
BEGIN
  INSERT INTO public.feature_snapshots
  SELECT g.*, now()
  FROM public.fixtures f
  CROSS JOIN LATERAL public.get_fixture_value_context(f.id) g
  WHERE f.date BETWEEN now() - interval '2 hours' AND now() + p_horizon
    AND upper(coalesce(f.status,'')) NOT IN ('FT','AET','PEN','AWD','WO')
    AND NOT EXISTS (SELECT 1 FROM public.feature_snapshots s WHERE s.fixture_id = f.id);
  GET DIAGNOSTICS v_count = row_count;
  RETURN v_count;
END; $$;

COMMENT ON FUNCTION public.fn_capture_feature_snapshots(interval) IS
  'Inserisce snapshot pre-match per le fixture nella finestra (now-2h .. now+horizon) senza snapshot. Schedulare ~ogni ora.';;
