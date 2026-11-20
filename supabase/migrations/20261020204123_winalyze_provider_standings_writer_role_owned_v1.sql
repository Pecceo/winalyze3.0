BEGIN;
SET LOCAL ROLE winai_function_owner;
CREATE OR REPLACE FUNCTION public.winalyze_sync_standings_v1(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $fn$
DECLARE
 v_season integer; v_total integer; v_missing integer; v_duplicates integer; v_changed integer; v_removed integer;
BEGIN
 IF jsonb_typeof(p_payload) <> 'object' OR jsonb_typeof(p_payload->'rows') <> 'array' THEN RAISE EXCEPTION 'Payload standings non valido'; END IF;
 v_season:=NULLIF(p_payload->>'season_id','')::integer;
 IF v_season IS NULL OR v_season<=0 THEN RAISE EXCEPTION 'season_id mancante'; END IF;
 SELECT count(*) INTO v_total FROM jsonb_array_elements(p_payload->'rows');
 IF v_total=0 THEN RETURN jsonb_build_object('season_id',v_season,'skipped','empty_provider_response'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.seasons WHERE id=v_season) THEN RAISE EXCEPTION 'Stagione % sconosciuta',v_season; END IF;
 SELECT count(*)-count(DISTINCT (r->>'id')) INTO v_duplicates FROM jsonb_array_elements(p_payload->'rows') r;
 IF v_duplicates>0 THEN RAISE EXCEPTION 'Provider standing ids duplicati %',v_duplicates; END IF;
 SELECT count(*) INTO v_missing FROM jsonb_array_elements(p_payload->'rows') r
 WHERE NOT ((r->>'id') ~ '^[0-9]+$' AND (r->>'participant_id') ~ '^[0-9]+$' AND (r->>'league_id') ~ '^[0-9]+$' AND (r->>'season_id') ~ '^[0-9]+$')
    OR (r->>'season_id')::integer IS DISTINCT FROM v_season
    OR NOT EXISTS (SELECT 1 FROM public.teams t WHERE t.id=(r->>'participant_id')::integer)
    OR NOT EXISTS (SELECT 1 FROM public.leagues l WHERE l.id=(r->>'league_id')::integer);
 IF v_missing>0 THEN RAISE EXCEPTION 'Stagione %: % righe non valide o squadre/leghe non presenti; nessuna modifica',v_season,v_missing; END IF;
 PERFORM pg_advisory_xact_lock(199411,v_season);
 DELETE FROM public.standings WHERE season_id=v_season AND provider_standing_id IS NULL;
 GET DIAGNOSTICS v_removed=ROW_COUNT;
 INSERT INTO public.standings AS st (
  provider_standing_id,league_id,season_id,team_id,stage_id,group_id,round_id,
  position,points,played,won,draw,lost,goals_for,goals_against,form,
  standing_rule_id,standing_rule_type_id,standing_type,stage_name,group_name,round_name,
  provider_result,data,last_updated)
 SELECT
  (r->>'id')::bigint,(r->>'league_id')::integer,(r->>'season_id')::integer,(r->>'participant_id')::integer,
  NULLIF(r->>'stage_id','')::bigint,NULLIF(r->>'group_id','')::bigint,NULLIF(r->>'round_id','')::bigint,
  NULLIF(r->>'position','')::integer,NULLIF(r->>'points','')::integer,
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='129' LIMIT 1),
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='130' LIMIT 1),
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='131' LIMIT 1),
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='132' LIMIT 1),
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='133' LIMIT 1),
  (SELECT (d->>'value')::integer FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'details')='array' THEN r->'details' ELSE '[]'::jsonb END) d WHERE d->>'type_id'='134' LIMIT 1),
  (SELECT string_agg(f->>'form','' ORDER BY NULLIF(f->>'sort_order','')::integer DESC) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r->'form')='array' THEN r->'form' ELSE '[]'::jsonb END) f),
  NULLIF(r->>'standing_rule_id','')::bigint,
  (SELECT t.id FROM public.type t WHERE t.id=NULLIF(r->'rule'->>'type_id','')::integer LIMIT 1),
  NULLIF(r->>'standing_type',''),r->'stage'->>'name',r->'group'->>'name',r->'round'->>'name',
  r->>'result',r,now()
 FROM jsonb_array_elements(p_payload->'rows') r WHERE true
 ON CONFLICT(provider_standing_id) WHERE provider_standing_id IS NOT NULL DO UPDATE
 SET league_id=EXCLUDED.league_id,season_id=EXCLUDED.season_id,team_id=EXCLUDED.team_id,
     stage_id=EXCLUDED.stage_id,group_id=EXCLUDED.group_id,round_id=EXCLUDED.round_id,
     position=EXCLUDED.position,points=EXCLUDED.points,played=EXCLUDED.played,won=EXCLUDED.won,
     draw=EXCLUDED.draw,lost=EXCLUDED.lost,goals_for=EXCLUDED.goals_for,
     goals_against=EXCLUDED.goals_against,form=EXCLUDED.form,
     standing_rule_id=EXCLUDED.standing_rule_id,standing_rule_type_id=EXCLUDED.standing_rule_type_id,
     standing_type=EXCLUDED.standing_type,stage_name=EXCLUDED.stage_name,
     group_name=EXCLUDED.group_name,round_name=EXCLUDED.round_name,
     provider_result=EXCLUDED.provider_result,data=EXCLUDED.data,last_updated=now()
 WHERE (st.league_id,st.season_id,st.team_id,st.stage_id,st.group_id,st.round_id,
        st.position,st.points,st.played,st.won,st.draw,st.lost,st.goals_for,st.goals_against,
        st.form,st.standing_rule_id,st.standing_rule_type_id,st.standing_type,st.stage_name,st.group_name,
        st.round_name,st.provider_result,st.data)
  IS DISTINCT FROM
       (EXCLUDED.league_id,EXCLUDED.season_id,EXCLUDED.team_id,EXCLUDED.stage_id,EXCLUDED.group_id,EXCLUDED.round_id,
        EXCLUDED.position,EXCLUDED.points,EXCLUDED.played,EXCLUDED.won,EXCLUDED.draw,EXCLUDED.lost,
        EXCLUDED.goals_for,EXCLUDED.goals_against,EXCLUDED.form,EXCLUDED.standing_rule_id,
        EXCLUDED.standing_rule_type_id,EXCLUDED.standing_type,EXCLUDED.stage_name,EXCLUDED.group_name,
        EXCLUDED.round_name,EXCLUDED.provider_result,EXCLUDED.data);
 GET DIAGNOSTICS v_changed=ROW_COUNT;
 DELETE FROM public.standings st WHERE st.season_id=v_season AND st.provider_standing_id IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_payload->'rows') r WHERE (r->>'id')::bigint=st.provider_standing_id);
 RETURN jsonb_build_object('season_id',v_season,'provider_rows',v_total,'changed',v_changed,'replaced_legacy',v_removed);
END;$fn$;
REVOKE ALL ON FUNCTION public.winalyze_sync_standings_v1(jsonb) FROM PUBLIC,anon,authenticated;
COMMIT;
