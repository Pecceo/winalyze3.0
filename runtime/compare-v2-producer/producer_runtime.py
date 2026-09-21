"""Finite normal-production batch orchestration over the frozen Compare V2 scorer."""
from __future__ import annotations

import signal
from dataclasses import dataclass
from typing import Any, Callable, Mapping

from producer_database import ProducerDatabase, ProducerTransientDatabaseError


PER_FIXTURE_TIMEOUT_SECONDS = 120


@dataclass(frozen=True)
class ProducerBatchResult:
    status: str
    batch_id: str
    cutoff_at: str
    processed: int
    emitted: int
    failed_retryable: int
    failed_terminal: int
    fixtures: tuple[int, ...]


class _FixtureTimeout:
    def __enter__(self) -> None:
        if hasattr(signal, "SIGALRM"):
            signal.signal(signal.SIGALRM, self._raise)
            signal.alarm(PER_FIXTURE_TIMEOUT_SECONDS)

    def __exit__(self, *_: object) -> None:
        if hasattr(signal, "SIGALRM"):
            signal.alarm(0)

    @staticmethod
    def _raise(_signum: int, _frame: object) -> None:
        raise TimeoutError("PRODUCER_FIXTURE_TIMEOUT")


class ProducerBatchRunner:
    def __init__(
        self,
        database: ProducerDatabase,
        *,
        release_id: str,
        package_manifest_sha256: str,
        feature_snapshot_builder: Callable[..., Mapping[str, Any]],
        scorer: Callable[..., Mapping[str, Any]],
    ) -> None:
        self.database = database
        self.release_id = release_id
        self.package_manifest_sha256 = package_manifest_sha256
        self.feature_snapshot_builder = feature_snapshot_builder
        self.scorer = scorer

    def run(self) -> ProducerBatchResult:
        self.database.runtime_identity()
        batch = self.database.begin_batch(self.release_id, self.package_manifest_sha256)
        batch_id = str(batch["batch_id"])
        max_claims = int(batch["max_claims"])
        cutoff_at = str(batch["cutoff_at"])
        processed = emitted = retryable = terminal = 0
        fixtures: list[int] = []
        batch_status = "COMPLETED"
        try:
            for _ in range(max_claims):
                claim = self.database.claim_next(batch_id)
                if claim is None:
                    break
                processed += 1
                fixture_id = int(claim["fixture_id"])
                fixtures.append(fixture_id)
                claim_attempt_id = str(claim["claim_attempt_id"])
                candidate = {
                    "fixture_id": fixture_id,
                    "schedule_ledger_id": int(claim["schedule_ledger_id"]),
                    "source_ledger_ids": [int(value) for value in claim["source_ledger_ids"]],
                }
                try:
                    attempt = self.database.read_attempt(claim_attempt_id)
                    rows = self.database.read_frozen_source_rows(claim_attempt_id)
                    with _FixtureTimeout():
                        snapshot = self.feature_snapshot_builder(candidate, attempt, rows)
                        self.database.bind_feature_snapshot(claim_attempt_id, str(snapshot["feature_snapshot_id"]))
                        output = self.scorer(attempt, rows, snapshot)
                    self.database.record_scorer_success(claim_attempt_id)
                    self.database.persist_emission(claim_attempt_id, output)
                    emitted += 1
                except (ProducerTransientDatabaseError, TimeoutError) as error:
                    classification = "TRANSIENT_TIMEOUT" if isinstance(error, TimeoutError) else "TRANSIENT_DATABASE"
                    self.database.finalize_failure(claim_attempt_id, classification, True)
                    retryable += 1
                    batch_status = "FAILED_RETRYABLE"
                    break
                except Exception:
                    self.database.finalize_failure(claim_attempt_id, "DETERMINISTIC_RUNTIME_FAILURE", False)
                    terminal += 1
                    batch_status = "FAILED_TERMINAL"
                    break
        finally:
            self.database.close_batch(batch_id, batch_status)
        return ProducerBatchResult(
            status=batch_status,
            batch_id=batch_id,
            cutoff_at=cutoff_at,
            processed=processed,
            emitted=emitted,
            failed_retryable=retryable,
            failed_terminal=terminal,
            fixtures=tuple(fixtures),
        )

