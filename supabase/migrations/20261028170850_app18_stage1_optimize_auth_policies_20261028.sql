BEGIN;
ALTER POLICY app18_authenticated_read_revisions ON app18.fixture_revisions
 USING ((SELECT auth.uid()) IS NOT NULL
    AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false') <> 'true');
ALTER POLICY app18_fixture_private_subscribe ON realtime.messages
 USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false') <> 'true'
    AND extension='broadcast'
    AND (SELECT realtime.topic()) ~ '^live:fixture:[1-9][0-9]{0,9}$'
 );
COMMIT;
