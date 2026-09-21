-- Stake suggerito come frazione di bankroll (es. 0.0125 = 1.25%)
alter table public.prediction_ai
  add column if not exists suggested_stake numeric;

comment on column public.prediction_ai.suggested_stake is 'Frazione di bankroll suggerita: Kelly 1/8 * stake_multiplier lega * fattore reliability, cap 2%. NULL se non playable.';

-- v2 del gate playable: oltre a whitelist mercato+lega richiede
-- calibrazione applicata, edge >= min_edge del mercato, quota nel range [min_odd, max_odd], EV > 0.
-- Calcola anche lo stake Kelly frazionato. Rollback: ripristinare la versione precedente
-- (solo whitelist mercato+lega, nessun vincolo su edge/quota, nessuno stake).
create or replace function public.prediction_ai_set_playable()
returns trigger
language plpgsql
as $function$
declare
  v_mkt_status text;
  v_min_edge   numeric;
  v_min_odd    numeric;
  v_max_odd    numeric;
  v_lg_status  text;
  v_stake_mult numeric;
  v_p          numeric;
  v_b          numeric;
  v_kelly      numeric;
  v_rel        numeric;
begin
  select status, min_edge, min_odd, max_odd
    into v_mkt_status, v_min_edge, v_min_odd, v_max_odd
    from public.market_whitelist
   where market_key = new.market_key;

  v_mkt_status := coalesce(v_mkt_status, 'paper');
  v_min_edge   := coalesce(v_min_edge, 0.03);
  v_min_odd    := coalesce(v_min_odd, 1.30);
  v_max_odd    := coalesce(v_max_odd, 5.00);

  select status, stake_multiplier
    into v_lg_status, v_stake_mult
    from public.league_market_profiles
   where league_id = new.league_id and market_key = new.market_key;

  v_lg_status  := coalesce(v_lg_status, 'active');   -- lega non profilata => nessun blocco
  v_stake_mult := coalesce(v_stake_mult, 1.0);

  new.market_status := v_mkt_status;

  new.is_playable :=
        v_mkt_status = 'active'
    and v_lg_status  = 'active'
    and coalesce(new.calibration_applied, false)
    and new.odd is not null
    and new.odd >= v_min_odd
    and new.odd <= v_max_odd
    and coalesce(new.edge, 0) >= v_min_edge
    and coalesce(new.expected_value, 0) > 0;

  if new.is_playable then
    -- p ricostruita da edge + prob implicita (coerente con la prob finale del modello)
    v_p := coalesce(new.edge, 0) + coalesce(new.implied_probability, 1.0 / new.odd);
    v_b := new.odd - 1;
    if v_b > 0 and v_p > 0 and v_p < 1 then
      v_kelly := (v_b * v_p - (1 - v_p)) / v_b;                     -- Kelly pieno
      v_rel   := least(1.0, greatest(coalesce(new.calibration_reliability_effective, 0) / 0.20, 0));
      new.suggested_stake := round(least(greatest(v_kelly, 0) / 8.0 * v_stake_mult * v_rel, 0.02), 4);
    else
      new.suggested_stake := 0;
    end if;
  else
    new.suggested_stake := null;
  end if;

  return new;
end;
$function$;;
