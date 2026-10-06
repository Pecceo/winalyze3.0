"""Exact-claim adapter for a pre-authorized cross-release producer retry."""
from __future__ import annotations

from typing import Any, Mapping

from producer_database import ProducerDatabase


class RecoveryProducerDatabase(ProducerDatabase):
    """Expose only the dedicated exact-claim recovery database operation."""

    def claim_authorized_retry(
        self, batch_id: str, producer_claim_id: str
    ) -> Mapping[str, Any]:
        return self._json_one(
            "select compare_v2.producer_claim_authorized_cross_release_retry(%s::uuid,%s::uuid)",
            (batch_id, producer_claim_id),
        )


class ExactClaimRecoveryDatabase:
    """Adapt the finite batch runner to consume one exact authorization."""

    def __init__(self, database: RecoveryProducerDatabase, producer_claim_id: str) -> None:
        self.database = database
        self.producer_claim_id = producer_claim_id
        self.release_max_claims: int | None = None
        self._claimed = False

    def __getattr__(self, name: str) -> Any:
        return getattr(self.database, name)

    def begin_batch(self, release_id: str, package_manifest_sha256: str) -> dict[str, object]:
        batch = dict(self.database.begin_batch(release_id, package_manifest_sha256))
        release_max = int(batch["max_claims"])
        if release_max != 20:
            raise RuntimeError("PRODUCER_RELEASE_BATCH_MAX_MISMATCH")
        self.release_max_claims = release_max
        batch["max_claims"] = 1
        return batch

    def claim_next(self, batch_id: str) -> Mapping[str, Any] | None:
        if self._claimed:
            return None
        self._claimed = True
        return self.database.claim_authorized_retry(batch_id, self.producer_claim_id)
