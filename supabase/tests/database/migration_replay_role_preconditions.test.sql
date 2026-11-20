BEGIN;

SELECT plan(3);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'historical SHB-06 writer role exists for the replay'
);

SELECT ok(
  (SELECT NOT rolcanlogin AND NOT rolinherit AND NOT rolsuper AND NOT rolbypassrls
   FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'SHB-06 replay role is NOLOGIN/NOINHERIT and has no superuser or BYPASSRLS privilege'
);

SELECT ok(
  (SELECT NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication
   FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'SHB-06 writer role has no database, role-management, or replication privileges'
);

SELECT * FROM finish();
ROLLBACK;
