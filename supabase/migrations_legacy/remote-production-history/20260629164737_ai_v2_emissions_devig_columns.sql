-- Campi de-vig persistiti dalle emissioni (additive). upsert_jsonb_rows li popolera' in automatico.
ALTER TABLE public.prediction_emissions ADD COLUMN IF NOT EXISTS edge_novig        numeric;
ALTER TABLE public.prediction_emissions ADD COLUMN IF NOT EXISTS fair_prob_novig   numeric;
ALTER TABLE public.prediction_emissions ADD COLUMN IF NOT EXISTS market_overround  numeric;

COMMENT ON COLUMN public.prediction_emissions.edge_novig IS
  'Edge onesto = model_prob - probabilita di mercato no-vig (consenso del bundle). Da validare prima di usarlo come gate.';;
