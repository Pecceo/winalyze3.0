-- Test-only minimum input derived from the authenticated production canary backup.
-- The original snapshot also contained lineups/player stats; they are not exported.
-- This fixture proves migration execution with attested id, kickoff, and status,
-- not exact reproduction of the 2026-10-28 production backup JSON.
INSERT INTO public.fixtures (id, date, status)
VALUES (19713532, '2026-10-28T17:30:00+00'::timestamptz, 'NS');
