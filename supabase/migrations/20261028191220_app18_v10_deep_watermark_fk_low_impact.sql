BEGIN;
SET LOCAL lock_timeout='12s';
SET LOCAL statement_timeout='17s';
ALTER TABLE app18.live_deep_watermark
  ADD CONSTRAINT app18_live_deep_watermark_fixture_fkey
  FOREIGN KEY (fixture_id) REFERENCES public.fixtures(id)
  ON DELETE CASCADE NOT VALID;
COMMIT;
