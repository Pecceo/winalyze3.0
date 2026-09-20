"""Reproducible, local-only deployment package for a future Compare V2 shadow.

The package is deliberately inert by default: a database adapter and an
explicit DB control-plane activation are both required before it can execute a
real attempt.  It never imports product API/UI/odds/legacy prediction paths.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Iterable

from availability_gated_scorer_bridge import AvailabilityRevision
from shadow_orchestrator import ArtifactLock, ShadowAttempt, ShadowOrchestrator, ShadowTarget


@dataclass(frozen=True)
class CanaryConfig:
    mode: str
    max_targets_per_run: int
    max_attempts_per_run: int
    max_valid_emissions_per_run: int
    concurrency: int
    timeout_seconds: int
    retry_policy: str
    league_allowlist: tuple[int, ...] = ()

    def validate(self) -> None:
        if self.mode != "CANARY":
            raise ValueError("SHADOW_MODE_MUST_BE_CANARY")
        if self.concurrency != 1:
            raise ValueError("CANARY_CONCURRENCY_MUST_BE_ONE")
        if min(self.max_targets_per_run, self.max_attempts_per_run, self.max_valid_emissions_per_run, self.timeout_seconds) < 1:
            raise ValueError("INVALID_CANARY_CAP")
        if self.max_attempts_per_run > self.max_targets_per_run or self.max_valid_emissions_per_run > self.max_attempts_per_run:
            raise ValueError("INVALID_CANARY_CAP_ORDER")
        if self.retry_policy != "EXPLICIT_FAILED_ATTEMPT_ONLY":
            raise ValueError("UNSUPPORTED_CANARY_RETRY_POLICY")


@dataclass(frozen=True)
class ShadowReadiness:
    schedule_capture: str
    fixture_statistics_capture: str
    result_capture: str
    result_score_propagation: str
    availability_cutoff_lifecycle: str
    bridge_provenance: str
    package_integrity: str
    registry_integrity: str
    source_dependency_closure: str
    service_role_rotation: str
    n8n_discovery_remediation: str

    def failed_requirements(self) -> tuple[str, ...]:
        required = {
            "SCHEDULE_CAPTURE": self.schedule_capture == "ACTIVE_VERIFIED",
            "FIXTURE_STATISTICS_CAPTURE": self.fixture_statistics_capture == "ACTIVE_VERIFIED",
            "RESULT_CAPTURE": self.result_capture == "ACTIVE_VERIFIED",
            "RESULT_SCORE_PROPAGATION": self.result_score_propagation == "COMPLETE",
            "AVAILABILITY_CUTOFF_LIFECYCLE": self.availability_cutoff_lifecycle == "PASS",
            "BRIDGE_PROVENANCE": self.bridge_provenance == "PASS",
            "PACKAGE_INTEGRITY": self.package_integrity == "PASS",
            "REGISTRY_INTEGRITY": self.registry_integrity == "PASS",
            "SOURCE_DEPENDENCY_CLOSURE": self.source_dependency_closure == "PASS",
            # A shadow run relies on provenance integrity.  An unresolved
            # service-role exposure can write/alter operational inputs, so it
            # is intentionally a hard shadow gate rather than a UI-only risk.
            "SERVICE_ROLE_ROTATION": self.service_role_rotation == "RESOLVED",
        }
        return tuple(name for name, passed in required.items() if not passed)

    @property
    def discovery_coverage_risk(self) -> bool:
        return self.n8n_discovery_remediation != "RESOLVED"


@dataclass(frozen=True)
class ShadowControlState:
    """DB-control-plane projection; false is the production-safe default."""

    enabled: bool
    kill_switch_active: bool
    control_event_id: int | None = None

    def permits_execution(self) -> bool:
        return self.enabled and not self.kill_switch_active


@dataclass
class InMemoryAttemptJournal:
    """Dry-run stand-in for a future append-only DB lifecycle read model."""

    candidate_keys: set[str] = field(default_factory=set)

    def already_seen(self, candidate_key: str) -> bool:
        return candidate_key in self.candidate_keys

    def record(self, candidate_key: str) -> None:
        if candidate_key in self.candidate_keys:
            raise ValueError("DUPLICATE_CANDIDATE_KEY")
        self.candidate_keys.add(candidate_key)


@dataclass(frozen=True)
class ShadowRunDecision:
    status: str
    reason_codes: tuple[str, ...]
    candidate_count: int
    selected_targets: tuple[ShadowTarget, ...]
    planned_attempts: tuple[ShadowAttempt, ...]
    discovery_coverage_risk: bool


class ShadowCanaryRuntime:
    """Gated, single-concurrency shadow planning with no production writer."""

    def __init__(self, orchestrator: ShadowOrchestrator, config: CanaryConfig) -> None:
        config.validate()
        self.orchestrator = orchestrator
        self.config = config

    def plan(
        self,
        availability_cutoff_at: str | datetime,
        readiness: ShadowReadiness,
        control: ShadowControlState,
        journal: InMemoryAttemptJournal,
    ) -> ShadowRunDecision:
        if not control.permits_execution():
            return ShadowRunDecision("CANARY_STOP", ("SHADOW_KILL_SWITCH_OFF",), 0, (), (), readiness.discovery_coverage_risk)
        failed = readiness.failed_requirements()
        if failed:
            return ShadowRunDecision("ACTIVATION_REFUSED", failed, 0, (), (), readiness.discovery_coverage_risk)
        discovered = self.orchestrator.discover_targets(availability_cutoff_at)
        if self.config.league_allowlist:
            allowed = set(self.config.league_allowlist)
            discovered = [target for target in discovered if int(target.schedule_revision.payload["league_id"]) in allowed]
        selected = tuple(discovered[: self.config.max_targets_per_run])
        attempts: list[ShadowAttempt] = []
        for target in selected:
            if len(attempts) >= self.config.max_attempts_per_run or journal.already_seen(target.candidate_key):
                continue
            attempt = self.orchestrator.plan_attempt(target, availability_cutoff_at)
            # A future DB adapter persists this attempt append-only.  This
            # in-memory journal only proves polling idempotency locally.
            journal.record(target.candidate_key)
            attempts.append(attempt)
        return ShadowRunDecision(
            "PLANNED", (), len(discovered), selected, tuple(attempts), readiness.discovery_coverage_risk
        )


def make_artifact_lock(config: dict[str, object]) -> ArtifactLock:
    """Reject config that lacks the complete frozen artifact binding."""
    required = (
        "bridge_sha256", "deployment_manifest_sha256", "deployment_manifest_internal_hash",
        "selector_registry_sha256", "source_dependency_manifest_sha256", "universe_version",
    )
    missing = [name for name in required if not config.get(name)]
    if missing:
        raise ValueError("SHADOW_ARTIFACT_LOCK_INCOMPLETE:" + ",".join(missing))
    return ArtifactLock(**{name: str(config[name]) for name in required})
