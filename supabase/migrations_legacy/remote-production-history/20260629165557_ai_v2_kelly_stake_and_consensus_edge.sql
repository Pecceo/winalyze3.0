-- ========== STAKE: Kelly frazionario ==========
CREATE OR REPLACE FUNCTION public.fn_kelly_fraction(
  p numeric, odd numeric, frac numeric DEFAULT 0.25, cap numeric DEFAULT 0.02
) RETURNS numeric LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p IS NULL OR odd IS NULL OR odd <= 1 OR p <= 0 OR p >= 1 THEN 0
    ELSE greatest(0, least(cap, frac * ((p*(odd-1) - (1-p)) / (odd-1))))
  END;
$$;
COMMENT ON FUNCTION public.fn_kelly_fraction(numeric,numeric,numeric,numeric) IS
  'Frazione di bankroll consigliata: 1/4 Kelly su prob calibrata, cap 2%, floor 0. f*=(p*odd-1)/(odd-1).';

-- Vista: value bet giocabili con stake suggerito
CREATE OR REPLACE VIEW public.vw_value_bets_staked AS
SELECT
  v.*,
  coalesce(v.model_probability_cal, v.model_probability_raw) AS prob_used,
  public.fn_kelly_fraction(coalesce(v.model_probability_cal, v.model_probability_raw), v.odd) AS stake_fraction
FROM public.vw_value_bets_playable v;

-- ========== EDGE vs CONSENSO SHARP (forward / live) ==========
CREATE OR REPLACE VIEW public.vw_value_bets_vs_consensus AS
SELECT
  v.id, v.fixture_id, v.market_key, v.market_id, v.selection_key,
  v.total, v.handicap, v.odd,
  coalesce(v.model_probability_cal, v.model_probability_raw) AS model_prob,
  v.edge AS edge_vs_book,
  c.n_books, c.median_odd AS consensus_median_odd, c.best_odd AS consensus_best_odd,
  c.consensus_prob_novig,
  (coalesce(v.model_probability_cal, v.model_probability_raw) - c.consensus_prob_novig) AS edge_vs_consensus
FROM public.vw_value_bets_playable v
JOIN public.vw_market_consensus_novig c
  ON c.fixture_id = v.fixture_id
 AND c.market_id  = v.market_id
 AND coalesce(c.total,-999)    = coalesce(v.total,-999)
 AND coalesce(c.handicap,-999) = coalesce(v.handicap,-999)
 AND c.selection_raw = v.selection_key;

COMMENT ON VIEW public.vw_value_bets_vs_consensus IS
  'Value bet giocabili confrontate col consenso no-vig multi-book. edge_vs_consensus = edge sharp reale (solo pre-match).';;
