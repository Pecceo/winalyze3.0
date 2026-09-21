"""Local/staging bounded Compare V2 tick orchestration.

This module deliberately owns no durable state.  PostgreSQL owns the bounded
run, atomic fixture claim, attempt association, terminal child classification,
and lifecycle/audit transitions.  One invocation handles at most one claim.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Mapping, Protocol

from shadow_one_shot_runner import OneShotResult, OneShotShadowRunner
from shadow_persistence_adapter import ShadowArtifactBinding


class BoundedRuntimeDatabase(Protocol):
    def runtime_identity(self) -> Any: ...
    def read_control_and_readiness(self, artifact: Mapping[str, object]) -> Mapping[str, Any]: ...
    def claim_next_bounded_fixture(self, bounded_run_id: str, provenance: Mapping[str, object]) -> Mapping[str, Any] | None: ...
    def finalize_bounded_claim(self, bounded_run_id: str, bounded_claim_id: str, provenance: Mapping[str, object]) -> str: ...
    def advance_bounded_lifecycle(self, bounded_run_id: str, provenance: Mapping[str, object]) -> str: ...


@dataclass(frozen=True)
class BoundedTickResult:
    status: str
    bounded_run_id: str
    fixture_id: int | None = None
    slot_number: int | None = None
    child_status: str | None = None
    claim_status: str | None = None
    lifecycle_state: str | None = None
    reason_codes: tuple[str, ...] = ()


class BoundedShadowOrchestrator:
    """One idempotent, fail-closed bounded tick over the certified one-shot child."""

    def __init__(
        self,
        database: BoundedRuntimeDatabase,
        artifact: ShadowArtifactBinding,
        *,
        feature_snapshot_builder: Callable[..., Mapping[str, Any]],
        scorer: Callable[..., Mapping[str, Any]],
    ) -> None:
        self.database = database
        self.artifact = artifact
        self.feature_snapshot_builder = feature_snapshot_builder
        self.scorer = scorer

    @staticmethod
    def _one_shot_artifact(artifact: ShadowArtifactBinding) -> dict[str, object]:
        return artifact.database_payload({
            "mode": "CANARY", "max_targets_per_run": 1, "max_attempts_per_run": 1,
            "max_valid_emissions_per_run": 1, "concurrency": 1, "timeout_seconds": 120,
        })

    @staticmethod
    def _bounded_control_is_valid(control: Mapping[str, Any]) -> bool:
        config = dict(control.get("canary_config") or {})
        return (
            bool(control.get("enabled")) and control.get("mode") == "CANARY"
            and not bool(control.get("kill_switch_active"))
            and config.get("bounded_mode") is True
            and config.get("max_targets_per_run") == 20
            and config.get("max_attempts_per_run") == 20
            and config.get("max_valid_emissions_per_run") == 20
            and config.get("concurrency") == 1
            and config.get("timeout_seconds") == 120
            and config.get("selection_window_days") == 7
        )

    @staticmethod
    def _provenance(bounded_run_id: str) -> dict[str, str]:
        # Stable identifier only.  It is evidence, never durable local state.
        return {"runner_invocation_ref": "bounded-shadow-tick:" + bounded_run_id}

    def tick(self, bounded_run_id: str) -> BoundedTickResult:
        """Claim, execute, finalize and optionally advance exactly one child."""
        provenance = self._provenance(bounded_run_id)
        self.database.runtime_identity()
        state = self.database.read_control_and_readiness(self._one_shot_artifact(self.artifact))
        control = dict(state.get("control") or {})
        readiness = dict(state.get("readiness") or {})
        if not self._bounded_control_is_valid(control):
            return BoundedTickResult("BLOCKED_CONTROL", bounded_run_id, reason_codes=("BOUNDED_CONTROL_INVALID_OR_OFF",))
        if readiness.get("status") != "PASS":
            return BoundedTickResult(
                "BLOCKED_HARD_GATE", bounded_run_id,
                reason_codes=tuple(readiness.get("failed_requirements") or ("READINESS_GATE_BLOCKED",)),
            )

        try:
            claim = self.database.claim_next_bounded_fixture(bounded_run_id, provenance)
        except Exception as error:
            # The DB function is the durable state/deadline/concurrency authority.
            # Do not turn any rejected claim into an application-side retry.
            return BoundedTickResult("BLOCKED_CLAIM", bounded_run_id, reason_codes=(type(error).__name__,))

        if claim is None:
            try:
                lifecycle = self.database.advance_bounded_lifecycle(bounded_run_id, provenance)
            except Exception:
                lifecycle = None
            return BoundedTickResult("NO_CLAIM", bounded_run_id, lifecycle_state=lifecycle)

        candidate = {
            "fixture_id": int(claim["fixture_id"]),
            "schedule_ledger_id": int(claim["schedule_ledger_id"]),
            "source_ledger_ids": list(claim["source_ledger_ids"]),
        }
        child = OneShotShadowRunner(self.database, self.artifact)
        try:
            result: OneShotResult = child.execute_claimed(
                candidate,
                bounded_claim_id=str(claim["bounded_claim_id"]),
                feature_snapshot_builder=self.feature_snapshot_builder,
                scorer=self.scorer,
            )
            claim_status = self.database.finalize_bounded_claim(bounded_run_id, str(claim["bounded_claim_id"]), provenance)
        except Exception as error:
            # After a durable claim, ambiguity is reconciled by the DB.  This is
            # intentionally not a retry path and leaves the slot consumed.
            try:
                claim_status = self.database.finalize_bounded_claim(bounded_run_id, str(claim["bounded_claim_id"]), provenance)
            except Exception:
                claim_status = "NEEDS_RECONCILIATION"
            return BoundedTickResult(
                "RECONCILIATION_REQUIRED", bounded_run_id, candidate["fixture_id"], int(claim["slot_number"]),
                claim_status=claim_status, reason_codes=(type(error).__name__,),
            )

        try:
            lifecycle = self.database.advance_bounded_lifecycle(bounded_run_id, provenance)
        except Exception:
            # Normal while selection is still open; claim/finalization is already
            # durable and a later tick can advance at the DB-defined boundary.
            lifecycle = None
        return BoundedTickResult(
            "CHILD_FINALIZED", bounded_run_id, candidate["fixture_id"], int(claim["slot_number"]),
            child_status=result.status, claim_status=claim_status, lifecycle_state=lifecycle,
            reason_codes=result.reason_codes,
        )
