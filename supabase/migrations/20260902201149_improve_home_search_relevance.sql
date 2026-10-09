-- Wave 1D: preserve the existing relevance classes while allowing the Home
-- client to request a complete, bounded global result set.
do $migration$
declare
  v_source text;
begin
  select pg_get_functiondef(
    'public.home_search_entities(text,integer)'::regprocedure
  ) into v_source;

  if position('greatest(1, least(coalesce(limit_count, 10), 10))' in v_source) = 0 then
    raise exception 'Unexpected home_search_entities result-limit expression';
  end if;

  if position('order by combined.rank, combined.name' in lower(v_source)) = 0 then
    raise exception 'Unexpected home_search_entities ordering';
  end if;

  v_source := replace(
    v_source,
    'greatest(1, least(coalesce(limit_count, 10), 10))',
    'greatest(1, least(coalesce(limit_count, 10), 20))'
  );
  v_source := replace(
    v_source,
    'order by combined.rank, combined.name',
    'order by
      combined.rank,
      public.home_search_normalize(combined.name),
      case combined.type
        when ''team'' then 1
        when ''player'' then 2
        when ''referee'' then 3
        else 4
      end,
      combined.id'
  );

  execute v_source;
end;
$migration$;
