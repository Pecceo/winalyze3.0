"""Execute one exact, pre-authorized cross-release recovery attempt."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from uuid import UUID


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
PRODUCER_ROOT = REPOSITORY_ROOT / "runtime" / "compare-v2-producer"
FROZEN_CLOSURE = REPOSITORY_ROOT / "runtime" / "compare-v2-shadow" / "research" / "compare_v2"
sys.path.insert(0, str(PRODUCER_ROOT))
sys.path.insert(0, str(FROZEN_CLOSURE))

from producer_database import ProducerDatabaseError  # noqa: E402
from producer_package import PACKAGE_MANIFEST_SHA256, PRODUCER_RELEASE_ID, verify as verify_producer  # noqa: E402
from producer_runtime import ProducerBatchRunner  # noqa: E402
from producer_wave1 import score_wave1_bound_feature_snapshot  # noqa: E402
from shadow_runtime_composition import build_bound_feature_snapshot  # noqa: E402
from recovery_database import ExactClaimRecoveryDatabase, RecoveryProducerDatabase  # noqa: E402
from recovery_package import verify as verify_recovery  # noqa: E402


def canonical_uuid(value: str) -> str:
    try:
        parsed = UUID(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError("claim id must be a UUID") from error
    if str(parsed) != value:
        raise argparse.ArgumentTypeError("claim id must use canonical UUID form")
    return str(parsed)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--claim-id", required=True, type=canonical_uuid)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    database: RecoveryProducerDatabase | None = None
    try:
        verify_producer()
        verify_recovery()
        database = RecoveryProducerDatabase.from_environment()
        controlled = ExactClaimRecoveryDatabase(database, args.claim_id)
        result = ProducerBatchRunner(
            controlled,
            release_id=PRODUCER_RELEASE_ID,
            package_manifest_sha256=PACKAGE_MANIFEST_SHA256,
            feature_snapshot_builder=build_bound_feature_snapshot,
            scorer=score_wave1_bound_feature_snapshot,
        ).run()
    except (ProducerDatabaseError, OSError, RuntimeError, ValueError):
        print(json.dumps({"recovery_status": "BLOCKED_RUNTIME_ERROR"}, sort_keys=True))
        return 2
    except Exception:
        print(json.dumps({"recovery_status": "BLOCKED_UNEXPECTED_ERROR"}, sort_keys=True))
        return 2
    finally:
        if database is not None:
            database.close()

    print(json.dumps({
        "recovery_status": result.status,
        "batch_id": result.batch_id,
        "processed": result.processed,
        "emitted": result.emitted,
        "failed_retryable": result.failed_retryable,
        "failed_terminal": result.failed_terminal,
        "fixture_count": len(result.fixtures),
    }, sort_keys=True))
    return 0 if result.status == "COMPLETED" else 2


if __name__ == "__main__":
    raise SystemExit(main())
