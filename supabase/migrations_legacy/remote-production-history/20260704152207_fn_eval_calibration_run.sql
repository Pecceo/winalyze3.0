-- Valuta la qualità di una run di calibrazione applicandola alle emissioni settled recenti,
-- replicando ESATTAMENTE la logica del nodo "Apply Calibration To Single Pick" del workflow:
-- scope specific/market_fallback (no market_default), guardie su sample/wins/losses/distanza
-- dal centro bucket, shift in logit pesato per reliability, movimento cappato (0.06/0.04).
-- Usata dal quality gate della manutenzione: una nuova run si attiva solo se il suo Brier
-- non peggiora rispetto alla run attiva sullo stesso periodo di valutazione.
create or replace function public.fn_eval_calibration_run(
  p_run_id bigint,
  p_days integer default 21,
  p_model text default 'ai_v1'
)
returns table(
  run_id bigint,
  n bigint,
  applied_n bigint,
  brier_cal numeric,
  brier_raw numeric
)
language sql
stable
as $function$
with eval_set as (
  select e.id,
         greatest(0.01, least(0.99, e.prob_raw))::float8 as p_raw,
         e.market_key,
         e.selection_key,
         (e.settlement_status = 'win')::int as won
  from public.prediction_emissions e
  where e.raw_model_version = p_model
    and e.settlement_status in ('win','loss')
    and e.prob_raw is not null
    and e.settled_at >= now() - make_interval(days => p_days)
),
calibrated as (
  select ev.won, ev.p_raw,
         case when b.ok then b.p_cal else ev.p_raw end as p_final,
         coalesce(b.ok, false) as applied
  from eval_set ev
  left join lateral (
    select ok, p_cal
    from (
      select
        pcb.bucket_scope,
        -- guardie identiche al workflow (CALIBRATION_CONFIG)
        (
          pcb.avg_predicted_prob > 0 and pcb.avg_predicted_prob < 1
          and pcb.actual_win_rate > 0 and pcb.actual_win_rate < 1
          and pcb.sample_size >= case pcb.bucket_scope when 'specific' then 80 else 150 end
          and pcb.wins        >= case pcb.bucket_scope when 'specific' then 8  else 12 end
          and pcb.losses      >= case pcb.bucket_scope when 'specific' then 8  else 12 end
          and abs(ev.p_raw - (pcb.prob_bucket_low + pcb.prob_bucket_high)/2.0)
              <= case pcb.bucket_scope when 'specific' then 0.025 else 0.020 end
        ) as ok,
        -- p_cal = prob_raw + delta cappato, dove delta viene dallo shift in logit
        greatest(0.01, least(0.99,
          ev.p_raw + greatest(
            - (case pcb.bucket_scope when 'specific' then 0.06 else 0.04 end),
            least(
              case pcb.bucket_scope when 'specific' then 0.06 else 0.04 end,
              -- sigmoid(logit(p_raw) + shift) - p_raw
              (1.0 / (1.0 + exp(-(
                 ln(ev.p_raw / (1.0 - ev.p_raw))
                 + (ln(greatest(0.01, least(0.99, pcb.actual_win_rate))::float8 / (1.0 - greatest(0.01, least(0.99, pcb.actual_win_rate))::float8))
                    - ln(greatest(0.01, least(0.99, pcb.avg_predicted_prob))::float8 / (1.0 - greatest(0.01, least(0.99, pcb.avg_predicted_prob))::float8)))
                   * (
                     -- reliability_effective = min(sample/target,1) * balance * distance_penalty * source_penalty
                     least(pcb.sample_size::float8 / case pcb.bucket_scope when 'specific' then 250 else 400 end, 1.0)
                     * (case when greatest(pcb.wins, pcb.losses) > 0
                             then least(pcb.wins, pcb.losses)::float8 / greatest(pcb.wins, pcb.losses)
                             else 0 end)
                     * greatest(0.0, least(1.0,
                         1.0 - abs(ev.p_raw - (pcb.prob_bucket_low + pcb.prob_bucket_high)/2.0)::float8
                               / case pcb.bucket_scope when 'specific' then 0.025 else 0.020 end))
                     * case pcb.bucket_scope when 'specific' then 1.00 else 0.75 end
                   )
              )))) - ev.p_raw
            )
          )
        )) as p_cal,
        abs(ev.p_raw - (pcb.prob_bucket_low + pcb.prob_bucket_high)/2.0) as dist,
        pcb.sample_size
      from public.prediction_calibration_buckets pcb
      where pcb.calibration_run_id = p_run_id
        and pcb.market_key = ev.market_key
        and (
          (pcb.bucket_scope = 'specific'
           and pcb.selection_key = ev.selection_key
           and ev.p_raw >= pcb.prob_bucket_low
           and (ev.p_raw < pcb.prob_bucket_high or (pcb.prob_bucket_high = 1 and ev.p_raw <= 1)))
          or
          (pcb.bucket_scope = 'market_fallback'
           and pcb.selection_key is null
           and ev.p_raw >= pcb.prob_bucket_low
           and (ev.p_raw < pcb.prob_bucket_high or (pcb.prob_bucket_high = 1 and ev.p_raw <= 1)))
        )
      order by case pcb.bucket_scope when 'specific' then 1 else 2 end, dist, sample_size desc
      limit 1
    ) best
  ) b on true
)
select p_run_id as run_id,
       count(*) as n,
       count(*) filter (where applied) as applied_n,
       round(avg(power(p_final - won, 2))::numeric, 5) as brier_cal,
       round(avg(power(p_raw - won, 2))::numeric, 5) as brier_raw
from calibrated;
$function$;;
