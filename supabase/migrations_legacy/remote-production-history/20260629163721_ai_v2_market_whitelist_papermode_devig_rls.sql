-- ============================================================
-- AI v2 - Blocco "Ora": paper-mode whitelist + de-vig helpers + RLS fix
-- Tutto ADDITIVO e reversibile. Nessun DROP, nessuna modifica distruttiva.
-- ============================================================

-- 1) FIX SICUREZZA: blocca la tabella di backup esposta (RLS disabilitato).
--    Tabella vuota: abilitare RLS senza policy la rende accessibile solo a service_role.
ALTER TABLE public.prediction_calibration_buckets_backup_20260411 ENABLE ROW LEVEL SECURITY;

-- 2) WHITELIST MERCATI (guida data-driven dello stato di un mercato)
CREATE TABLE IF NOT EXISTS public.market_whitelist (
  market_key   text PRIMARY KEY,
  status       text NOT NULL DEFAULT 'paper'
                 CHECK (status IN ('active','paper','banned')),
  reason       text,
  measured_roi numeric,
  measured_n   integer,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.market_whitelist IS
  'Stato operativo per market_key. active=giocabile; paper=calcolato/salvato ma non giocabile; banned=da non generare. Default paper (selettivo).';

-- Seed basato sul ROI reale misurato (prediction_ai, bet regolate).
INSERT INTO public.market_whitelist (market_key, status, reason, measured_roi, measured_n) VALUES
  ('GOALS_OVER_UNDER',   'active', 'Poisson strutturalmente valido; ROI +4.7% su 285 bet',        0.0466, 285),
  ('DOUBLE_CHANCE',      'active', 'ROI +2.5%; mercato robusto',                                   0.0254, 50),
  ('GOALS_OU_1H',        'active', 'Poisson valido; ROI ~neutro (-1.4%), tieni in osservazione',  -0.0139, 88),
  ('BTTS',               'paper',  'ROI -4.4% small sample; promuovere dopo Dixon-Coles',         -0.0442, 52),
  ('BTTS_1H',            'paper',  'ROI +8.2% ma odd 1.23 vig-sensitive; verificare',              0.0820, 69),
  ('BTTS_2H',            'paper',  'ROI -0.6% marginale',                                          -0.0060, 50),
  ('DOUBLE_CHANCE_2H',   'paper',  'ROI -9.2%',                                                    -0.0923, 71),
  ('DRAW_NO_BET',        'paper',  'ROI +33% ma n=47 alta varianza; promuovere dopo Dixon-Coles',  0.3311, 47),
  ('FULLTIME_RESULT',    'paper',  '1X2: modello senza Dixon-Coles sottostima X; +26% su n=94',    0.2646, 94),
  ('WIN_TO_NIL',         'paper',  'ROI +12.5% ma odd alta, fragile',                              0.1248, 54),
  ('RESULT_TOTAL_GOALS', 'paper',  'ROI +6.8% illusorio (odd ~9.8, combinatorio)',                 0.0680, 601),
  ('AWAY_TEAM_TO_SCORE', 'paper',  'ROI -10.4%; nessun edge dimostrato',                          -0.1035, 49),
  ('HOME_TEAM_TO_SCORE', 'paper',  'ROI -30.1%; tossico',                                         -0.3012, 43),
  ('TEAM_CLEAN_SHEET',   'paper',  'ROI -22.9%; tossico',                                         -0.2289, 75),
  ('ODD_EVEN_1H',        'paper',  'ROI -16.8%; mercato senza edge strutturale',                  -0.1677, 83),
  ('HALF_TIME_RESULT',   'paper',  'ROI -46.6% su n=14',                                          -0.4657, 14),
  ('HALF_TIME_FULL_TIME','paper',  'ROI -39.4%; combinatorio da meta-tempi indipendenti, rotto',  -0.3941, 222),
  -- mercati producibili dal modello ma non ancora osservati: default paper esplicito
  ('SECOND_HALF_RESULT', 'paper',  'non osservato',                                                NULL, NULL),
  ('DOUBLE_CHANCE_1H',   'paper',  'non osservato',                                                NULL, NULL),
  ('DRAW_NO_BET_1H',     'paper',  'non osservato',                                                NULL, NULL),
  ('DRAW_NO_BET_2H',     'paper',  'non osservato',                                                NULL, NULL),
  ('ODD_EVEN',           'paper',  'parita: nessun edge strutturale',                              NULL, NULL),
  ('ODD_EVEN_2H',        'paper',  'parita: nessun edge strutturale',                              NULL, NULL),
  ('HOME_TEAM_GOALS',    'paper',  'team totals: Poisson valido, in osservazione',                 NULL, NULL),
  ('AWAY_TEAM_GOALS',    'paper',  'team totals: Poisson valido, in osservazione',                 NULL, NULL)
ON CONFLICT (market_key) DO NOTHING;

-- 3) COLONNE DI STATO su prediction_ai (additive)
ALTER TABLE public.prediction_ai ADD COLUMN IF NOT EXISTS market_status text;
ALTER TABLE public.prediction_ai ADD COLUMN IF NOT EXISTS is_playable   boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.prediction_ai.is_playable IS
  'true solo se il mercato e in whitelist status=active. paper/banned => false (calcolato ma non giocabile).';

-- 4) TRIGGER dedicato (NON tocca prediction_ai_fill_fields esistente)
CREATE OR REPLACE FUNCTION public.prediction_ai_set_playable()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
declare
  v_status text;
begin
  select w.status into v_status
  from public.market_whitelist w
  where w.market_key = new.market_key;

  v_status := coalesce(v_status, 'paper');  -- default selettivo: ignoto => non giocabile

  new.market_status := v_status;
  new.is_playable := (v_status = 'active');
  return new;
end;
$fn$;

DROP TRIGGER IF EXISTS trg_prediction_ai_set_playable ON public.prediction_ai;
CREATE TRIGGER trg_prediction_ai_set_playable
  BEFORE INSERT OR UPDATE ON public.prediction_ai
  FOR EACH ROW EXECUTE FUNCTION public.prediction_ai_set_playable();

-- 5) BACKFILL righe esistenti
UPDATE public.prediction_ai p
SET market_status = coalesce(w.status, 'paper'),
    is_playable   = (coalesce(w.status, 'paper') = 'active')
FROM (select market_key, status from public.market_whitelist) w
WHERE w.market_key = p.market_key;

UPDATE public.prediction_ai
SET market_status = 'paper', is_playable = false
WHERE market_status IS NULL;

-- 6) VISTA consumer: solo value bet realmente giocabili
CREATE OR REPLACE VIEW public.vw_value_bets_playable AS
SELECT *
FROM public.prediction_ai
WHERE is_playable = true
  AND coalesce(expected_value, 0) > 0
  AND coalesce(calibration_applied, false) = true;

-- 7) HELPER DE-VIG (per analisi/backfill; la stessa logica andra' replicata in n8n)
--    Proportional de-vig: rimuove l'overround normalizzando le implied di un mercato.
CREATE OR REPLACE FUNCTION public.devig_proportional(p_odds numeric[])
RETURNS numeric[]
LANGUAGE plpgsql IMMUTABLE
AS $fn$
declare
  s numeric := 0;
  o numeric;
  res numeric[] := '{}';
begin
  foreach o in array p_odds loop
    if o is null or o <= 1 then return null; end if;
    s := s + 1.0/o;
  end loop;
  if s <= 0 then return null; end if;
  foreach o in array p_odds loop
    res := array_append(res, (1.0/o)/s);
  end loop;
  return res;  -- somma = 1 (overround rimosso)
end;
$fn$;

COMMENT ON FUNCTION public.devig_proportional(numeric[]) IS
  'Probabilita no-vig (proportional). Input: array quote decimali di un mercato. Output: probabilita normalizzate (sum=1).';
;
