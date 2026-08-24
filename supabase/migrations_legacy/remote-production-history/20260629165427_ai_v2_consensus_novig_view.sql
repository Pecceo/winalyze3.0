CREATE OR REPLACE VIEW public.vw_market_consensus_novig AS
WITH base AS (
  SELECT po.fixture_id, po.market_id,
         coalesce(po.total, -999)    AS total_k,
         coalesce(po.handicap, -999) AS handicap_k,
         lower(btrim(po.label))      AS sel,
         po.bookmaker_id,
         po.value                    AS odd
  FROM public.premium_odds po
  WHERE coalesce(po.stopped,false) = false
    AND po.value > 1.01
),
consensus AS (
  SELECT fixture_id, market_id, total_k, handicap_k, sel,
         count(*)                                                       AS n_quotes,
         count(DISTINCT bookmaker_id)                                   AS n_books,
         (percentile_cont(0.5) WITHIN GROUP (ORDER BY odd))::numeric    AS median_odd,
         avg(odd)::numeric                                              AS avg_odd,
         max(odd)::numeric                                              AS best_odd
  FROM base
  GROUP BY 1,2,3,4,5
),
line AS (
  SELECT fixture_id, market_id, total_k, handicap_k,
         sum(1.0/median_odd) AS inv_sum,
         count(*)            AS n_sel
  FROM consensus
  GROUP BY 1,2,3,4
)
SELECT
  c.fixture_id, c.market_id,
  nullif(c.total_k,-999)    AS total,
  nullif(c.handicap_k,-999) AS handicap,
  c.sel                     AS selection_raw,
  c.n_books, c.n_quotes,
  round(c.median_odd,3)     AS median_odd,
  round(c.best_odd,3)       AS best_odd,
  l.n_sel,
  (CASE WHEN c.market_id IN (2,47,48) THEN 2 ELSE 1 END) AS target_sum,
  round(l.inv_sum / (CASE WHEN c.market_id IN (2,47,48) THEN 2 ELSE 1 END), 4) AS overround,
  round(((1.0/c.median_odd) / l.inv_sum) * (CASE WHEN c.market_id IN (2,47,48) THEN 2 ELSE 1 END), 5) AS consensus_prob_novig
FROM consensus c
JOIN line l USING (fixture_id, market_id, total_k, handicap_k)
WHERE l.n_sel >= 2;

COMMENT ON VIEW public.vw_market_consensus_novig IS
  'Probabilita no-vig di consenso (mediana multi-book) per selezione. Baseline sharp per edge reale. Solo pre-match.';;
