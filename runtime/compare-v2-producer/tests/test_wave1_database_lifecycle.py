"""Disposable end-to-end certification for the Wave 1 producer package.

The test is opt-in because it needs a disposable PostgreSQL DSN.  Every schema
and data mutation is enclosed in one transaction and rolled back.
"""
from __future__ import annotations

import os
import re
import sys
import unittest
from pathlib import Path
from unittest import mock


TEST_FILE = Path(__file__).resolve()
PACKAGE_ROOT = TEST_FILE.parents[1]
REPOSITORY_ROOT = TEST_FILE.parents[3]
FROZEN_CLOSURE = REPOSITORY_ROOT / "runtime" / "compare-v2-shadow" / "research" / "compare_v2"
sys.path.insert(0, str(PACKAGE_ROOT))
sys.path.insert(0, str(FROZEN_CLOSURE))

from producer_database import ProducerDatabase  # noqa: E402
from producer_runtime import ProducerBatchRunner  # noqa: E402
from producer_wave1 import score_wave1_bound_feature_snapshot  # noqa: E402
from shadow_runtime_composition import (  # noqa: E402
    build_bound_feature_snapshot,
    score_bound_feature_snapshot,
)


DISPOSABLE_DSN = os.environ.get("COMPARE_V2_DISPOSABLE_POSTGRES_DSN")
DISPOSABLE_SCHEMA_CURRENT = os.environ.get("COMPARE_V2_DISPOSABLE_SCHEMA_CURRENT") == "1"
V1_PACKAGE_MANIFEST_SHA256 = "21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f"
WAVE1_RELEASE_ID = "compare_v2_producer_1_1_1"
WAVE1_PACKAGE_MANIFEST_SHA256 = "69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3"


class _V1ProducerDatabase(ProducerDatabase):
    def persist_emission(self, claim_attempt_id: str, output: dict[str, object]) -> str:
        row = self._one(
            """
            select compare_v2.producer_persist_emission(
              %s::uuid,%s::jsonb,%s::jsonb,%s::jsonb,%s::text
            )
            """,
            (
                claim_attempt_id,
                self._json(output["selector_outputs"]),
                self._json(output["selector_status_summary"]),
                self._json(output.get("availability_notes", [])),
                output["provenance_root_hash"],
            ),
        )
        return str(row[0])


class _Wave1ProducerDatabase(ProducerDatabase):
    def persist_emission(self, claim_attempt_id: str, output: dict[str, object]) -> str:
        row = self._one(
            """
            select compare_v2.producer_persist_emission_v2(
              %s::uuid,%s::jsonb,%s::jsonb,%s::jsonb,%s::text
            )
            """,
            (
                claim_attempt_id,
                self._json(output["selector_outputs"]),
                self._json(output["selector_status_summary"]),
                self._json(output.get("availability_notes", [])),
                output["provenance_root_hash"],
            ),
        )
        return str(row[0])


def _transaction_body(path: Path) -> str:
    sql = path.read_text(encoding="utf-8")
    sql = re.sub(r"^\s*begin;\s*", "", sql, count=1, flags=re.IGNORECASE)
    return re.sub(r"\s*commit;\s*$", "", sql, count=1, flags=re.IGNORECASE)


@unittest.skipUnless(DISPOSABLE_DSN, "COMPARE_V2_DISPOSABLE_POSTGRES_DSN is not configured")
class Wave1DatabaseLifecycleTests(unittest.TestCase):
    def test_exact_package_completes_one_canonical_wave1_emission(self) -> None:
        import psycopg  # noqa: PLC0415

        migration = _transaction_body(
            REPOSITORY_ROOT
            / "supabase"
            / "migrations"
            / "20261006051434_compare_v2_wave1_market_serving.sql"
        )
        performance_patch_migration = _transaction_body(
            REPOSITORY_ROOT
            / "supabase"
            / "migrations"
            / "20261006094715_compare_v2_wave1_performance_patch_release.sql"
        )
        bootstrap = (
            PACKAGE_ROOT / "certification" / "hosted_disposable_bootstrap.sql"
        ).read_text(encoding="utf-8")
        seed = bootstrap[bootstrap.index("do $seed$") :]

        connection = psycopg.connect(DISPOSABLE_DSN, autocommit=False)
        try:
            with connection.cursor() as cursor:
                if not DISPOSABLE_SCHEMA_CURRENT:
                    cursor.execute(migration)
                    cursor.execute(performance_patch_migration)
                cursor.execute("set local session_replication_role=replica")
                cursor.execute(seed)
                cursor.execute("set local session_replication_role=origin")
                cursor.execute("set local role compare_v2_producer_runner_login")

            database = _Wave1ProducerDatabase(
                connection,
                expected_username="compare_v2_producer_runner_login.disposable",
            )
            with connection.cursor() as cursor:
                cursor.execute("select current_user::text")
                self.assertEqual(cursor.fetchone()[0], "compare_v2_producer_runner_login")
            # The disposable connection began as the local control-plane role,
            # so session_user remains postgres after SET ROLE. Hosted pooler
            # login identity was certified separately; this test exercises the
            # exact runtime role's API and full lifecycle without weakening it.
            v1_database = _V1ProducerDatabase(
                connection,
                expected_username="compare_v2_producer_runner_login.disposable",
            )
            with mock.patch.object(v1_database, "runtime_identity", return_value=None):
                v1_result = ProducerBatchRunner(
                    v1_database,
                    release_id="compare_v2_producer_1_0_0",
                    package_manifest_sha256=V1_PACKAGE_MANIFEST_SHA256,
                    feature_snapshot_builder=build_bound_feature_snapshot,
                    scorer=score_bound_feature_snapshot,
                ).run()
            self.assertEqual((v1_result.processed, v1_result.emitted), (1, 1))
            with connection.cursor() as cursor:
                cursor.execute("reset role")
                cursor.execute(
                    """
                    select emission_id from compare_v2.forecast_emissions
                    where fixture_id=990102 order by forecast_emitted_at desc limit 1
                    """
                )
                v1_emission_id = cursor.fetchone()[0]
                cursor.execute("set local role compare_v2_producer_runner_login")

            with mock.patch.object(database, "runtime_identity", return_value=None):
                result = ProducerBatchRunner(
                    database,
                    release_id=WAVE1_RELEASE_ID,
                    package_manifest_sha256=WAVE1_PACKAGE_MANIFEST_SHA256,
                    feature_snapshot_builder=build_bound_feature_snapshot,
                    scorer=score_wave1_bound_feature_snapshot,
                ).run()

            self.assertEqual(result.status, "COMPLETED")
            self.assertEqual(result.processed, 1)
            self.assertEqual(result.emitted, 1)
            self.assertEqual(result.failed_retryable, 0)
            self.assertEqual(result.failed_terminal, 0)

            with connection.cursor() as cursor:
                cursor.execute("reset role")
                cursor.execute(
                    """
                    select readiness,serving_contract_version,
                           (select count(*) from jsonb_object_keys(markets)),emission_id
                    from public.get_compare_v2_fixture_payload_v2(990102)
                    """
                )
                row = cursor.fetchone()
                self.assertIsNotNone(row)
                self.assertEqual(row[0], "READY")
                self.assertEqual(row[1], "2.0.0")
                self.assertEqual(row[2], 16)
                self.assertNotEqual(row[3], v1_emission_id)
                cursor.execute(
                    """
                    select event_type
                    from compare_v2.forecast_emission_events
                    where emission_id=%s
                    order by recorded_at desc,id desc limit 1
                    """,
                    (v1_emission_id,),
                )
                self.assertEqual(cursor.fetchone()[0], "invalidated")
                cursor.execute(
                    "select count(*) from public.get_compare_v2_fixture_payload(990102)"
                )
                self.assertEqual(cursor.fetchone()[0], 0)
                cursor.execute(
                    """
                    select count(*),count(distinct selector->>'selector_id')
                    from compare_v2.forecast_emissions e
                    cross join lateral jsonb_array_elements(
                      e.selector_outputs->'wave1_selectors'
                    ) selector
                    where e.emission_id=%s
                    """,
                    (row[3],),
                )
                self.assertEqual(cursor.fetchone(), (8, 8))
        finally:
            connection.rollback()
            connection.close()


if __name__ == "__main__":
    unittest.main()
