-- C-B3.3 transfer-league enablement for research_corners.cb3_shadow_episode.
-- ADDITIVE / BROADENING ONLY. Does NOT weaken RLS, FORCE RLS, shadow-only semantics,
-- pre-match immutability, settlement write-once, idempotency, or the native path.
--
-- Changes vs applied migration 20261004132641:
--   league_id    allowlist : add 567 (explicit, certified transfer league). NOT opened to any
--                            league -- a new transfer league must pass certification first, so
--                            this allowlist is an intentional governance gate.
--   brain_a_mode allowlist : add TRANSFER_ADAPTED alongside FROZEN_PROSPECTIVE.
--   writer INSERT RLS       : WITH CHECK broadened to match the two allowlists above.
--
-- UNCHANGED (intentionally): policy_action stays STRICTLY 'UNASSESSED_SHADOW' (table CHECK
-- cb3_shadow_episode_policy_action_check + the RLS WITH CHECK both still require it). No new
-- structural columns: transfer provenance (identity_mode, transfer_adapter_league_id,
-- transfer_adapter_schema_version, transfer_adapter_hash, transfer_source_model_hash) lives
-- inside episode_json. settlement block, immutability/settlement/delete triggers, grants, and
-- ownership are untouched.
--
-- Owner-only DDL: the table is owned by winai_shadow_owner. The executing role (postgres) is a
-- member, so SET ROLE is used; it auto-resets at transaction end. Idempotent / re-runnable.

SET ROLE winai_shadow_owner;

-- 1) league_id allowlist: 5 native + 567
ALTER TABLE research_corners.cb3_shadow_episode
  DROP CONSTRAINT IF EXISTS cb3_shadow_episode_league_id_check;

ALTER TABLE research_corners.cb3_shadow_episode
  DROP CONSTRAINT IF EXISTS cb3_league_allowlist_v3;

ALTER TABLE research_corners.cb3_shadow_episode
  ADD  CONSTRAINT cb3_league_allowlist_v3 CHECK (league_id IN (8,82,301,384,564,567));

-- 2) brain_a_mode allowlist: native FROZEN_PROSPECTIVE + transfer TRANSFER_ADAPTED
ALTER TABLE research_corners.cb3_shadow_episode
  DROP CONSTRAINT IF EXISTS cb3_shadow_episode_brain_a_mode_check;

ALTER TABLE research_corners.cb3_shadow_episode
  DROP CONSTRAINT IF EXISTS cb3_brain_a_mode_allowlist_v3;

ALTER TABLE research_corners.cb3_shadow_episode
  ADD  CONSTRAINT cb3_brain_a_mode_allowlist_v3 CHECK (brain_a_mode IN ('FROZEN_PROSPECTIVE','TRANSFER_ADAPTED'));

-- 3) policy_action: intentionally NOT modified (remains CHECK policy_action='UNASSESSED_SHADOW').

-- 4) writer INSERT RLS broadened; RLS remains ENABLED + FORCED.
ALTER TABLE research_corners.cb3_shadow_episode ENABLE ROW LEVEL SECURITY;

ALTER TABLE research_corners.cb3_shadow_episode FORCE  ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cb3_p_writer_insert ON research_corners.cb3_shadow_episode;

CREATE POLICY cb3_p_writer_insert ON research_corners.cb3_shadow_episode FOR INSERT TO winai_shadow_writer
  WITH CHECK (brain_a_mode IN ('FROZEN_PROSPECTIVE','TRANSFER_ADAPTED')
             AND policy_action='UNASSESSED_SHADOW'
             AND league_id IN (8,82,301,384,564,567)
             AND settlement IS NULL);

RESET ROLE;
