
SET LOCAL ROLE winai_function_owner;
DO $do$
DECLARE
  d text := pg_get_functiondef('public.ingest_premium_odds_payload(jsonb)'::regprocedure);
  comparator text := $comp$
    WHERE ROW(
      po.fixture_id,po.market_id,po.bookmaker_id,po.label,po.value,po.name,po.sort_order,
      po.market_description,po.probability,po.dp3,po.fractional,po.american,po.stopped,
      po.total,po.handicap,po.source_created_at,po.source_updated_at,
      po.latest_bookmaker_update,po.winning,po.participants,po.league_id
    ) IS DISTINCT FROM ROW(
      excluded.fixture_id,excluded.market_id,excluded.bookmaker_id,excluded.label,
      excluded.value,excluded.name,excluded.sort_order,excluded.market_description,
      excluded.probability,excluded.dp3,excluded.fractional,excluded.american,
      excluded.stopped,excluded.total,excluded.handicap,excluded.source_created_at,
      excluded.source_updated_at,excluded.latest_bookmaker_update,excluded.winning,
      excluded.participants,excluded.league_id
    )
    returning 1$comp$;
BEGIN
  IF d NOT LIKE 'CREATE OR REPLACE FUNCTION public.ingest_premium_odds_payload(p_payload jsonb)%'
    OR strpos(d,'    insert into public.premium_odds (') = 0
    OR strpos(d,'    returning 1') = 0
    OR strpos(d,'    on conflict (id) do update set') = 0 THEN
    RAISE EXCEPTION 'B7D6_STOP: source function shape changed; refuse candidate';
  END IF;
  d := replace(d,
    'CREATE OR REPLACE FUNCTION public.ingest_premium_odds_payload(p_payload jsonb)',
    'CREATE FUNCTION public.ingest_premium_odds_payload_v2_candidate(p_payload jsonb)');
  d := replace(d,
    '    insert into public.premium_odds (',
    '    insert into public.premium_odds AS po (');
  d := replace(d,
    '    returning 1',
    comparator);
  EXECUTE d;
END
$do$;
REVOKE ALL ON FUNCTION public.ingest_premium_odds_payload_v2_candidate(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_premium_odds_payload_v2_candidate(jsonb) TO service_role;
COMMENT ON FUNCTION public.ingest_premium_odds_payload_v2_candidate(jsonb)
IS 'B7D6 candidate: only genuine changed rows invoke UPDATE; not yet called by n8n';
RESET ROLE;
