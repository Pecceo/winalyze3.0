
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='winai_shots_sot_paper_writer') THEN
    RAISE EXCEPTION 'Required role winai_shots_sot_paper_writer missing';
  END IF;
  IF (SELECT rolbypassrls OR rolsuper FROM pg_roles WHERE rolname='winai_shots_sot_paper_writer') THEN
    RAISE EXCEPTION 'Refusing BYPASSRLS or superuser writer';
  END IF;
END $$;

ALTER TABLE public.prediction_ai_sniper
  ADD COLUMN IF NOT EXISTS winai_is_paper boolean,
  ADD COLUMN IF NOT EXISTS winai_prudent_edge numeric,
  ADD COLUMN IF NOT EXISTS winai_risk_bounded boolean,
  ADD COLUMN IF NOT EXISTS winai_economic_edge_validated boolean,
  ADD COLUMN IF NOT EXISTS winai_risk_reason text,
  ADD COLUMN IF NOT EXISTS winai_pnl numeric;

DO $$
DECLARE r record; actual text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('winai_origin','text'),
    ('winai_publish_state','text'),
    ('winai_is_paper','boolean'),
    ('winai_brain_a_hash','text'),
    ('winai_brain_b_variant','text'),
    ('winai_decision_at','timestamp with time zone'),
    ('winai_stake_fixed','numeric'),
    ('winai_stake_experimental','numeric'),
    ('winai_prudent_edge','numeric'),
    ('winai_source_event_id','bigint'),
    ('winai_provenance','jsonb'),
    ('winai_risk_bounded','boolean'),
    ('winai_economic_edge_validated','boolean'),
    ('winai_risk_reason','text'),
    ('winai_pnl','numeric')
  ) AS expected(column_name, type_name)
  LOOP
    SELECT data_type INTO actual FROM information_schema.columns
    WHERE table_schema='public' AND table_name='prediction_ai_sniper' AND column_name=r.column_name;
    IF actual IS DISTINCT FROM r.type_name THEN
      RAISE EXCEPTION 'Column % expected % but found %', r.column_name, r.type_name, actual;
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.prediction_ai_sniper'::regclass AND conname='pas_3z6_paper_state_guard') THEN
    ALTER TABLE public.prediction_ai_sniper ADD CONSTRAINT pas_3z6_paper_state_guard CHECK
      (winai_origin IS DISTINCT FROM 'SHB06_3Z6_PRUDENT_PAPER'
       OR (winai_is_paper IS TRUE AND winai_publish_state IS NOT DISTINCT FROM 'PAPER_SHADOW')) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.prediction_ai_sniper'::regclass AND conname='pas_3z6_no_edge_claim_guard') THEN
    ALTER TABLE public.prediction_ai_sniper ADD CONSTRAINT pas_3z6_no_edge_claim_guard CHECK
      (winai_origin IS DISTINCT FROM 'SHB06_3Z6_PRUDENT_PAPER'
       OR winai_economic_edge_validated IS FALSE) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.prediction_ai_sniper'::regclass AND conname='pas_3z6_provenance_guard') THEN
    ALTER TABLE public.prediction_ai_sniper ADD CONSTRAINT pas_3z6_provenance_guard CHECK
      (winai_origin IS DISTINCT FROM 'SHB06_3Z6_PRUDENT_PAPER'
       OR COALESCE(winai_provenance ->> 'execution','') IN ('LIVE_PAPER_PROSPECTIVE','REPLAY_RETROSPECTIVE')) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.prediction_ai_sniper'::regclass AND conname='pas_3z6_profile_guard') THEN
    ALTER TABLE public.prediction_ai_sniper ADD CONSTRAINT pas_3z6_profile_guard CHECK
      (winai_origin IS DISTINCT FROM 'SHB06_3Z6_PRUDENT_PAPER'
       OR sniper_profile IS NOT DISTINCT FROM 'shb06_3z6_prudent_paper') NOT VALID;
  END IF;
END $$;
ALTER TABLE public.prediction_ai_sniper VALIDATE CONSTRAINT pas_3z6_paper_state_guard;
ALTER TABLE public.prediction_ai_sniper VALIDATE CONSTRAINT pas_3z6_no_edge_claim_guard;
ALTER TABLE public.prediction_ai_sniper VALIDATE CONSTRAINT pas_3z6_provenance_guard;
ALTER TABLE public.prediction_ai_sniper VALIDATE CONSTRAINT pas_3z6_profile_guard;

ALTER TABLE public.prediction_ai_sniper ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated SELECT policy is created until Premium entitlement rules are certified.
DROP POLICY IF EXISTS pas_public_published_only ON public.prediction_ai_sniper;
DROP POLICY IF EXISTS pas_writer_select_own ON public.prediction_ai_sniper;
CREATE POLICY pas_writer_select_own ON public.prediction_ai_sniper
  FOR SELECT TO winai_shots_sot_paper_writer
  USING (winai_origin='SHB06_3Z6_PRUDENT_PAPER');
DROP POLICY IF EXISTS pas_writer_insert_paper ON public.prediction_ai_sniper;
CREATE POLICY pas_writer_insert_paper ON public.prediction_ai_sniper
  FOR INSERT TO winai_shots_sot_paper_writer
  WITH CHECK (winai_origin='SHB06_3Z6_PRUDENT_PAPER' AND winai_is_paper IS TRUE
             AND winai_publish_state='PAPER_SHADOW' AND sniper_profile='shb06_3z6_prudent_paper');
DROP POLICY IF EXISTS pas_writer_settle_own ON public.prediction_ai_sniper;
CREATE POLICY pas_writer_settle_own ON public.prediction_ai_sniper
  FOR UPDATE TO winai_shots_sot_paper_writer
  USING (winai_origin='SHB06_3Z6_PRUDENT_PAPER' AND settled_at IS NULL)
  WITH CHECK (winai_origin='SHB06_3Z6_PRUDENT_PAPER' AND winai_publish_state='PAPER_SHADOW');

GRANT USAGE ON SCHEMA public TO winai_shots_sot_paper_writer;
GRANT INSERT (
  prediction_key, fixture_id, prediction_ai_id, odd_id, market_id, league_id,
  market_key, selection_key, total, odd, expected_value, edge, implied_probability,
  model_probability_raw, model_probability_cal, calibration_applied, sniper_profile,
  winai_origin, winai_publish_state, winai_is_paper, winai_brain_a_hash, winai_brain_b_variant,
  winai_stake_fixed, winai_stake_experimental, winai_prudent_edge, winai_source_event_id,
  winai_provenance, winai_decision_at, winai_risk_bounded, winai_economic_edge_validated,
  winai_risk_reason
) ON public.prediction_ai_sniper TO winai_shots_sot_paper_writer;
GRANT UPDATE (is_winning, settled_at, winai_pnl)
  ON public.prediction_ai_sniper TO winai_shots_sot_paper_writer;
GRANT SELECT (prediction_key, settled_at, is_winning, winai_pnl, winai_origin, winai_publish_state)
  ON public.prediction_ai_sniper TO winai_shots_sot_paper_writer;
DO $$
DECLARE sn text;
BEGIN
  sn := pg_get_serial_sequence('public.prediction_ai_sniper','id');
  IF sn IS NULL THEN RAISE EXCEPTION 'Cannot determine Sniper ID sequence'; END IF;
  EXECUTE format('GRANT USAGE ON SEQUENCE %s TO winai_shots_sot_paper_writer',sn);
END $$;

