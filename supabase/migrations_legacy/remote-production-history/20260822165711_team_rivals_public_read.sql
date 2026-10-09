grant select on table public.team_rivals to anon, authenticated;

alter table public.team_rivals enable row level security;

create policy team_rivals_public_read
on public.team_rivals
for select
to anon, authenticated
using (true);;
