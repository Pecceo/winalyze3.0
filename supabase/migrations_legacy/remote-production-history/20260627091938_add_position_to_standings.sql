ALTER TABLE public.standings
  ADD COLUMN IF NOT EXISTS position integer;

COMMENT ON COLUMN public.standings.position IS
  'Posizione ufficiale in classifica fornita da SportMonks (standings.position). Popolata dal workflow refresh_standings_color.';;
