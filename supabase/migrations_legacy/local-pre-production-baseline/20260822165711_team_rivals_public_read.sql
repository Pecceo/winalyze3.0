-- Permette al client pubblico dell'app di leggere il solo catalogo delle rivalita.
-- Scrittura e aggiornamento restano riservati ai processi privilegiati di ingestione.

grant select on table public.team_rivals to anon, authenticated;

alter table public.team_rivals enable row level security;

create policy team_rivals_public_read
on public.team_rivals
for select
to anon, authenticated
using (true);
