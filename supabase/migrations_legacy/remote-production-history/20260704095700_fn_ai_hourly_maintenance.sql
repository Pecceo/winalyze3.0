-- Manutenzione AI oraria (chiamata dal nodo n8n dell'Orchestrator, non c'e' pg_cron):
-- 1) ritira pick stale; 2) una volta a settimana ricostruisce e attiva la calibrazione
-- (solo se la nuova run ha copertura sana); 3) rinfresca le metriche misurate della whitelist.
create or replace function public.fn_ai_hourly_maintenance()
returns jsonb
language plpgsql
as $function$
declare
  v_retired int;
  v_calib jsonb := null;
  v_active_age interval;
  v_last_run_age interval;
  v_rebuild jsonb;
  v_new_run bigint;
  v_buckets int;
  v_wl int := 0;
begin
  v_retired := public.fn_retire_stale_prediction_ai(3);

  select now() - coalesce(activated_at, created_at) into v_active_age
    from public.prediction_calibration_runs
   where raw_model_version = 'ai_v1' and status = 'active'
   order by coalesce(activated_at, created_at) desc
   limit 1;

  select now() - created_at into v_last_run_age
    from public.prediction_calibration_runs
   where raw_model_version = 'ai_v1'
   order by created_at desc
   limit 1;

  -- rebuild settimanale; la seconda condizione evita retry orari se una run recente non e' attivabile
  if (v_active_age is null or v_active_age > interval '7 days')
     and (v_last_run_age is null or v_last_run_age > interval '6 days') then

    v_rebuild := public.fn_rebuild_calibration_run('ai_v1', 365, 80, 0.10);
    v_new_run := (v_rebuild->>'run_id')::bigint;

    select count(*) into v_buckets
      from public.prediction_calibration_buckets
     where calibration_run_id = v_new_run;

    if v_buckets >= 100 then
      v_calib := public.fn_activate_calibration_run(v_new_run) || jsonb_build_object('buckets', v_buckets);
    else
      v_calib := jsonb_build_object('staged_run', v_new_run, 'buckets', v_buckets, 'activated', false);
    end if;
  end if;

  -- metriche misurate (ultimi 60 giorni) sulla whitelist: solo informative, lo status resta manuale
  update public.market_whitelist w
     set measured_roi = r.roi,
         measured_n   = r.n_settled::int,
         updated_at   = now()
    from public.fn_ai_market_report(60, 'ai_v1') r
   where r.market_key = w.market_key;
  get diagnostics v_wl = row_count;

  return jsonb_build_object(
    'retired', v_retired,
    'calibration', v_calib,
    'whitelist_rows_refreshed', v_wl
  );
end;
$function$;;
