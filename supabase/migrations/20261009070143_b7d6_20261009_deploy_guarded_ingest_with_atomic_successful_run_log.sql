
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
DO $deploy$
DECLARE
  v_backup private.winai_b7d6_ingest_restore_points%ROWTYPE;
  v_live text;
  v_stage text;
  v_staging_header text :=
    'CREATE OR REPLACE FUNCTION public.ingest_premium_odds_logged_candidate(p_payload jsonb)';
BEGIN
  SELECT * INTO STRICT v_backup
  FROM private.winai_b7d6_ingest_restore_points
  WHERE version='BEFORE_B7D6_OPTIMIZATION_20261009';

  v_live := pg_get_functiondef('public.ingest_premium_odds_payload(jsonb)'::regprocedure);
  v_stage := pg_get_functiondef('public.ingest_premium_odds_logged_candidate(jsonb)'::regprocedure);

  IF md5(replace(v_backup.function_source, E'\r', '')) <> 'b738323b1aa23db7ba3879c4e4f75153'
     OR v_backup.source_md5 NOT IN ('be64c870b39cec016ee52688c26be19b', 'b738323b1aa23db7ba3879c4e4f75153')
     OR md5(replace(v_live, E'\r', '')) <> 'b738323b1aa23db7ba3879c4e4f75153'
     OR md5(replace(v_stage, E'\r', '')) <> '6e48a4e1bdbac37720b914f45ad35128'
     OR position(v_staging_header IN v_stage) <> 1
     OR (SELECT pg_get_userbyid(proowner) FROM pg_proc
         WHERE oid='public.ingest_premium_odds_payload(jsonb)'::regprocedure) <> 'postgres'
     OR (SELECT count(*) FROM pg_trigger
         WHERE tgrelid='public.premium_odds'::regclass
           AND tgname LIKE 'trg_b7d6_%' AND tgenabled='O') <> 2
     OR NOT has_function_privilege('service_role','public.ingest_premium_odds_logged_candidate(jsonb)','EXECUTE')
  THEN
    RAISE EXCEPTION 'B7D6_DEPLOY_BLOCKED: source/backup/stage/grant/trigger parity failed';
  END IF;

  v_stage := replace(v_stage,
    v_staging_header,
    'CREATE OR REPLACE FUNCTION public.ingest_premium_odds_payload(p_payload jsonb)');
  EXECUTE v_stage;

  IF (SELECT pg_get_userbyid(proowner)
      FROM pg_proc WHERE oid='public.ingest_premium_odds_payload(jsonb)'::regprocedure) <> 'postgres'
     OR NOT has_function_privilege('service_role','public.ingest_premium_odds_payload(jsonb)','EXECUTE')
     OR position('shadow.odds_ingest_runs' IN pg_get_functiondef('public.ingest_premium_odds_payload(jsonb)'::regprocedure)) = 0
  THEN
    RAISE EXCEPTION 'B7D6_DEPLOY_BLOCKED: post-install parity failed';
  END IF;
END $deploy$;
