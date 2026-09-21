-- Ritira le pick di prediction_ai per fixture FUTURE non rinfrescate da p_hours.
-- prediction_ai è la vetrina delle value bet correnti: se il flusso non le riconferma
-- (odds cambiate, pick non più qualificante, pipeline ferma) non devono restare esposte.
-- Lo storico resta in prediction_emissions. I link calibrazione cadono in CASCADE;
-- prediction_ai_sniper viene sganciato (nessuna FK, si annulla il riferimento).
create or replace function public.fn_retire_stale_prediction_ai(p_hours integer default 3)
returns integer
language plpgsql
as $function$
declare
  v_count integer;
begin
  with doomed as (
    select p.id
      from public.prediction_ai p
      join public.fixtures f on f.id = p.fixture_id
     where f.date > now()
       and p.updated_at < now() - make_interval(hours => p_hours)
  ),
  unlink_sniper as (
    update public.prediction_ai_sniper s
       set prediction_ai_id = null
     where s.prediction_ai_id in (select id from doomed)
  )
  delete from public.prediction_ai p
   using doomed d
   where p.id = d.id;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

-- Report performance per mercato sulle pick qualificanti (edge>0, EV>0, calibrate).
-- Metrica di governance whitelist: promozione a active solo con avg_clv_pct > 0 su n_clv >= 300.
create or replace function public.fn_ai_market_report(p_days integer default 60, p_model text default 'ai_v1')
returns table(
  market_key text,
  n_settled bigint,
  win_rate numeric,
  avg_odd numeric,
  roi numeric,
  avg_clv_pct numeric,
  n_clv bigint,
  brier numeric,
  avg_edge numeric
)
language sql
stable
as $function$
  select e.market_key,
         count(*) as n_settled,
         round((count(*) filter (where s.outcome='win'))::numeric / nullif(count(*),0), 4) as win_rate,
         round(avg(e.odds_decimal)::numeric, 3) as avg_odd,
         round(avg(s.profit_per_unit)::numeric, 4) as roi,
         round((avg(e.clv_odds_pct) filter (where e.odds_closing is not null))::numeric, 4) as avg_clv_pct,
         count(*) filter (where e.odds_closing is not null) as n_clv,
         round(avg(power(coalesce(e.prob, e.prob_raw) - (case when s.outcome='win' then 1 else 0 end), 2))::numeric, 4) as brier,
         round(avg(e.edge)::numeric, 4) as avg_edge
    from public.prediction_emissions e
    join public.prediction_settlements s on s.emission_id = e.id
   where s.outcome in ('win','loss')
     and e.raw_model_version = p_model
     and e.edge > 0 and e.expected_value > 0
     and coalesce(e.calibration_applied, false)
     and e.emitted_at >= now() - make_interval(days => p_days)
   group by e.market_key
   order by n_settled desc;
$function$;;
