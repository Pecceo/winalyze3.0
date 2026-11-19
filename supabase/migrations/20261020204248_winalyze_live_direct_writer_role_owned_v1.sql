BEGIN;
SET LOCAL ROLE winai_function_owner;
CREATE OR REPLACE FUNCTION public.winalyze_sync_live_fixture_v1(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $fn$
DECLARE
 v_id integer; v_f jsonb; v_stat jsonb; v_players jsonb;
 v_set text; v_where text; v_count integer;
 v_ev integer:=0; v_ms integer:=0; v_lu integer:=0; v_ps integer:=0; v_sl integer:=0;
 v_missing integer:=0;
BEGIN
 v_f := p_payload->'fixture';
 IF jsonb_typeof(v_f)<>'object' THEN RAISE EXCEPTION 'Live: fixture non valida'; END IF;
 v_id:=NULLIF(v_f->>'id','')::integer;
 IF v_id IS NULL THEN RAISE EXCEPTION 'Live fixture_id assente'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.fixtures WHERE id=v_id) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unknown_fixture'); END IF;
 PERFORM pg_advisory_xact_lock(199412,v_id);
 IF EXISTS(SELECT 1 FROM public.processed_fixtures pf WHERE pf.fixture_id=v_id AND pf.status IN ('complete','closed_partial')) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','already_consolidated'); END IF;
 UPDATE public.fixtures f SET
  status=COALESCE(NULLIF(v_f->>'status',''),f.status),
  score_home=COALESCE((v_f->>'score_home')::integer,f.score_home),
  score_away=COALESCE((v_f->>'score_away')::integer,f.score_away),
  ht_home=COALESCE((v_f->>'ht_home')::integer,f.ht_home),
  ht_away=COALESCE((v_f->>'ht_away')::integer,f.ht_away),
  live_minute=COALESCE((v_f->>'live_minute')::integer,f.live_minute),
  live_extra_minute=COALESCE((v_f->>'live_extra_minute')::integer,f.live_extra_minute),
  live_period_id=COALESCE((v_f->>'live_period_id')::bigint,f.live_period_id),
  live_payload=COALESCE(v_f->'raw',f.live_payload),live_updated_at=now()
 WHERE f.id=v_id AND
  (f.status,f.score_home,f.score_away,f.ht_home,f.ht_away,f.live_minute,f.live_extra_minute,f.live_period_id,f.live_payload)
  IS DISTINCT FROM
  (COALESCE(NULLIF(v_f->>'status',''),f.status),
   COALESCE((v_f->>'score_home')::integer,f.score_home),COALESCE((v_f->>'score_away')::integer,f.score_away),
   COALESCE((v_f->>'ht_home')::integer,f.ht_home),COALESCE((v_f->>'ht_away')::integer,f.ht_away),
   COALESCE((v_f->>'live_minute')::integer,f.live_minute),COALESCE((v_f->>'live_extra_minute')::integer,f.live_extra_minute),
   COALESCE((v_f->>'live_period_id')::bigint,f.live_period_id),COALESCE(v_f->'raw',f.live_payload));
 WITH src AS (
  SELECT * FROM jsonb_to_recordset(COALESCE(p_payload->'events','[]'::jsonb))
  AS z(id bigint,type integer,player_id bigint,related_player_id bigint,info text,minute integer,extra_minute integer,participant_id bigint,raw_event jsonb)
 ), e AS (
  SELECT z.id,v_id::bigint fixture_id,z.type,
    CASE WHEN a.id IS NOT NULL THEN z.player_id ELSE NULL END player_id,
    CASE WHEN b.id IS NOT NULL THEN z.related_player_id ELSE NULL END related_player_id,
    z.info,z.minute,z.extra_minute,CASE WHEN t.id IS NOT NULL THEN z.participant_id ELSE NULL END participant_id,z.raw_event
  FROM src z JOIN public.type ty ON ty.id=z.type
  LEFT JOIN public.players a ON a.id=z.player_id LEFT JOIN public.players b ON b.id=z.related_player_id
  LEFT JOIN public.teams t ON t.id=z.participant_id
  WHERE z.id>0
 ), w AS (
  INSERT INTO public.events AS dest (id,fixture_id,type,player_id,related_player_id,info,minute,extra_minute,participant_id,raw_event)
  SELECT id,fixture_id,type,player_id,related_player_id,info,minute,extra_minute,participant_id,raw_event FROM e WHERE true
  ON CONFLICT(id) DO UPDATE SET
   type=EXCLUDED.type,player_id=COALESCE(EXCLUDED.player_id,dest.player_id),
   related_player_id=COALESCE(EXCLUDED.related_player_id,dest.related_player_id),
   info=EXCLUDED.info,minute=EXCLUDED.minute,extra_minute=EXCLUDED.extra_minute,
   participant_id=COALESCE(EXCLUDED.participant_id,dest.participant_id),raw_event=EXCLUDED.raw_event
  WHERE dest.fixture_id=EXCLUDED.fixture_id AND
   (dest.type,dest.player_id,dest.related_player_id,dest.info,dest.minute,dest.extra_minute,dest.participant_id,dest.raw_event)
   IS DISTINCT FROM
   (EXCLUDED.type,COALESCE(EXCLUDED.player_id,dest.player_id),COALESCE(EXCLUDED.related_player_id,dest.related_player_id),
    EXCLUDED.info,EXCLUDED.minute,EXCLUDED.extra_minute,COALESCE(EXCLUDED.participant_id,dest.participant_id),EXCLUDED.raw_event)
  RETURNING id
 ) SELECT count(*) INTO v_ev FROM w;
 WITH src AS (
  SELECT * FROM jsonb_to_recordset(COALESCE(p_payload->'lineups','[]'::jsonb))
  AS z(player_id bigint,team_id bigint,formation_field varchar,type_id integer)
 ), eligible AS (
  SELECT v_id::bigint fixture_id,z.player_id,z.team_id,z.formation_field,
    CASE WHEN ty.id IS NOT NULL THEN z.type_id ELSE NULL END type_id
  FROM src z JOIN public.players p ON p.id=z.player_id JOIN public.teams t ON t.id=z.team_id
  LEFT JOIN public.type ty ON ty.id=z.type_id
 ), w AS (
  INSERT INTO public.lineups AS dest (fixture_id,player_id,team_id,formation_field,type_id)
  SELECT fixture_id,player_id,team_id,formation_field,type_id FROM eligible WHERE true
  ON CONFLICT(fixture_id,player_id) DO UPDATE SET
   team_id=EXCLUDED.team_id,formation_field=EXCLUDED.formation_field,type_id=EXCLUDED.type_id
  WHERE (dest.team_id,dest.formation_field,dest.type_id) IS DISTINCT FROM
        (EXCLUDED.team_id,EXCLUDED.formation_field,EXCLUDED.type_id)
  RETURNING player_id
 ) SELECT count(*) INTO v_lu FROM w;
 SELECT count(*) INTO v_missing FROM jsonb_array_elements(COALESCE(p_payload->'lineups','[]'::jsonb)) j
 WHERE j->>'player_id' ~ '^[0-9]+$' AND NOT EXISTS(SELECT 1 FROM public.players p WHERE p.id=(j->>'player_id')::bigint);
 v_stat := p_payload->'match_statistics';
 IF jsonb_typeof(v_stat)='object' AND v_stat <> '{}'::jsonb THEN
  SELECT string_agg(CASE WHEN col='extra_stats'
         THEN 'extra_stats=COALESCE(dest.extra_stats,''{}''::jsonb)||COALESCE(EXCLUDED.extra_stats,''{}''::jsonb)'
         ELSE format('%I=COALESCE(EXCLUDED.%I,dest.%I)',col,col,col) END,', '),
         string_agg(CASE WHEN col='extra_stats'
         THEN '(COALESCE(dest.extra_stats,''{}''::jsonb)||COALESCE(EXCLUDED.extra_stats,''{}''::jsonb)) IS DISTINCT FROM COALESCE(dest.extra_stats,''{}''::jsonb)'
         ELSE format('(EXCLUDED.%I IS NOT NULL AND dest.%I IS DISTINCT FROM EXCLUDED.%I)',col,col,col) END,' OR ')
  INTO v_set,v_where FROM (SELECT a.attname col FROM pg_attribute a
      WHERE a.attrelid='public.match_statistics'::regclass AND a.attnum>0 AND NOT a.attisdropped
      AND a.attname <> 'fixture_id' AND v_stat ? a.attname) q;
  IF v_set IS NOT NULL THEN
   EXECUTE format('INSERT INTO public.match_statistics AS dest SELECT * FROM jsonb_populate_record(NULL::public.match_statistics,$1) WHERE true ON CONFLICT(fixture_id) DO UPDATE SET %s WHERE %s RETURNING fixture_id',v_set,v_where)
   INTO v_count USING v_stat;
   v_ms := CASE WHEN v_count IS NULL THEN 0 ELSE 1 END;
  END IF;
 END IF;
 v_players := COALESCE(p_payload->'player_stats','[]'::jsonb);
 IF jsonb_typeof(v_players)='array' AND jsonb_array_length(v_players)>0 THEN
  SELECT string_agg(CASE WHEN col='extra_stats'
         THEN 'extra_stats=COALESCE(dest.extra_stats,''{}''::jsonb)||COALESCE(EXCLUDED.extra_stats,''{}''::jsonb)'
         ELSE format('%I=COALESCE(EXCLUDED.%I,dest.%I)',col,col,col) END,', '),
         string_agg(CASE WHEN col='extra_stats'
         THEN '(COALESCE(dest.extra_stats,''{}''::jsonb)||COALESCE(EXCLUDED.extra_stats,''{}''::jsonb)) IS DISTINCT FROM COALESCE(dest.extra_stats,''{}''::jsonb)'
         ELSE format('(EXCLUDED.%I IS NOT NULL AND dest.%I IS DISTINCT FROM EXCLUDED.%I)',col,col,col) END,' OR ')
  INTO v_set,v_where
  FROM (SELECT DISTINCT a.attname col FROM pg_attribute a
    JOIN LATERAL (SELECT DISTINCT jsonb_object_keys(j.value) key FROM jsonb_array_elements(v_players) j) k ON k.key=a.attname
    WHERE a.attrelid='public.player_stats_match'::regclass AND a.attnum>0 AND NOT a.attisdropped
    AND a.attname NOT IN ('fixture_id','player_id','created_at','updated_at')) q;
  IF v_set IS NOT NULL THEN
   EXECUTE format('WITH src AS (SELECT * FROM jsonb_populate_recordset(NULL::public.player_stats_match,$1)),
      eligible AS (SELECT s.* FROM src s JOIN public.players p ON p.id=s.player_id
       WHERE s.fixture_id=$2 AND (s.player_team_id IS NULL OR EXISTS(SELECT 1 FROM public.teams t WHERE t.id=s.player_team_id))),
      writes AS (INSERT INTO public.player_stats_match AS dest SELECT * FROM eligible WHERE true
      ON CONFLICT(fixture_id,player_id) DO UPDATE SET %s WHERE %s RETURNING player_id)
      SELECT count(*) FROM writes',v_set,v_where)
   INTO v_ps USING v_players,v_id;
  END IF;
 END IF;
 WITH src AS (SELECT * FROM jsonb_to_recordset(COALESCE(p_payload->'sidelined','[]'::jsonb))
   AS z(team_id bigint,player_id bigint,type_id bigint,category text)), w AS (
  INSERT INTO public.sidelined AS dest(fixture_id,team_id,player_id,type_id,category)
  SELECT v_id,z.team_id,z.player_id,z.type_id,z.category FROM src z
  JOIN public.teams t ON t.id=z.team_id JOIN public.players p ON p.id=z.player_id
  JOIN public.type ty ON ty.id=z.type_id WHERE true
  ON CONFLICT(fixture_id,team_id,player_id,type_id) DO UPDATE SET category=EXCLUDED.category,updated_at=now()
  WHERE dest.category IS DISTINCT FROM EXCLUDED.category RETURNING player_id
 ) SELECT count(*) INTO v_sl FROM w;
 RETURN jsonb_build_object('fixture_id',v_id,'events_changed',v_ev,'lineups_changed',v_lu,
   'match_statistics_changed',v_ms,'players_changed',v_ps,'sidelined_changed',v_sl,'unknown_players',v_missing);
END;$fn$;
REVOKE ALL ON FUNCTION public.winalyze_sync_live_fixture_v1(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.winalyze_sync_live_fixture_v1(jsonb) TO postgres;
COMMIT;
