create or replace function public.prediction_emissions_insert_upsert_guard()
returns trigger
language plpgsql
as $$
declare
  v_existing_id bigint;
  v_existing_first_emit timestamptz;
  v_set_clause text;
begin
  -- Se il workflow prova a reinserire una bet già emessa, trasformiamo l'INSERT in UPDATE.
  -- Non tocchiamo settlement/closing/CLV: sono risultati storici e non devono essere resettati da una nuova scansione.
  select e.id,
         coalesce(e.emitted_at_first, e.emitted_at, new.emitted_at, now())
    into v_existing_id, v_existing_first_emit
  from public.prediction_emissions e
  where e.odd_id = new.odd_id
     or e.prediction_key = new.prediction_key
  order by case when e.odd_id = new.odd_id then 0 else 1 end,
           e.id
  limit 1
  for update;

  if v_existing_id is not null then
    new.last_updated := now();
    new.emitted_at_first := v_existing_first_emit;

    select string_agg(
             case
               when a.attname = 'last_updated' then format('%1$I = now()', a.attname)
               when a.attname = 'emitted_at_first' then format('%1$I = $3', a.attname)
               else format('%1$I = coalesce(($1).%1$I, %1$I)', a.attname)
             end,
             ', ' order by a.attnum
           )
      into v_set_clause
    from pg_attribute a
    where a.attrelid = 'public.prediction_emissions'::regclass
      and a.attnum > 0
      and not a.attisdropped
      and a.attname not in (
        'id',
        'settlement_status', 'settlement_result', 'actual_value', 'actual_label', 'settled_at',
        'closing_status', 'closing_odd_id', 'odds_closing', 'implied_probability_closing',
        'closing_captured_at', 'closing_source_updated_at', 'closing_minutes_to_kickoff',
        'clv_odds_abs', 'clv_odds_pct', 'clv_implied_prob_abs', 'clv_implied_prob_rel_pct'
      );

    execute format('update public.prediction_emissions set %s where id = $2', v_set_clause)
      using new, v_existing_id, v_existing_first_emit;

    -- Blocca l'INSERT originale: abbiamo già aggiornato la riga esistente.
    return null;
  end if;

  new.last_updated := coalesce(new.last_updated, now());
  new.emitted_at_first := coalesce(new.emitted_at_first, new.emitted_at, now());
  return new;
end;
$$;;
