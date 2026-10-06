from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
REPOSITORY_ROOT = ROOT.parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(REPOSITORY_ROOT / "runtime" / "compare-v2-producer"))

from recover_claim import canonical_uuid  # noqa: E402
from recovery_database import ExactClaimRecoveryDatabase  # noqa: E402
from recovery_package import verify  # noqa: E402


CLAIM_ID = "fa55a6e2-c6e6-499a-851a-41154192f624"


class RecoveryControlTests(unittest.TestCase):
    def test_package_hashes_are_locked(self) -> None:
        verify()

    def test_claim_id_must_be_canonical_uuid(self) -> None:
        self.assertEqual(canonical_uuid(CLAIM_ID), CLAIM_ID)
        with self.assertRaises(Exception):
            canonical_uuid(CLAIM_ID.upper())
        with self.assertRaises(Exception):
            canonical_uuid("not-a-uuid")

    def test_adapter_exposes_exactly_one_authorized_claim(self) -> None:
        database = mock.Mock()
        database.begin_batch.return_value = {
            "batch_id": "00000000-0000-0000-0000-000000000001",
            "cutoff_at": "2026-10-06T00:00:00Z",
            "max_claims": 20,
        }
        database.claim_authorized_retry.return_value = {
            "producer_claim_id": CLAIM_ID,
            "fixture_id": 19609606,
        }
        controlled = ExactClaimRecoveryDatabase(database, CLAIM_ID)

        batch = controlled.begin_batch("compare_v2_producer_1_1_1", "a" * 64)
        self.assertEqual(batch["max_claims"], 1)
        self.assertEqual(controlled.claim_next(str(batch["batch_id"]))["producer_claim_id"], CLAIM_ID)
        self.assertIsNone(controlled.claim_next(str(batch["batch_id"])))
        database.claim_authorized_retry.assert_called_once_with(str(batch["batch_id"]), CLAIM_ID)

    def test_adapter_rejects_release_policy_drift(self) -> None:
        database = mock.Mock()
        database.begin_batch.return_value = {
            "batch_id": "00000000-0000-0000-0000-000000000001",
            "cutoff_at": "2026-10-06T00:00:00Z",
            "max_claims": 4,
        }
        controlled = ExactClaimRecoveryDatabase(database, CLAIM_ID)
        with self.assertRaisesRegex(RuntimeError, "PRODUCER_RELEASE_BATCH_MAX_MISMATCH"):
            controlled.begin_batch("compare_v2_producer_1_1_1", "a" * 64)


if __name__ == "__main__":
    unittest.main()
