BEGIN;
CREATE TABLE app18.lineup_source_watermark (
 fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
 observed_at timestamptz NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE app18.lineup_source_watermark ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.lineup_source_watermark FROM PUBLIC,anon,authenticated;
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies=off;
CREATE FUNCTION public.app18_sync_lineups_guarded_v1(
 p_fixture_id bigint,p_rows jsonb,p_observed_at timestamptz,p_provider_count integer
) RETURNS TABLE (
 fixture_id bigint,raw_rows bigint,input_rows bigint,duplicate_rows bigint,
 upserted_rows bigint,missing_player_rows bigint,missing_player_ids jsonb,
 final_rows bigint,status text
) LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
#variable_conflict use_column
DECLARE
 v_dedup jsonb;v_missing jsonb;v_unknown int;v_count int;v_record_count int;
BEGIN
 IF p_fixture_id IS NULL OR p_fixture_id<1 OR p_fixture_id>2147483647
    OR jsonb_typeof(p_rows)<>'array' OR jsonb_array_length(p_rows)>250
    OR p_provider_count IS NULL OR p_provider_count<0 OR p_provider_count>250
    OR p_observed_at IS NULL OR p_observed_at>clock_timestamp()+interval '2 minutes'
    OR p_observed_at<clock_timestamp()-interval '30 minutes' THEN
   RAISE EXCEPTION 'APP18 lineup invalid fixture/count/observation';
 END IF;
 IF EXISTS (
   SELECT 1 FROM jsonb_array_elements(p_rows) j(value)
   WHERE jsonb_typeof(j.value)<>'object'
       OR coalesce(j.value->>'fixture_id','')<>p_fixture_id::text
       OR coalesce(j.value->>'player_id','') !~ '^[1-9][0-9]+$'
       OR coalesce(j.value->>'team_id','') !~ '^[1-9][0-9]+$'
 ) THEN
   RAISE EXCEPTION 'APP18 lineup rows contain invalid IDs';
 END IF;
 raw_rows:=jsonb_array_length(p_rows);
 IF p_provider_count<raw_rows THEN
   RAISE EXCEPTION 'APP18 lineup provider_count smaller than payload';
 END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(z) ORDER BY z.player_id),'[]'::jsonb)
 INTO v_dedup
 FROM (
   SELECT DISTINCT ON(r.player_id) r.*
   FROM jsonb_to_recordset(p_rows)
      AS r(fixture_id bigint,player_id bigint,team_id bigint,
           formation_field varchar,type_id integer)
   ORDER BY r.player_id,r.team_id,r.type_id
 ) z;
 input_rows:=jsonb_array_length(v_dedup);
 duplicate_rows:=raw_rows-input_rows;
 upserted_rows:=0;missing_player_rows:=0;missing_player_ids:='[]'::jsonb;
 fixture_id:=p_fixture_id;
 PERFORM pg_advisory_xact_lock(199412,p_fixture_id::integer);
 SELECT count(*) INTO v_record_count FROM public.lineups l WHERE l.fixture_id=p_fixture_id;
 final_rows:=v_record_count;
 IF raw_rows=0 OR p_provider_count=0 THEN
   status:='refused_empty_payload';RETURN NEXT;RETURN;
 END IF;
 IF p_provider_count>raw_rows THEN
   status:='partial_retry_needed';missing_player_rows:=p_provider_count-raw_rows;
   RETURN NEXT;RETURN;
 END IF;
 SELECT coalesce(jsonb_agg(j.player_id),'[]'::jsonb),count(*)
 INTO v_missing,v_unknown
 FROM (
   SELECT z.player_id FROM jsonb_to_recordset(v_dedup)
     AS z(fixture_id bigint,player_id bigint,team_id bigint,
          formation_field varchar,type_id integer)
   LEFT JOIN public.players p ON p.id=z.player_id WHERE p.id IS NULL
 ) j;
 IF v_unknown>0 THEN
   missing_player_rows:=v_unknown;missing_player_ids:=v_missing;
   status:='partial_retry_needed';RETURN NEXT;RETURN;
 END IF;
 IF EXISTS (
   SELECT 1 FROM jsonb_to_recordset(v_dedup)
     AS z(fixture_id bigint,player_id bigint,team_id bigint,
          formation_field varchar,type_id integer)
   LEFT JOIN public.teams t ON t.id=z.team_id
   LEFT JOIN public.type ty ON ty.id=z.type_id
   WHERE t.id IS NULL OR ty.id IS NULL OR z.type_id IS NULL
 ) THEN
   RAISE EXCEPTION 'APP18 lineup unknown team/type ID -- data preserved';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.fixtures f WHERE f.id=p_fixture_id::integer) THEN
   RAISE EXCEPTION 'APP18 lineup unknown fixture';
 END IF;
 INSERT INTO app18.lineup_source_watermark(fixture_id,observed_at)
 VALUES(p_fixture_id::integer,p_observed_at)
 ON CONFLICT(fixture_id) DO UPDATE
 SET observed_at=excluded.observed_at,accepted_at=clock_timestamp()
 WHERE excluded.observed_at>app18.lineup_source_watermark.observed_at;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count=0 THEN status:='complete';RETURN NEXT;RETURN;END IF;
 DELETE FROM public.lineups l WHERE l.fixture_id=p_fixture_id
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_to_recordset(v_dedup)
      AS z(fixture_id bigint,player_id bigint,team_id bigint,
           formation_field varchar,type_id integer)
    WHERE z.player_id=l.player_id
  );
 INSERT INTO public.lineups AS dest
  (fixture_id,player_id,team_id,formation_field,type_id)
 SELECT z.fixture_id,z.player_id,z.team_id,z.formation_field,z.type_id
 FROM jsonb_to_recordset(v_dedup)
   AS z(fixture_id bigint,player_id bigint,team_id bigint,
        formation_field varchar,type_id integer)
 ON CONFLICT(fixture_id,player_id) DO UPDATE SET
    team_id=excluded.team_id,formation_field=excluded.formation_field,type_id=excluded.type_id
 WHERE (dest.team_id,dest.formation_field,dest.type_id)
    IS DISTINCT FROM (excluded.team_id,excluded.formation_field,excluded.type_id);
 GET DIAGNOSTICS v_count=ROW_COUNT;
 upserted_rows:=v_count;final_rows:=input_rows;status:='complete';
 RETURN NEXT;
END;
$fn$;
REVOKE ALL ON FUNCTION public.app18_sync_lineups_guarded_v1(bigint,jsonb,timestamptz,integer)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app18_sync_lineups_guarded_v1(bigint,jsonb,timestamptz,integer)
 TO postgres;
COMMIT;
