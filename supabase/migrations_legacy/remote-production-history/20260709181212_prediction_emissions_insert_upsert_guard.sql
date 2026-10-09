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
  -- Priorità: odd_id, perché è l'ID quota/selection del provider; fallback su prediction_key.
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

    select string_agg(format('%1$I = ($1).%1$I', a.attname), ', ' order by a.attnum)
      into v_set_clause
    from pg_attribute a
    where a.attrelid = 'public.prediction_emissions'::regclass
      and a.attnum > 0
      and not a.attisdropped
      and a.attname <> 'id';

    execute format('update public.prediction_emissions set %s where id = $2', v_set_clause)
      using new, v_existing_id;

    -- Blocca l'INSERT originale: abbiamo già aggiornato la riga esistente.
    return null;
  end if;

  new.last_updated := coalesce(new.last_updated, now());
  new.emitted_at_first := coalesce(new.emitted_at_first, new.emitted_at, now());
  return new;
end;
$$;

drop trigger if exists trg_prediction_emissions_insert_upsert_guard on public.prediction_emissions;

create trigger trg_prediction_emissions_insert_upsert_guard
before insert on public.prediction_emissions
for each row
execute function public.prediction_emissions_insert_upsert_guard();;
