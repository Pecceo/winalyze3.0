-- Disabilita mercati senza dati/settlement affidabile:
-- 1H corners (proxy 0.46 senza fonte 1H, 863 open eterni), TEAM_* (100% skipped dal feed),
-- player props esotici senza campi statistici nel DB (passes, outside box, headed).
update public.ai_stats_market_registry
set enabled = false
where market_id in (63, 70)                     -- MATCH_CORNERS_1H
   or scope_type = 'team'                       -- TEAM_CORNERS/CARDS/SHOTS/SOT/OFFSIDES/TACKLES
   or market_id in (290, 335, 337);             -- PLAYER_PASSES, SOT_OUTSIDE_BOX, HEADED_SOT

-- Chiude le emissioni 1H corners non settlabili.
update public.prediction_emissions
set settlement_status = 'void',
    settled_at = coalesce(settled_at, now()),
    last_updated = now(),
    meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object(
      'void_reason', 'market_disabled_no_1h_settlement_source_2026_07_04')
where raw_model_version = 'ai_stats_v1'
  and market_key = 'MATCH_CORNERS_1H'
  and settlement_status = 'open';;
