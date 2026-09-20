"""Local-only prospective shadow orchestration for Compare V2.

This module deliberately has no database client, scheduler, n8n client, or
emission writer.  It turns a read-only projection of availability-ledger rows
into deterministic shadow-attempt decisions.  A future production adapter may
persist the already-defined DB lifecycle records, but cannot bypass the gates
defined here.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Callable, Iterable

from availability_gated_scorer_bridge import (
    AvailabilityGatedScorerBridge,
    AvailabilityGatedSourceSet,
    AvailabilityRevision,
    AvailabilitySnapshot,
    canonical_json,
    sha256,
    utc,
)


EXCLUDED_LEAGUES = frozenset((609, 27, 390, 486))
SELECTOR_STATUSES = frozenset(
    (
        "READY",
        "LINE_HOLDOUT_REQUIRED",
        "POLICY_BLOCKED",
        "INSUFFICIENT_DATA",
        "AVAILABILITY_INCOMPLETE",
        "AVAILABILITY_VIOLATION",
        "UNSUPPORTED_UNIVERSE",
        "MARGINAL_COUPLING_INFEASIBLE",
        "MULTIPLE_FINALISTS",
    )
)


@dataclass(frozen=True)
class ArtifactLock:
    """Immutable artifact references required by every shadow attempt."""

    bridge_sha256: str
    deployment_manifest_sha256: str
    deployment_manifest_internal_hash: str
    selector_registry_sha256: str
    source_dependency_manifest_sha256: str
    universe_version: str

    def canonical(self) -> dict[str, str]:
        return {
            "bridge_sha256": self.bridge_sha256,
            "deployment_manifest_sha256": self.deployment_manifest_sha256,
            "deployment_manifest_internal_hash": self.deployment_manifest_internal_hash,
            "selector_registry_sha256": self.selector_registry_sha256,
            "source_dependency_manifest_sha256": self.source_dependency_manifest_sha256,
            "universe_version": self.universe_version,
        }


def _sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_frozen_artifact_lock(repository_root: Path) -> ArtifactLock:
    """Load and verify the versioned Phase 7.5 bridge binding.

    This rejects a changed bridge, package manifest, selector contracts, or
    source-dependency manifest before an orchestrator can score anything.
    """
    provenance_path = repository_root / "research/compare_v2/phase_7_5_artifacts/phase_7_5_availability_gated_bridge_provenance_v1.json"
    provenance = json.loads(provenance_path.read_text(encoding="utf-8"))
    expected_payload_hash = provenance.pop("canonical_payload_sha256")
    if sha256(provenance) != expected_payload_hash:
        raise ValueError("BRIDGE_PROVENANCE_PAYLOAD_MISMATCH")
    bridge_path = repository_root / provenance["bridge"]["path"]
    if _sha256_file(bridge_path) != provenance["bridge"]["sha256"]:
        raise ValueError("BRIDGE_HASH_MISMATCH")
    source_path = repository_root / provenance["source_dependency_manifest"]["path"]
    if _sha256_file(source_path) != provenance["source_dependency_manifest"]["sha256"]:
        raise ValueError("SOURCE_DEPENDENCY_MANIFEST_MISMATCH")
    package = provenance["deployment_packages"]
    package_path = repository_root / package["manifest_path"]
    if _sha256_file(package_path) != package["manifest_sha256"]:
        raise ValueError("PACKAGE_MANIFEST_FILE_MISMATCH")
    package_payload = json.loads(package_path.read_text(encoding="utf-8"))
    if package_payload.get("manifest_hash") != package["manifest_internal_hash"] or len(package_payload.get("packages", [])) != 16:
        raise ValueError("PACKAGE_MANIFEST_MISMATCH")
    contract_paths = {
        "contract_manifest_sha256": "research/compare_v2/phase_6_4_artifacts/contract_manifest.json",
        "line_contract_registry_sha256": "research/compare_v2/phase_6_4_artifacts/line_contract_registry.json",
        "league_benchmark_registry_sha256": "research/compare_v2/phase_6_4_artifacts/league_benchmark_contract_registry.json",
        "combo_dependency_registry_sha256": "research/compare_v2/phase_6_4_artifacts/combo_dependency_registry.json",
    }
    for key, path in contract_paths.items():
        if _sha256_file(repository_root / path) != provenance["selector_contracts"][key]:
            raise ValueError(f"SELECTOR_CONTRACT_MISMATCH:{key}")
    return ArtifactLock(
        bridge_sha256=provenance["bridge"]["sha256"],
        deployment_manifest_sha256=package["manifest_sha256"],
        deployment_manifest_internal_hash=package["manifest_internal_hash"],
        selector_registry_sha256=provenance["selector_contracts"]["line_contract_registry_sha256"],
        source_dependency_manifest_sha256=provenance["source_dependency_manifest"]["sha256"],
        universe_version="future_winalyze_v1_excludes_27_390_486_609",
    )


@dataclass(frozen=True)
class ShadowTarget:
    fixture_id: int
    schedule_revision: AvailabilityRevision
    kickoff_at: str
    candidate_key: str


@dataclass(frozen=True)
class ShadowAttempt:
    """A local representation of an immutable future lifecycle attempt."""

    fixture_id: int
    candidate_key: str
    availability_cutoff_at: str
    target_schedule_ledger_id: int
    target_schedule_payload_hash: str
    availability_status: str
    reason_codes: tuple[str, ...]
    source_set_hash: str | None
    feature_snapshot_hash: str | None
    artifact_lock: dict[str, str]
    attempt_status: str
    runtime_payload: dict[str, Any] | None = None


@dataclass(frozen=True)
class FrozenShadowEmission:
    """Append-only local value used only by dry-run tests."""

    emission_id: str
    attempt: ShadowAttempt
    selector_summary: dict[str, int]


class InMemoryAppendOnlyEmissionStore:
    """Test-only persistence seam; production persistence remains unimplemented."""

    def __init__(self) -> None:
        self.emissions: list[FrozenShadowEmission] = []

    def append(self, emission: FrozenShadowEmission) -> None:
        if any(item.emission_id == emission.emission_id for item in self.emissions):
            raise ValueError("DUPLICATE_EMISSION_ID")
        self.emissions.append(emission)


class ShadowOrchestrator:
    """Deterministic pre-emission orchestration over immutable revisions."""

    def __init__(
        self,
        revisions: Iterable[AvailabilityRevision],
        artifact_lock: ArtifactLock,
        engine: Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]],
    ) -> None:
        self.revisions = tuple(revisions)
        self.source_set = AvailabilityGatedSourceSet(self.revisions)
        self.artifact_lock = artifact_lock
        self.engine = engine

    @staticmethod
    def _latest_schedule(revisions: Iterable[AvailabilityRevision], cutoff: datetime) -> dict[str, AvailabilityRevision]:
        output: dict[str, AvailabilityRevision] = {}
        for item in revisions:
            if item.source_type != "fixture_schedule" or item.first_available_at > cutoff:
                continue
            previous = output.get(item.source_entity_key)
            if previous is None or (item.first_available_at, item.ledger_id) > (previous.first_available_at, previous.ledger_id):
                output[item.source_entity_key] = item
        return output

    def _relevant_source_state(self, schedule: AvailabilityRevision, cutoff: datetime) -> list[dict[str, Any]]:
        kickoff = schedule.payload["kickoff_at"]
        values = [schedule.canonical_member()]
        for item in self.revisions:
            if item.source_type not in {"fixture_result", "fixture_statistics_ft"}:
                continue
            if item.first_available_at > cutoff or item.event_time >= schedule.event_time:
                continue
            values.append(item.canonical_member())
        values.sort(key=lambda value: (
            value["source_type"], value["source_entity_key"], value["first_available_at"], value["ledger_id"]
        ))
        return values

    def candidate_key(self, schedule: AvailabilityRevision, cutoff: str | datetime, *, explicit_retry_token: str | None = None) -> str:
        """State key: no wall-clock component, so identical polling is a no-op."""
        payload: dict[str, Any] = {
            "target_schedule": schedule.canonical_member(),
            "source_state": self._relevant_source_state(schedule, cutoff),
            "artifact_lock": self.artifact_lock.canonical(),
        }
        if explicit_retry_token is not None:
            payload["explicit_retry_token"] = explicit_retry_token
        return sha256(payload)

    def discover_targets(self, availability_cutoff_at: str | datetime) -> list[ShadowTarget]:
        """Discover only certified future schedules in the product universe."""
        cutoff = utc(availability_cutoff_at)
        targets: list[ShadowTarget] = []
        for schedule in self._latest_schedule(self.revisions, cutoff).values():
            payload = schedule.payload
            required = ("fixture_id", "league_id", "season_id", "home_team_id", "away_team_id", "kickoff_at")
            if any(payload.get(key) is None for key in required):
                continue
            fixture_id, league_id = int(payload["fixture_id"]), int(payload["league_id"])
            if league_id in EXCLUDED_LEAGUES or schedule.event_time <= cutoff:
                continue
            targets.append(
                ShadowTarget(
                    fixture_id=fixture_id,
                    schedule_revision=schedule,
                    kickoff_at=schedule.event_time.isoformat(),
                    candidate_key=self.candidate_key(schedule, cutoff),
                )
            )
        return sorted(targets, key=lambda target: (target.kickoff_at, target.fixture_id, target.schedule_revision.ledger_id))

    @staticmethod
    def _selector_summary(runtime_payload: dict[str, Any]) -> dict[str, int]:
        selectors = runtime_payload.get("selectors")
        if not isinstance(selectors, list):
            raise ValueError("SCORER_PAYLOAD_MISSING_SELECTORS")
        summary: dict[str, int] = {}
        for selector in selectors:
            computation = selector.get("computation_status")
            product = selector.get("product_status")
            status = selector.get("status")
            for value in (computation, product, status):
                if value is None:
                    continue
                if value not in SELECTOR_STATUSES and value not in {"COMPUTED", "COUPLING_INFEASIBLE"}:
                    raise ValueError(f"UNKNOWN_SELECTOR_STATUS:{value}")
                summary[value] = summary.get(value, 0) + 1
        return dict(sorted(summary.items()))

    def plan_attempt(
        self,
        target: ShadowTarget,
        availability_cutoff_at: str | datetime,
        *,
        explicit_retry_token: str | None = None,
        expected_bridge_sha256: str | None = None,
        expected_package_manifest_internal_hash: str | None = None,
        expected_feature_snapshot_hash: str | None = None,
    ) -> ShadowAttempt:
        cutoff = utc(availability_cutoff_at)
        if expected_bridge_sha256 is not None and expected_bridge_sha256 != self.artifact_lock.bridge_sha256:
            return self._integrity_failure(target, cutoff, "BRIDGE_HASH_MISMATCH")
        if (
            expected_package_manifest_internal_hash is not None
            and expected_package_manifest_internal_hash != self.artifact_lock.deployment_manifest_internal_hash
        ):
            return self._integrity_failure(target, cutoff, "PACKAGE_HASH_MISMATCH")
        snapshot = self.source_set.build(target.fixture_id, cutoff)
        key = self.candidate_key(target.schedule_revision, cutoff, explicit_retry_token=explicit_retry_token)
        if snapshot.status != "AVAILABILITY_CERTIFIED":
            return self._attempt_from_snapshot(target, key, snapshot, "AVAILABILITY_BLOCKED")
        if expected_feature_snapshot_hash is not None and expected_feature_snapshot_hash != snapshot.feature_snapshot_hash:
            return self._attempt_from_snapshot(target, key, snapshot, "INTEGRITY_BLOCKED", ("FEATURE_SNAPSHOT_HASH_MISMATCH",))
        return self._attempt_from_snapshot(target, key, snapshot, "READY_TO_SCORE")

    def run_attempt(self, attempt: ShadowAttempt, *, persist: Callable[[FrozenShadowEmission], None] | None = None) -> ShadowAttempt:
        """Run only a ready, availability-certified attempt; no DB side effects."""
        if attempt.attempt_status != "READY_TO_SCORE":
            return attempt
        snapshot = self.source_set.build(attempt.fixture_id, attempt.availability_cutoff_at)
        if snapshot.status != "AVAILABILITY_CERTIFIED" or snapshot.source_set_hash != attempt.source_set_hash:
            return ShadowAttempt(**{**attempt.__dict__, "attempt_status": "AVAILABILITY_CHANGED_BEFORE_SCORE", "runtime_payload": None})
        try:
            payload = AvailabilityGatedScorerBridge(self.source_set, self.engine).attempt(
                attempt.fixture_id, attempt.availability_cutoff_at, expected_source_set_hash=attempt.source_set_hash
            )
            summary = self._selector_summary(payload["runtime_payload"])
        except Exception as error:  # The caller records an attempt, never a certified emission.
            return ShadowAttempt(**{**attempt.__dict__, "attempt_status": "SCORER_FAILURE", "reason_codes": (type(error).__name__,), "runtime_payload": None})
        completed = ShadowAttempt(**{**attempt.__dict__, "attempt_status": "SCORER_SUCCEEDED", "runtime_payload": payload})
        if persist is None:
            return completed
        emission = FrozenShadowEmission(
            emission_id=sha256({"attempt_key": attempt.candidate_key, "source_set_hash": attempt.source_set_hash}),
            attempt=completed,
            selector_summary=summary,
        )
        try:
            persist(emission)
        except Exception as error:
            return ShadowAttempt(**{**completed.__dict__, "attempt_status": "PERSISTENCE_FAILURE", "reason_codes": (type(error).__name__,), "runtime_payload": None})
        return completed

    def _integrity_failure(self, target: ShadowTarget, cutoff: datetime, reason: str) -> ShadowAttempt:
        return ShadowAttempt(
            fixture_id=target.fixture_id, candidate_key=target.candidate_key,
            availability_cutoff_at=cutoff.isoformat(), target_schedule_ledger_id=target.schedule_revision.ledger_id,
            target_schedule_payload_hash=target.schedule_revision.payload_hash,
            availability_status="AVAILABILITY_VIOLATION", reason_codes=(reason,), source_set_hash=None,
            feature_snapshot_hash=None, artifact_lock=self.artifact_lock.canonical(), attempt_status="INTEGRITY_BLOCKED",
        )

    def _attempt_from_snapshot(
        self,
        target: ShadowTarget,
        candidate_key: str,
        snapshot: AvailabilitySnapshot,
        status: str,
        override_reasons: tuple[str, ...] | None = None,
    ) -> ShadowAttempt:
        return ShadowAttempt(
            fixture_id=target.fixture_id, candidate_key=candidate_key,
            availability_cutoff_at=snapshot.availability_cutoff_at.isoformat(),
            target_schedule_ledger_id=target.schedule_revision.ledger_id,
            target_schedule_payload_hash=target.schedule_revision.payload_hash,
            availability_status=snapshot.status, reason_codes=override_reasons or snapshot.reason_codes,
            source_set_hash=snapshot.source_set_hash, feature_snapshot_hash=snapshot.feature_snapshot_hash,
            artifact_lock=self.artifact_lock.canonical(), attempt_status=status,
        )


def canonical_attempt_record(attempt: ShadowAttempt) -> str:
    """Stable serialization used by a future append-only persistence adapter."""
    return canonical_json({
        "fixture_id": attempt.fixture_id, "candidate_key": attempt.candidate_key,
        "availability_cutoff_at": attempt.availability_cutoff_at,
        "target_schedule_ledger_id": attempt.target_schedule_ledger_id,
        "target_schedule_payload_hash": attempt.target_schedule_payload_hash,
        "availability_status": attempt.availability_status, "reason_codes": attempt.reason_codes,
        "source_set_hash": attempt.source_set_hash, "feature_snapshot_hash": attempt.feature_snapshot_hash,
        "artifact_lock": attempt.artifact_lock, "attempt_status": attempt.attempt_status,
    })
