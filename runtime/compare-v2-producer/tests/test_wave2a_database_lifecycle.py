"""Disposable end-to-end certification for the Wave 2A fouls-only bundle."""
from __future__ import annotations

import os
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
from producer_package import PACKAGE_MANIFEST_SHA256, PRODUCER_RELEASE_ID  # noqa: E402
from producer_runtime import ProducerBatchRunner  # noqa: E402
from producer_wave2a import (  # noqa: E402
    FAILED_WAVE2_SELECTORS,
    FOULS_PACKAGE_HASH,
    score_wave2a_bound_feature_snapshot,
)
from shadow_runtime_composition import build_bound_feature_snapshot  # noqa: E402


DISPOSABLE_DSN = os.environ.get("COMPARE_V2_DISPOSABLE_POSTGRES_DSN")


@unittest.skipUnless(DISPOSABLE_DSN, "COMPARE_V2_DISPOSABLE_POSTGRES_DSN is not configured")
class Wave2ADatabaseLifecycleTests(unittest.TestCase):
    def test_fouls_only_bundle_persists_and_serves_without_failed_markets(self) -> None:
        import psycopg  # noqa: PLC0415

        bootstrap = (
            PACKAGE_ROOT / "certification" / "hosted_disposable_bootstrap.sql"
        ).read_text(encoding="utf-8")
        seed = bootstrap[bootstrap.index("do $seed$") :]
        connection = psycopg.connect(DISPOSABLE_DSN, autocommit=False)
        try:
            with connection.cursor() as cursor:
                cursor.execute("set local session_replication_role=replica")
                cursor.execute(seed)
                cursor.execute("set local session_replication_role=origin")
                cursor.execute("set local role compare_v2_producer_runner_login")

            database = ProducerDatabase(
                connection,
                expected_username="compare_v2_producer_runner_login.disposable",
            )
            with mock.patch.object(database, "runtime_identity", return_value=None):
                result = ProducerBatchRunner(
                    database,
                    release_id=PRODUCER_RELEASE_ID,
                    package_manifest_sha256=PACKAGE_MANIFEST_SHA256,
                    feature_snapshot_builder=build_bound_feature_snapshot,
                    scorer=score_wave2a_bound_feature_snapshot,
                ).run()
            self.assertEqual(result.status, "COMPLETED")
            self.assertEqual((result.processed, result.emitted), (1, 1))

            with connection.cursor() as cursor:
                cursor.execute("reset role")
                cursor.execute(
                    """
                    select serving_contract_version,readiness,markets,emission_id
                    from public.get_compare_v2_fixture_payload_v3(990102)
                    """
                )
                row = cursor.fetchone()
                self.assertIsNotNone(row)
                self.assertEqual((row[0], row[1]), ("3.0.0", "READY"))
                markets = row[2]
                self.assertEqual(len(markets), 17)
                self.assertEqual(markets["fouls"]["package_hash"], FOULS_PACKAGE_HASH)
                self.assertEqual(markets["fouls"]["selector_id"], "fouls")
                self.assertTrue(FAILED_WAVE2_SELECTORS.isdisjoint(markets))
                self.assertTrue(
                    {"shots", "shots_on_target"}.isdisjoint(markets)
                )
                cursor.execute(
                    "select count(*) from jsonb_object_keys((select markets from public.get_compare_v2_fixture_payload_v2(990102)))"
                )
                self.assertEqual(cursor.fetchone()[0], 16)
                cursor.execute(
                    """
                    select
                      has_function_privilege('authenticated','public.get_compare_v2_fixture_payload_v3(integer)','EXECUTE'),
                      has_function_privilege('anon','public.get_compare_v2_fixture_payload_v3(integer)','EXECUTE'),
                      has_function_privilege('service_role','public.get_compare_v2_fixture_payload_v3(integer)','EXECUTE'),
                      has_function_privilege('compare_v2_producer_runtime','compare_v2.producer_persist_emission_v3(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
                      has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_persist_emission_v3(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
                      has_table_privilege('authenticated','compare_v2.forecast_emissions','SELECT'),
                      has_table_privilege('anon','compare_v2.forecast_emissions','SELECT')
                    """
                )
                self.assertEqual(
                    cursor.fetchone(),
                    (True, False, False, True, True, False, False),
                )
        finally:
            connection.rollback()
            connection.close()


if __name__ == "__main__":
    unittest.main()
