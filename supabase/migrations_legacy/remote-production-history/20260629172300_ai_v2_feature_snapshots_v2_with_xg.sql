DROP TABLE IF EXISTS public.feature_snapshots;

CREATE TABLE public.feature_snapshots AS
SELECT g.*, now() AS captured_at
FROM public.get_fixture_value_context_v2(1) g
WITH NO DATA;

ALTER TABLE public.feature_snapshots ADD PRIMARY KEY (fixture_id);
ALTER TABLE public.feature_snapshots ALTER COLUMN captured_at SET DEFAULT now();
ALTER TABLE public.feature_snapshots ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.feature_snapshots IS
  'Stato pre-partita congelato (get_fixture_value_context_v2, include xG). Una riga per fixture. Base per backtest senza leakage.';

CREATE OR REPLACE FUNCTION public.fn_capture_feature_snapshots(p_horizon interval DEFAULT '5 days')
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v_count int;
BEGIN
  INSERT INTO public.feature_snapshots
  SELECT g.*, now()
  FROM public.fixtures f
  CROSS JOIN LATERAL public.get_fixture_value_context_v2(f.id) g
  WHERE f.date BETWEEN now() - interval '2 hours' AND now() + p_horizon
    AND upper(coalesce(f.status,'')) NOT IN ('FT','AET','PEN','AWD','WO')
    AND NOT EXISTS (SELECT 1 FROM public.feature_snapshots s WHERE s.fixture_id = f.id);
  GET DIAGNOSTICS v_count = row_count;
  RETURN v_count;
END; $$;;
