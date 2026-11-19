DO $do$
DECLARE ddl text;
BEGIN
  SELECT pg_get_functiondef('public.upsert_fixtures_batch(jsonb)'::regprocedure)
  INTO ddl;
  IF ddl IS NULL
     OR (length(ddl) - length(replace(ddl, 'stage_id = excluded.stage_id,', ''))) / length('stage_id = excluded.stage_id,') <> 1
     OR (length(ddl) - length(replace(ddl, 'round_id = excluded.round_id', ''))) / length('round_id = excluded.round_id') <> 1
  THEN
    RAISE EXCEPTION 'upsert_fixtures_batch definition differs; changes aborted';
  END IF;

  ddl := replace(ddl, 'stage_id = excluded.stage_id,', $newstage$
stage_id = CASE WHEN EXISTS (
  SELECT 1
  FROM jsonb_array_elements(p_rows) AS elem(value)
  WHERE elem.value->>'id' = excluded.id::text
    AND elem.value ? 'stage_id'
) THEN excluded.stage_id ELSE public.fixtures.stage_id END,
$newstage$);

  ddl := replace(ddl, 'round_id = excluded.round_id', $newround$
round_id = CASE WHEN EXISTS (
  SELECT 1
  FROM jsonb_array_elements(p_rows) AS elem(value)
  WHERE elem.value->>'id' = excluded.id::text
    AND elem.value ? 'round_id'
) THEN excluded.round_id ELSE public.fixtures.round_id END
$newround$);
  EXECUTE ddl;
END
$do$;
