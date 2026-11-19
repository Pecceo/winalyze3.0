BEGIN;

SELECT plan(8);

SELECT has_table(
  'app18',
  'canary_baseline_backup',
  'APP-18 canary baseline backup table is available after replay'
);

SELECT is(
  (SELECT count(*) FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  1::bigint,
  'APP-18 replay creates exactly one local backup for the historical canary'
);

SELECT is(
  (SELECT snapshot #>> '{fixture,id}' FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  '19713532',
  'local backup contains the fixture ID attested by production history'
);

SELECT is(
  (SELECT (snapshot #>> '{fixture,date}')::timestamptz FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  '2026-10-28T17:30:00Z'::timestamptz,
  'local backup contains the historically attested kickoff'
);

SELECT is(
  (SELECT snapshot #>> '{fixture,status}' FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  'NS',
  'local backup contains the historically attested prematch status'
);

SELECT is(
  (SELECT snapshot_md5 FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  (SELECT md5(snapshot::text) FROM app18.canary_baseline_backup WHERE fixture_id = 19713532),
  'local backup checksum matches the locally generated snapshot'
);

SELECT is(
  (SELECT array_agg(fixture_id ORDER BY fixture_id) FROM app18.canary_fixtures),
  ARRAY[19713532],
  'canary scope contains only the historically attested fixture'
);

SELECT ok(
  (SELECT capture_enabled AND NOT broadcast_enabled FROM app18.runtime_flags WHERE singleton),
  'canary capture remains enabled with broadcast disabled'
);

SELECT * FROM finish();
ROLLBACK;
