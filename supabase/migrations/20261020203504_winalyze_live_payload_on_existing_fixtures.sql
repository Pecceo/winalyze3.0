ALTER TABLE public.fixtures ADD COLUMN IF NOT EXISTS live_payload jsonb;
COMMENT ON COLUMN public.fixtures.live_payload IS 'Latest complete SportMonks live fixture payload, overwritten in-place (no snapshot history); post-match consolidation remains authoritative.';
