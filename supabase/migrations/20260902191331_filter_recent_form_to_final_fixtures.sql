-- Recent player form is a historical read model. A past kickoff time is not
-- proof that a fixture is complete, so preserve date ordering but use the
-- canonical final-fixture contract for eligibility.
DO $$
declare
  v_source text;
  v_final_predicate text := $predicate$
(
  upper(btrim(coalesce(f.status, ''))) in ('FT', 'AET', 'PEN', 'FTP')
  or left(upper(btrim(coalesce(f.status, ''))), 2) = 'FT'
)$predicate$;
begin
  select pg_get_functiondef(
    'public.get_players_recent_form(integer[],integer)'::regprocedure
  ) into v_source;

  if position('and f.date < now()' in v_source) = 0 then
    raise exception 'Unexpected get_players_recent_form historical eligibility predicate';
  end if;

  v_source := replace(v_source, 'and f.date < now()', 'and ' || v_final_predicate);
  execute v_source;
end;
$$;
