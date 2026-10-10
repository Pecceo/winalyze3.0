from __future__ import annotations

import importlib.util
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from producer_database import ProducerDsn, ProducerIdentity, ProducerIdentityError
import limited_producer
from limited_producer import OperationallyLimitedDatabase, operational_cap
from producer_wave2a import score_wave2a_bound_feature_snapshot
from producer_runtime import ProducerBatchRunner


class FakeDatabase:
    def __init__(self, claims: list[dict[str, object]]) -> None:
        self.claims = list(claims)
        self.closed: tuple[str, str] | None = None
        self.persisted = 0

    def runtime_identity(self) -> object:
        return object()

    def begin_batch(self, _release: str, _manifest: str) -> dict[str, object]:
        return {"batch_id": "00000000-0000-4000-8000-000000000001", "cutoff_at": "2026-09-21T00:00:00Z", "max_claims": 20}

    def claim_next(self, _batch_id: str) -> dict[str, object] | None:
        return self.claims.pop(0) if self.claims else None

    def read_attempt(self, claim_attempt_id: str) -> dict[str, object]:
        return {"attempt_id": claim_attempt_id, "source_revision_set_hash": "a" * 64}

    def read_frozen_source_rows(self, _claim_attempt_id: str) -> list[dict[str, object]]:
        return []

    def bind_feature_snapshot(self, _claim_attempt_id: str, _feature_snapshot_id: str) -> None:
        return None

    def record_scorer_success(self, _claim_attempt_id: str) -> None:
        return None

    def persist_emission(self, _claim_attempt_id: str, _output: object) -> str:
        self.persisted += 1
        return "00000000-0000-4000-8000-000000000099"

    def finalize_failure(self, _claim_attempt_id: str, _classification: str, _retryable: bool) -> str:
        return "TERMINAL_FAILED"

    def close_batch(self, batch_id: str, status: str) -> None:
        self.closed = (batch_id, status)


def claim(fixture_id: int) -> dict[str, object]:
    return {
        "claim_attempt_id": f"00000000-0000-4000-8000-{fixture_id:012d}",
        "fixture_id": fixture_id,
        "schedule_ledger_id": fixture_id,
        "source_ledger_ids": [fixture_id],
    }


class ProducerContractTests(unittest.TestCase):
    def test_limited_entrypoint_uses_certified_wave2a_scorer(self) -> None:
        self.assertIs(
            limited_producer.score_wave2a_bound_feature_snapshot,
            score_wave2a_bound_feature_snapshot,
        )

    def test_dsn_requires_dedicated_pooler_role_and_tls(self) -> None:
        value = "postgresql://compare_v2_producer_runner_login.project:secret@pooler.example:5432/postgres?sslmode=require"
        parsed = ProducerDsn.from_environment({"COMPARE_V2_PRODUCER_DSN": value})
        self.assertEqual(parsed.username, "compare_v2_producer_runner_login.project")
        with self.assertRaises(ProducerIdentityError):
            ProducerDsn.from_environment({"COMPARE_V2_PRODUCER_DSN": value.replace("compare_v2_producer", "postgres")})

    def test_identity_rejects_admin_capability(self) -> None:
        identity = ProducerIdentity("compare_v2_producer_runner_login", "compare_v2_producer_runner_login", True, False, False, False, True)
        with self.assertRaises(ProducerIdentityError):
            identity.validate("compare_v2_producer_runner_login.project")

    def test_finite_sequential_batch_exits_at_empty_queue(self) -> None:
        database = FakeDatabase([claim(1), claim(2)])
        runner = ProducerBatchRunner(
            database,
            release_id="compare_v2_producer_1_0_0",
            package_manifest_sha256="a" * 64,
            feature_snapshot_builder=lambda *_: {"feature_snapshot_id": "b" * 64},
            scorer=lambda *_: {
                "selector_outputs": {}, "selector_status_summary": {},
                "availability_notes": [], "provenance_root_hash": "c" * 64,
            },
        )
        result = runner.run()
        self.assertEqual(result.processed, 2)
        self.assertEqual(result.emitted, 2)
        self.assertEqual(database.persisted, 2)
        self.assertEqual(database.closed[1], "COMPLETED")

    def test_deterministic_failure_stops_without_internal_retry(self) -> None:
        database = FakeDatabase([claim(1), claim(2)])
        runner = ProducerBatchRunner(
            database,
            release_id="compare_v2_producer_1_0_0",
            package_manifest_sha256="a" * 64,
            feature_snapshot_builder=lambda *_: (_ for _ in ()).throw(ValueError("bad")),
            scorer=lambda *_: {},
        )
        result = runner.run()
        self.assertEqual(result.processed, 1)
        self.assertEqual(result.failed_terminal, 1)
        self.assertEqual(len(database.claims), 1)
        self.assertEqual(database.closed[1], "FAILED_TERMINAL")

    def test_operational_limit_reduces_certified_batch_without_reordering(self) -> None:
        database = FakeDatabase([claim(1), claim(2)])
        limited = OperationallyLimitedDatabase(database, 1)
        runner = ProducerBatchRunner(
            limited,
            release_id="compare_v2_producer_1_0_0",
            package_manifest_sha256="a" * 64,
            feature_snapshot_builder=lambda *_: {"feature_snapshot_id": "b" * 64},
            scorer=lambda *_: {
                "selector_outputs": {}, "selector_status_summary": {},
                "availability_notes": [], "provenance_root_hash": "c" * 64,
            },
        )
        result = runner.run()
        self.assertEqual(result.processed, 1)
        self.assertEqual(result.fixtures, (1,))
        self.assertEqual(len(database.claims), 1)
        self.assertEqual(database.persisted, 1)

    def test_scheduler_cap_three_never_requests_a_fourth_claim(self) -> None:
        database = FakeDatabase([claim(1), claim(2), claim(3), claim(4)])
        limited = OperationallyLimitedDatabase(database, 3)
        runner = ProducerBatchRunner(
            limited,
            release_id="compare_v2_producer_1_2_0",
            package_manifest_sha256="a" * 64,
            feature_snapshot_builder=lambda *_: {"feature_snapshot_id": "b" * 64},
            scorer=lambda *_: {
                "selector_outputs": {}, "selector_status_summary": {},
                "availability_notes": [], "provenance_root_hash": "c" * 64,
            },
        )
        result = runner.run()
        self.assertEqual(result.processed, 3)
        self.assertEqual(result.fixtures, (1, 2, 3))
        self.assertEqual(len(database.claims), 1)
        self.assertEqual(database.persisted, 3)
        self.assertEqual(database.closed[1], "COMPLETED")

    def test_operational_limit_cannot_exceed_certified_release_maximum(self) -> None:
        self.assertEqual(operational_cap("1"), 1)
        self.assertEqual(operational_cap("20"), 20)
        with self.assertRaises(Exception):
            operational_cap("21")


if __name__ == "__main__":
    unittest.main()
