BEGIN;
SET LOCAL lock_timeout='8s';
SET LOCAL statement_timeout='20s';
ALTER TABLE app18.live_deep_watermark VALIDATE CONSTRAINT app18_live_deep_watermark_fixture_fkey;
ALTER TABLE app18.live_missing_goals VALIDATE CONSTRAINT app18_live_missing_goals_fixture_fkey;
COMMIT;
