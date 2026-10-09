-- v2 della manutenzione: il rebuild settimanale attiva la nuova run SOLO se
-- (a) ha copertura sana (>=100 bucket) e
-- (b) il suo Brier sulle emissioni settled degli ultimi 21 giorni non peggiora
--     rispetto alla run attiva (tolleranza 0.0005), valutato con fn_eval_calibration_run.
-- Altrimenti resta 'staged' con l'esito scritto nelle notes (audit trail).
-- Se il campione di valutazione e' troppo piccolo (<300) si attiva comunque:
-- il controllo bucket ha gia' escluso run degeneri e piu' dati storici vincono.
create or replace function public.fn_ai_hourly_maintenance()
returns jsonb
language plpgsql
as $function$
declare
  v_retired int;
  v_calib jsonb := null;
  v_active_run bigint;
  v_active_age interval;
  v_last_run_age interval;
  v_rebuild jsonb;
  v_new_run bigint;
  v_buckets int;
  v_eval_new record;
  v_eval_act record;
  v_wl int := 0;
begin
  v_retired := public.fn_retire_stale_prediction_ai(3);

  select id, now() - coalesce(activated_at, created_at)
    into v_active_run, v_active_age
    from public.prediction_calibration_runs
   where raw_model_version = 'ai_v1' and status = 'active'
   order by coalesce(activated_at, created_at) desc
   limit 1;

  select now() - created_at into v_last_run_age
    from public.prediction_calibration_runs
   where raw_model_version = 'ai_v1'
   order by created_at desc
   limit 1;

  if (v_active_age is null or v_active_age > interval '7 days')
     and (v_last_run_age is null or v_last_run_age > interval '6 days') then

    v_rebuild := public.fn_rebuild_calibration_run('ai_v1', 365, 80, 0.10);
    v_new_run := (v_rebuild->>'run_id')::bigint;

    select count(*) into v_buckets
      from public.prediction_calibration_buckets
     where calibration_run_id = v_new_run;

    if v_buckets < 100 then
      v_calib := jsonb_build_object('staged_run', v_new_run, 'buckets', v_buckets,
                                    'activated', false, 'reason', 'too_few_buckets');
    elsif v_active_run is null then
      v_calib := public.fn_activate_calibration_run(v_new_run)
                 || jsonb_build_object('buckets', v_buckets, 'reason', 'no_active_run');
    else
      select * into v_eval_new from public.fn_eval_calibration_run(v_new_run, 21, 'ai_v1');
      select * into v_eval_act from public.fn_eval_calibration_run(v_active_run, 21, 'ai_v1');

      if coalesce(v_eval_new.n, 0) < 300 then
        v_calib := public.fn_activate_calibration_run(v_new_run)
                   || jsonb_build_object('buckets', v_buckets, 'reason', 'eval_sample_too_small',
                                         'eval_n', coalesce(v_eval_new.n, 0));
      elsif v_eval_new.brier_cal <= v_eval_act.brier_cal + 0.0005 then
        v_calib := public.fn_activate_calibration_run(v_new_run)
                   || jsonb_build_object('buckets', v_buckets, 'reason', 'quality_gate_passed',
                                         'brier_new', v_eval_new.brier_cal,
                                         'brier_active', v_eval_act.brier_cal,
                                         'eval_n', v_eval_new.n);
      else
        v_calib := jsonb_build_object('staged_run', v_new_run, 'buckets', v_buckets,
                                      'activated', false, 'reason', 'quality_gate_failed',
                                      'brier_new', v_eval_new.brier_cal,
                                      'brier_active', v_eval_act.brier_cal,
                                      'eval_n', v_eval_new.n);
      end if;

      update public.prediction_calibration_runs
         set notes = coalesce(notes, '') || ' | quality_gate: ' || (v_calib->>'reason')
                     || ' brier_new=' || coalesce(v_eval_new.brier_cal::text, 'n/a')
                     || ' brier_active=' || coalesce(v_eval_act.brier_cal::text, 'n/a')
                     || ' eval_n=' || coalesce(v_eval_new.n::text, '0')
       where id = v_new_run;
    end if;
  end if;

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
