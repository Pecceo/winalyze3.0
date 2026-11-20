BEGIN;
DROP POLICY IF EXISTS app18_authenticated_read_revisions ON app18.fixture_revisions;
CREATE POLICY app18_authenticated_read_revisions ON app18.fixture_revisions
 FOR SELECT TO authenticated
 USING (auth.uid() IS NOT NULL AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true');

-- Follow the project's frozen public-function owner policy. No change to the guard.
SET LOCAL ROLE winai_function_owner;
-- SQL-AS-string bodies are executed as SECURITY INVOKER; validate via post-install
-- authenticated smoke tests. This only skips body checking during this transaction.
SET LOCAL check_function_bodies = off;

CREATE FUNCTION public.get_match_live_probe_v1(p_fixture_id integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public, app18
AS $fn$
SELECT jsonb_build_object(
   'schema_version',1, 'fixture_id', f.id,
   'revision', coalesce(r.revision,0),
   'sections', jsonb_build_object(
      'core',coalesce(r.core_rev,0), 'events',coalesce(r.events_rev,0),
      'statistics',coalesce(r.statistics_rev,0), 'lineups',coalesce(r.lineups_rev,0)),
   'status',f.status, 'processing_status',app18.processing_status(f.id)
)
FROM public.fixtures f
LEFT JOIN app18.fixture_revisions r ON r.fixture_id=f.id
WHERE f.id=p_fixture_id AND auth.uid() IS NOT NULL
  AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true';
$fn$;

CREATE FUNCTION public.get_match_live_snapshot_v1(p_fixture_id integer, p_sections text[] DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public, app18
AS $fn$
SELECT jsonb_build_object(
 'schema_version',1, 'fixture_id',f.id,
 'revision',coalesce(r.revision,0),
 'sections',jsonb_build_object(
   'core',coalesce(r.core_rev,0),'events',coalesce(r.events_rev,0),
   'statistics',coalesce(r.statistics_rev,0),'lineups',coalesce(r.lineups_rev,0)),
 'data',
   (CASE WHEN p_sections IS NULL OR p_sections && ARRAY['core','events']::text[]
      THEN jsonb_build_object('core',v.payload->'core','events',v.payload->'events')
      ELSE '{}'::jsonb END)
   || (CASE WHEN p_sections IS NULL OR 'statistics'=ANY(p_sections)
      THEN jsonb_build_object('statistics',v.payload->'statistics')
      ELSE '{}'::jsonb END)
   || (CASE WHEN p_sections IS NULL OR 'lineups'=ANY(p_sections)
      THEN jsonb_build_object('lineups',v.payload->'lineups')
      ELSE '{}'::jsonb END)
)
FROM public.fixtures f
LEFT JOIN app18.fixture_revisions r ON r.fixture_id=f.id
CROSS JOIN LATERAL (SELECT app18.visible_state(f.id) AS payload) v
WHERE f.id=p_fixture_id AND p_fixture_id>0
 AND (p_sections IS NULL OR p_sections <@ ARRAY['core','events','statistics','lineups']::text[])
 AND auth.uid() IS NOT NULL
 AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true';
$fn$;

CREATE FUNCTION public.get_today_live_probe_v1(p_from timestamptz, p_to timestamptz)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public, app18
AS $fn$
WITH eligible AS (
 SELECT (p_from IS NOT NULL AND p_to IS NOT NULL AND p_to>p_from
   AND p_to<=p_from+interval '48 hours' AND auth.uid() IS NOT NULL
   AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true') AS ok
), fixture_window AS (
 SELECT f.id,f.date,f.status,f.score_home,f.score_away,f.live_minute,
        coalesce(r.revision,0) revision,coalesce(r.core_rev,0) core_rev
 FROM eligible e
 JOIN public.fixtures f ON e.ok AND f.date>=p_from AND f.date<p_to
 LEFT JOIN app18.fixture_revisions r ON r.fixture_id=f.id
 ORDER BY f.date,f.id LIMIT 301
)
SELECT CASE WHEN (SELECT ok FROM eligible) THEN
 jsonb_build_object('schema_version',1,'from',p_from,'to',p_to,
   'truncated',(SELECT count(*)>300 FROM fixture_window),
   'fixtures',COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'fixture_id',w.id,'date',w.date,'status',w.status,
      'score_home',w.score_home,'score_away',w.score_away,
      'minute',w.live_minute, 'revision',w.revision,'core_revision',w.core_rev
   ) ORDER BY w.date,w.id) FROM (SELECT * FROM fixture_window LIMIT 300) w), '[]'::jsonb))
ELSE NULL END;
$fn$;

REVOKE ALL ON FUNCTION public.get_match_live_probe_v1(integer) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_match_live_snapshot_v1(integer,text[]) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_today_live_probe_v1(timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_match_live_probe_v1(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_match_live_snapshot_v1(integer,text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_today_live_probe_v1(timestamptz,timestamptz) TO authenticated;

RESET ROLE;
GRANT EXECUTE ON FUNCTION app18.visible_state(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION app18.processing_status(integer) TO authenticated;

CREATE POLICY app18_fixture_private_subscribe ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
    AND extension='broadcast'
    AND (SELECT realtime.topic()) ~ '^live:fixture:[1-9][0-9]{0,9}$'
  );
COMMIT;
