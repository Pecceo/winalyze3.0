-- Evita che una fixture con referee_id non ancora presente in public.referees
-- faccia fallire l'insert (violazione fk_fixtures_referee) bloccando sync_fixture_complete.
-- Provisioniamo una riga arbitro "stub" (solo id) in un BEFORE trigger: la FK viene
-- soddisfatta e il sync settimanale "Referee" arricchira' poi nome/paese via upsert by id.
create or replace function public.trg_fixtures_provision_referee()
returns trigger
language plpgsql
as $$
begin
  if new.referee_id is not null
     and not exists (
       select 1 from public.referees r where r.id = new.referee_id
     ) then
    insert into public.referees (id)
    values (new.referee_id)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_fixtures_provision_referee on public.fixtures;

create trigger trg_fixtures_provision_referee
before insert or update of referee_id on public.fixtures
for each row
execute function public.trg_fixtures_provision_referee();;
