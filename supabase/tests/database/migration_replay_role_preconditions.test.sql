BEGIN;

SELECT plan(3);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'historical SHB-06 writer role exists for the replay'
);

SELECT ok(
  (SELECT rolcanlogin AND NOT rolinherit AND NOT rolsuper AND NOT rolbypassrls
   FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'SHB-06 writer role has the observed login/inheritance and safe privilege state'
);

SELECT ok(
  (SELECT NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication
   FROM pg_roles WHERE rolname = 'winai_shots_sot_paper_writer'),
  'SHB-06 writer role has no database, role-management, or replication privileges'
);

SELECT * FROM finish();
ROLLBACK;
