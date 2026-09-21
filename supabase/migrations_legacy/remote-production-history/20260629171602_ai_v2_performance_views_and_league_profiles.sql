-- ===== MISURABILITA': performance forward (emissions+settlements) =====
CREATE OR REPLACE VIEW public.vw_model_performance AS
SELECT
  e.market_key,
  e.calibration_applied,
  count(*) FILTER (WHERE s.outcome IN ('win','loss','void')) AS n_settled,
  sum((s.outcome='win')::int)                                AS wins,
  round(avg((s.outcome='win')::int) FILTER (WHERE s.outcome IN ('win','loss')),4) AS hit_rate,
  round(sum(s.profit_per_unit) / nullif(count(*) FILTER (WHERE s.outcome IN ('win','loss','void')),0),4) AS roi,
  round(avg(e.clv_implied_prob_rel_pct) FILTER (WHERE e.clv_implied_prob_rel_pct IS NOT NULL),4) AS avg_clv_rel_pct
FROM public.prediction_emissions e
JOIN public.prediction_settlements s ON s.emission_id = e.id
GROUP BY 1,2;

COMMENT ON VIEW public.vw_model_performance IS
  'Performance forward per mercato e stato calibrazione: hit-rate, ROI, CLV. Fonte di verita per la misurabilita.';

-- Performance delle bet realmente giocabili
CREATE OR REPLACE VIEW public.vw_playable_performance AS
SELECT
  market_key, market_status, is_playable,
  count(*) FILTER (WHERE is_winning IS NOT NULL) AS n_settled,
  sum((is_winning='win')::int)                   AS wins,
  round(sum(CASE WHEN is_winning='win' THEN odd-1 WHEN is_winning='loss' THEN -1 ELSE 0 END)
        / nullif(count(*) FILTER (WHERE is_winning IS NOT NULL),0),4) AS roi
FROM public.prediction_ai
GROUP BY 1,2,3;

-- ===== PROFILI LEGA x MERCATO (controllo rischio per lega) =====
CREATE TABLE IF NOT EXISTS public.league_market_profiles (
  league_id        integer NOT NULL,
  market_key       text    NOT NULL,
  status           text    NOT NULL DEFAULT 'active' CHECK (status IN ('active','paper','banned')),
  stake_multiplier numeric NOT NULL DEFAULT 1.0,
  measured_roi     numeric,
  measured_n       integer,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (league_id, market_key)
);
ALTER TABLE public.league_market_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY lmp_read_auth ON public.league_market_profiles FOR SELECT TO authenticated USING (true);

COMMENT ON TABLE public.league_market_profiles IS
  'Stato/stake per (lega,mercato). Default active/1.0 (no overfit su campioni piccoli). Bannare/paper una lega-mercato la esclude dal playable.';

-- Seed di riferimento (status tutti active per non overfittare; roi/n solo informativi)
INSERT INTO public.league_market_profiles (league_id, market_key, status, stake_multiplier, measured_roi, measured_n)
SELECT league_id, market_key, 'active', 1.0,
       round(sum(CASE WHEN is_winning='win' THEN odd-1 WHEN is_winning='loss' THEN -1 ELSE 0 END)
             / nullif(count(*) FILTER (WHERE is_winning IS NOT NULL),0),4),
       count(*) FILTER (WHERE is_winning IS NOT NULL)
FROM public.prediction_ai
WHERE league_id IS NOT NULL AND market_key IS NOT NULL
GROUP BY league_id, market_key
ON CONFLICT (league_id, market_key) DO NOTHING;

-- ===== Integra la lega nel calcolo di is_playable (trigger gia esistente) =====
CREATE OR REPLACE FUNCTION public.prediction_ai_set_playable()
RETURNS trigger LANGUAGE plpgsql AS $fn$
DECLARE
  v_mkt_status text;
  v_lg_status  text;
BEGIN
  SELECT status INTO v_mkt_status FROM public.market_whitelist WHERE market_key = new.market_key;
  v_mkt_status := coalesce(v_mkt_status, 'paper');

  SELECT status INTO v_lg_status
  FROM public.league_market_profiles
  WHERE league_id = new.league_id AND market_key = new.market_key;
  v_lg_status := coalesce(v_lg_status, 'active');  -- lega non profilata => nessun blocco

  new.market_status := v_mkt_status;
  new.is_playable := (v_mkt_status = 'active') AND (v_lg_status = 'active');
  RETURN new;
END;
$fn$;

-- Backfill coerente
UPDATE public.prediction_ai p
SET is_playable = (coalesce(w.status,'paper')='active')
                  AND (coalesce(lp.status,'active')='active'),
    market_status = coalesce(w.status,'paper')
FROM (SELECT market_key, status FROM public.market_whitelist) w
LEFT JOIN public.league_market_profiles lp ON false  -- placeholder, sostituito sotto
WHERE w.market_key = p.market_key AND false;;
