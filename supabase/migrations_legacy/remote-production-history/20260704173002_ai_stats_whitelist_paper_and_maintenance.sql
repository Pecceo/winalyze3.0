-- Governance esplicita: tutti i mercati stats partono in 'paper'
-- (il trigger prediction_ai_set_playable li tiene comunque non giocabili se assenti,
--  ma la riga esplicita rende auditabile la decisione e fissa soglie/range quota).
insert into public.market_whitelist (market_key, status, reason, min_edge, min_odd, max_odd, updated_at)
values
  ('MATCH_CORNERS',          'paper', 'AI Stats v2: bootstrap paper fino a CLV check post 2026-08', 0.045, 1.50, 3.75, now()),
  ('CORNERS_1X2',            'paper', 'AI Stats v2: modello 3-way overconfident (51.8% vs 33.6% shadow); rivalutare', 0.045, 1.50, 3.75, now()),
  ('MATCH_CARDS',            'paper', 'AI Stats v2: campione piccolo + fix definizione cartellini appena applicato', 0.045, 1.50, 3.75, now()),
  ('MATCH_SHOTS',            'paper', 'AI Stats v2: bootstrap paper', 0.045, 1.50, 3.75, now()),
  ('MATCH_SHOTS_ON_TARGET',  'paper', 'AI Stats v2: bootstrap paper', 0.045, 1.50, 3.75, now()),
  ('MATCH_TACKLES',          'paper', 'AI Stats v2: overdispersion alta (VMR 4.2), NB obbligatoria', 0.045, 1.50, 3.75, now()),
  ('MATCH_OFFSIDES',         'paper', 'AI Stats v2: bootstrap paper', 0.045, 1.50, 3.75, now()),
  ('BOTH_TEAMS_CARD',        'paper', 'AI Stats v2: bootstrap paper', 0.045, 1.50, 3.75, now()),
  ('BOTH_TEAMS_2PLUS_CARDS', 'paper', 'AI Stats v2: bootstrap paper', 0.045, 1.50, 3.75, now()),
  ('PLAYER_SHOTS',           'paper', 'AI Stats: edge anti-segnale su shadow maggio; blocco hard nel gate', 0.045, 1.50, 4.25, now()),
  ('PLAYER_SHOTS_ON_TARGET', 'paper', 'AI Stats: edge anti-segnale su shadow maggio; blocco hard nel gate', 0.045, 1.50, 4.25, now()),
  ('PLAYER_TACKLES',         'paper', 'AI Stats: edge anti-segnale su shadow maggio; blocco hard nel gate', 0.045, 1.50, 4.25, now()),
  ('PLAYER_FOULS_COMMITTED', 'paper', 'AI Stats: edge anti-segnale su shadow maggio; blocco hard nel gate', 0.045, 1.50, 4.25, now()),
  ('PLAYER_FOULS_DRAWN',     'paper', 'AI Stats: edge anti-segnale su shadow maggio; blocco hard nel gate', 0.045, 1.50, 4.25, now())
on conflict (market_key) do nothing;

-- Manutenzione giornaliera AI Stats: refresh medie di lega +
-- autocalibrazione ai_stats_v2 quando ci sono abbastanza settled nuovi.
create or replace function public.fn_ai_stats_daily_maintenance()
returns jsonb
language plpgsql
as $$
declare
  v_avg jsonb;
  v_cal jsonb := null;
  v_active_at timestamptz;
  v_new_settled integer := 0;
begin
  v_avg := public.refresh_ai_stats_league_averages();

  select activated_at into v_active_at
  from public.prediction_calibration_runs
  where raw_model_version = 'ai_stats_v2' and status = 'active'
  order by activated_at desc nulls last, created_at desc
  limit 1;

  select count(*) into v_new_settled
  from public.prediction_emissions
  where raw_model_version = 'ai_stats_v2'
    and settlement_status in ('win','loss')
    and coalesce(settled_at, last_updated) > coalesce(v_active_at, '-infinity'::timestamptz);

  -- Rebuild solo quando ci sono >= 400 settled nuovi dal run attivo (o dal nulla).
  if v_new_settled >= 400 then
    v_cal := public.rebuild_prediction_calibration_buckets_for_model_v3(
      'ai_stats_v2',  -- modello
      80,             -- min sample per bucket
      0.10,           -- ampiezza bucket
      120,            -- lookback giorni (solo dati recenti/nuova stagione)
      150,            -- min sample bucket default
      true,           -- archivia run precedente
      250,            -- full reliability sample
      5               -- min wins/losses per bucket
    );
  end if;

  return jsonb_build_object(
    'league_averages', v_avg,
    'new_settled_since_active_run', v_new_settled,
    'calibration_rebuild', v_cal
  );
end;
$$;;
