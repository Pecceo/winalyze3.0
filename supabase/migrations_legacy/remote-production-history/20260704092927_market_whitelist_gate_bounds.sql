-- Gate CLV per mercato: soglie minime di edge e range quota giocabile.
-- Applicate dal trigger prediction_ai_set_playable (v2). Default prudenti.
alter table public.market_whitelist
  add column if not exists min_edge numeric not null default 0.03,
  add column if not exists min_odd  numeric not null default 1.30,
  add column if not exists max_odd  numeric not null default 5.00;

comment on column public.market_whitelist.min_edge is 'Edge minimo (prob_finale - prob_implicita) perché una pick sia playable su questo mercato';
comment on column public.market_whitelist.min_odd  is 'Quota minima giocabile';
comment on column public.market_whitelist.max_odd  is 'Quota massima giocabile (taglia il longshot bias: ROI -12.4% su quota>=5 misurato 2026-07-04)';

-- Tuning per i mercati attivi, basato sull'audit 2026-07-04
update public.market_whitelist set min_edge=0.03, min_odd=1.40, max_odd=4.00, updated_at=now()
 where market_key='GOALS_OVER_UNDER';
update public.market_whitelist set min_edge=0.03, min_odd=1.25, max_odd=3.50, updated_at=now()
 where market_key='DOUBLE_CHANCE';

-- Retrocessione GOALS_OU_1H: ROI -5.9% su 3318 pick qualificanti, edge medio dichiarato 16.4%
-- (irrealistico => lambda primo tempo sistematicamente sbagliati). Torna active solo con CLV>0 su N>=300.
update public.market_whitelist
   set status='paper',
       reason='Demoted 2026-07-04 (audit): ROI -5.9% su n=3318, edge dichiarato ~16% irrealistico; lambda 1H da ricalibrare. Promozione solo con CLV medio > 0 su N>=300.',
       updated_at=now()
 where market_key='GOALS_OU_1H';;
