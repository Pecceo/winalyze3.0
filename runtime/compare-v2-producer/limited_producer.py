"""Run the certified producer with an operational claim cap that can only reduce it."""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
FROZEN_RUNTIME_ROOT = REPOSITORY_ROOT / "runtime" / "compare-v2-shadow"
FROZEN_CLOSURE = FROZEN_RUNTIME_ROOT / "research" / "compare_v2"
sys.path.insert(0, str(FROZEN_CLOSURE))

from producer_database import ProducerDatabase, ProducerDatabaseError  # noqa: E402
from producer_package import PACKAGE_MANIFEST_SHA256, PRODUCER_RELEASE_ID, verify  # noqa: E402
from producer_runtime import ProducerBatchRunner  # noqa: E402
from shadow_runtime_composition import build_bound_feature_snapshot  # noqa: E402
from producer_wave2a import score_wave2a_bound_feature_snapshot  # noqa: E402


CERTIFIED_RELEASE_BATCH_MAX = 20


def operational_cap(value: str) -> int:
    try:
        parsed = int(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError("max claims must be an integer") from error
    if not 1 <= parsed <= CERTIFIED_RELEASE_BATCH_MAX:
        raise argparse.ArgumentTypeError("max claims must be between 1 and 20")
    return parsed


class OperationallyLimitedDatabase:
    """Delegate every certified DB operation while reducing the returned batch cap."""

    def __init__(self, database: ProducerDatabase, max_claims: int) -> None:
        self.database = database
        self.max_claims = max_claims
        self.release_max_claims: int | None = None
        self.identity_seconds = 0.0
        self.batch_open_seconds = 0.0
        self.batch_close_seconds = 0.0
        self.claim_seconds: list[float] = []
        self.fixture_seconds: list[float] = []
        self._fixture_started_at: float | None = None

    def __getattr__(self, name: str) -> Any:
        return getattr(self.database, name)

    def runtime_identity(self) -> object:
        started = time.monotonic()
        try:
            return self.database.runtime_identity()
        finally:
            self.identity_seconds += time.monotonic() - started

    def begin_batch(self, release_id: str, package_manifest_sha256: str) -> dict[str, object]:
        started = time.monotonic()
        try:
            batch = dict(self.database.begin_batch(release_id, package_manifest_sha256))
        finally:
            self.batch_open_seconds += time.monotonic() - started
        release_max = int(batch["max_claims"])
        if release_max != CERTIFIED_RELEASE_BATCH_MAX:
            raise RuntimeError("PRODUCER_RELEASE_BATCH_MAX_MISMATCH")
        self.release_max_claims = release_max
        batch["max_claims"] = min(self.max_claims, release_max)
        return batch

    def claim_next(self, batch_id: str) -> dict[str, object] | None:
        started = time.monotonic()
        try:
            claim = self.database.claim_next(batch_id)
        finally:
            self.claim_seconds.append(time.monotonic() - started)
        if claim is not None:
            self._fixture_started_at = time.monotonic()
        return claim

    def _finish_fixture_timing(self) -> None:
        if self._fixture_started_at is not None:
            self.fixture_seconds.append(time.monotonic() - self._fixture_started_at)
            self._fixture_started_at = None

    def persist_emission(self, claim_attempt_id: str, output: object) -> str:
        try:
            return self.database.persist_emission(claim_attempt_id, output)
        finally:
            self._finish_fixture_timing()

    def finalize_failure(self, claim_attempt_id: str, classification: str, retryable: bool) -> str:
        try:
            return self.database.finalize_failure(claim_attempt_id, classification, retryable)
        finally:
            self._finish_fixture_timing()

    def close_batch(self, batch_id: str, status: str) -> None:
        started = time.monotonic()
        try:
            self.database.close_batch(batch_id, status)
        finally:
            self.batch_close_seconds += time.monotonic() - started

    def timing_payload(self) -> dict[str, object]:
        return {
            "identity_seconds": round(self.identity_seconds, 3),
            "batch_open_seconds": round(self.batch_open_seconds, 3),
            "claim_seconds": [round(value, 3) for value in self.claim_seconds],
            "fixture_seconds": [round(value, 3) for value in self.fixture_seconds],
            "batch_close_seconds": round(self.batch_close_seconds, 3),
        }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-claims", required=True, type=operational_cap)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    total_started = time.monotonic()
    package_started = time.monotonic()
    database: ProducerDatabase | None = None
    limited: OperationallyLimitedDatabase | None = None
    connection_seconds = 0.0
    close_seconds = 0.0
    try:
        verify()
        package_verify_seconds = time.monotonic() - package_started
        connection_started = time.monotonic()
        database = ProducerDatabase.from_environment()
        connection_seconds = time.monotonic() - connection_started
        limited = OperationallyLimitedDatabase(database, args.max_claims)
        result = ProducerBatchRunner(
            limited,
            release_id=PRODUCER_RELEASE_ID,
            package_manifest_sha256=PACKAGE_MANIFEST_SHA256,
            feature_snapshot_builder=build_bound_feature_snapshot,
            scorer=score_wave2a_bound_feature_snapshot,
        ).run()
    except (ProducerDatabaseError, OSError, RuntimeError, ValueError):
        print(json.dumps({"producer_status": "BLOCKED_RUNTIME_ERROR"}, sort_keys=True))
        return 2
    except Exception:
        print(json.dumps({"producer_status": "BLOCKED_UNEXPECTED_ERROR"}, sort_keys=True))
        return 2
    finally:
        if database is not None:
            close_started = time.monotonic()
            database.close()
            close_seconds = time.monotonic() - close_started

    timing = limited.timing_payload() if limited is not None else {}
    timing.update({
        "package_verify_seconds": round(package_verify_seconds, 3),
        "connection_seconds": round(connection_seconds, 3),
        "connection_close_seconds": round(close_seconds, 3),
        "total_seconds": round(time.monotonic() - total_started, 3),
    })
    print(json.dumps({
        "producer_status": result.status,
        "batch_id": result.batch_id,
        "cutoff_at": result.cutoff_at,
        "certified_release_batch_max": limited.release_max_claims,
        "operational_max_claims": args.max_claims,
        "processed": result.processed,
        "emitted": result.emitted,
        "failed_retryable": result.failed_retryable,
        "failed_terminal": result.failed_terminal,
        "fixture_count": len(result.fixtures),
        "timing": timing,
    }, sort_keys=True))
    return 0 if result.status == "COMPLETED" else 2


if __name__ == "__main__":
    raise SystemExit(main())
