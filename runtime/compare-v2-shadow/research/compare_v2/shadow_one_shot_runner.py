"""Fail-closed production one-shot runner logic.

The write branch is permitted only when the DB control plane is in CANARY
mode and real callbacks are supplied.  The DB owns cutoff, source freezing and
the append-only feature binding; dry-run is fully read-only.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from typing import Any, Mapping, Protocol

from shadow_persistence_adapter import ShadowArtifactBinding


class RuntimeDatabase(Protocol):
    def runtime_identity(self) -> Any: ...
    def read_control_and_readiness(self, artifact: Mapping[str, object]) -> Mapping[str, Any]: ...
    def discover_canary_candidate(self) -> Mapping[str, Any] | None: ...
    def begin_attempt_v2(self, parameters: Mapping[str, object]) -> Mapping[str, Any]: ...
    def read_attempt(self, attempt_id: str) -> Mapping[str, Any] | None: ...
    def read_frozen_source_rows(self, attempt_id: str) -> list[Mapping[str, Any]]: ...
    def bind_feature_snapshot(self, parameters: Mapping[str, object]) -> Mapping[str, Any]: ...
    def record_attempt_outcome(self, parameters: Mapping[str, object]) -> None: ...
    def persist_emission(self, parameters: Mapping[str, object]) -> str | None: ...


WRITE_PATH_SCHEMA_GAP = "FEATURE_SNAPSHOT_BINDING_AFTER_DB_SOURCE_FREEZE_REQUIRED"


@dataclass(frozen=True)
class OneShotResult:
    status: str
    candidate: Mapping[str, Any] | None
    reason_codes: tuple[str, ...]
    writes_performed: int = 0

    def public_payload(self) -> dict[str, object]:
        return {
            "candidate": None if self.candidate is None else {"fixture_id": self.candidate["fixture_id"]},
            "reason_codes": list(self.reason_codes), "status": self.status, "writes_performed": self.writes_performed,
        }


def invocation_reference(candidate: Mapping[str, Any] | None, artifact: ShadowArtifactBinding) -> str:
    """Stable, non-secret provenance reference; never embeds a DSN or clock."""
    payload = {"candidate": None if candidate is None else {"fixture_id": candidate["fixture_id"], "source_ledger_ids": candidate["source_ledger_ids"]}, "artifact": artifact.database_payload({"mode": "CANARY", "max_targets_per_run": 1, "max_attempts_per_run": 1, "max_valid_emissions_per_run": 1, "concurrency": 1, "timeout_seconds": 120})}
    return "shadow-one-shot:" + hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()


class OneShotShadowRunner:
    """Read-only control check and deterministic single-candidate discovery."""

    def __init__(self, database: RuntimeDatabase, artifact: ShadowArtifactBinding) -> None:
        self.database = database
        self.artifact = artifact

    @staticmethod
    def _control_allows(control: Mapping[str, Any]) -> bool:
        return bool(control.get("enabled")) and control.get("mode") == "CANARY" and not bool(control.get("kill_switch_active"))

    def dry_run(self) -> OneShotResult:
        self.database.runtime_identity()
        state = self.database.read_control_and_readiness(self.artifact.database_payload({
            "mode": "CANARY", "max_targets_per_run": 1, "max_attempts_per_run": 1,
            "max_valid_emissions_per_run": 1, "concurrency": 1, "timeout_seconds": 120,
        }))
        control = dict(state.get("control") or {})
        readiness = dict(state.get("readiness") or {})
        candidate = self.database.discover_canary_candidate()
        if not self._control_allows(control):
            return OneShotResult("READY_CONTROL_OFF", candidate, ("CONTROL_NOT_ENABLED",))
        if readiness.get("status") != "PASS":
            return OneShotResult("READY_GATE_BLOCKED", candidate, tuple(readiness.get("failed_requirements") or ("READINESS_GATE_BLOCKED",)))
        if candidate is None:
            return OneShotResult("READY_NO_ELIGIBLE_CANDIDATE", None, ())
        return OneShotResult("READY_DRY_RUN_CANDIDATE", candidate, ())

    def execute(self, *, feature_snapshot_builder: Any | None = None, scorer: Any | None = None) -> OneShotResult:
        """Run the two-stage lifecycle only when the builder/scorer are supplied.

        Callbacks consume only ``read_frozen_source_rows`` and return the
        deterministic feature id/payload; the DB still owns cutoff, source hash,
        binding and lifecycle outcomes.
        """
        preview = self.dry_run()
        if preview.status != "READY_DRY_RUN_CANDIDATE":
            return preview
        if feature_snapshot_builder is None or scorer is None:
            return OneShotResult("WRITE_PATH_BLOCKED", preview.candidate, (WRITE_PATH_SCHEMA_GAP,))
        return self._execute_candidate(
            preview.candidate or {},
            self.artifact.database_payload({
                "mode": "CANARY", "max_targets_per_run": 1, "max_attempts_per_run": 1,
                "max_valid_emissions_per_run": 1, "concurrency": 1, "timeout_seconds": 120,
            }),
            feature_snapshot_builder=feature_snapshot_builder,
            scorer=scorer,
        )

    def execute_claimed(
        self,
        candidate: Mapping[str, Any],
        *,
        bounded_claim_id: str,
        feature_snapshot_builder: Any,
        scorer: Any,
    ) -> OneShotResult:
        """Execute one DB-claimed bounded child without rediscovering it.

        The claim is created by the bounded RPC before this method is entered.
        Configuration is read from the active DB control projection, never from
        a local bounded-run file.  The original ``execute`` path is unchanged.
        """
        self.database.runtime_identity()
        state = self.database.read_control_and_readiness(self.artifact.database_payload({
            "mode": "CANARY", "max_targets_per_run": 1, "max_attempts_per_run": 1,
            "max_valid_emissions_per_run": 1, "concurrency": 1, "timeout_seconds": 120,
        }))
        control = dict(state.get("control") or {})
        readiness = dict(state.get("readiness") or {})
        config = dict(control.get("canary_config") or {})
        if not self._control_allows(control):
            return OneShotResult("READY_CONTROL_OFF", candidate, ("CONTROL_NOT_ENABLED",))
        if readiness.get("status") != "PASS":
            return OneShotResult("READY_GATE_BLOCKED", candidate, tuple(readiness.get("failed_requirements") or ("READINESS_GATE_BLOCKED",)))
        if not (config.get("bounded_mode") is True and config.get("max_targets_per_run") == 20
                and config.get("max_attempts_per_run") == 20 and config.get("max_valid_emissions_per_run") == 20
                and config.get("concurrency") == 1 and config.get("timeout_seconds") == 120
                and config.get("selection_window_days") == 7):
            return OneShotResult("BOUNDED_CONTROL_CONFIG_INVALID", candidate, ("BOUNDED_CONTROL_CONFIG_INVALID",))
        return self._execute_candidate(
            candidate,
            config,
            explicit_retry_token=bounded_claim_id,
            invocation_suffix=":bounded-claim:" + bounded_claim_id,
            feature_snapshot_builder=feature_snapshot_builder,
            scorer=scorer,
        )

    def _execute_candidate(
        self,
        candidate: Mapping[str, Any],
        artifact_config: Mapping[str, object],
        *,
        feature_snapshot_builder: Any,
        scorer: Any,
        explicit_retry_token: str | None = None,
        invocation_suffix: str = "",
    ) -> OneShotResult:
        """Common two-stage execution; all lifecycle writes remain DB-owned."""
        provenance = {"runner_invocation_ref": invocation_reference(candidate, self.artifact) + invocation_suffix}
        begin = self.database.begin_attempt_v2({
            "p_fixture_id": candidate["fixture_id"],
            "p_source_ledger_ids": candidate["source_ledger_ids"],
            "p_artifact": dict(artifact_config),
            "p_explicit_retry_token": explicit_retry_token,
            "p_provenance": provenance,
        })
        if begin["availability_status"] != "AVAILABILITY_CERTIFIED":
            return OneShotResult(str(begin["availability_status"]), candidate, tuple(begin.get("reason_codes") or ()))
        attempt = self.database.read_attempt(begin["attempt_id"])
        rows = self.database.read_frozen_source_rows(begin["attempt_id"])
        if attempt is None:
            return OneShotResult("PERSISTENCE_FAILURE", candidate, ("ATTEMPT_RELOAD_FAILED",))
        try:
            snapshot = feature_snapshot_builder(candidate, attempt, rows)
            bound = self.database.bind_feature_snapshot({
                "p_attempt_id": begin["attempt_id"],
                "p_feature_snapshot_id": snapshot["feature_snapshot_id"],
                "p_provenance": provenance,
            })
            if not bound.get("scorer_ready"):
                return OneShotResult("PERSISTENCE_FAILURE", candidate, ("FEATURE_BIND_NOT_SCORER_READY",))
            output = scorer(attempt, rows, snapshot)
            self.database.record_attempt_outcome({
                "p_attempt_id": begin["attempt_id"], "p_outcome": "SCORER_SUCCEEDED",
                "p_reason_codes": [], "p_provenance": provenance,
            })
            self.database.persist_emission({
                "p_attempt_id": begin["attempt_id"],
                "p_selector_outputs": output["selector_outputs"],
                "p_selector_status_summary": output["selector_status_summary"],
                "p_availability_notes": output.get("availability_notes", []),
                "p_provenance_root_hash": output["provenance_root_hash"],
                "p_provenance": provenance,
            })
        except Exception as error:
            try:
                self.database.record_attempt_outcome({
                    "p_attempt_id": begin["attempt_id"], "p_outcome": "SCORER_FAILURE",
                    "p_reason_codes": [type(error).__name__], "p_provenance": provenance,
                })
            except Exception:
                pass
            return OneShotResult("SCORER_FAILURE", candidate, (type(error).__name__,), writes_performed=2)
        return OneShotResult("EMISSION_PERSISTED", candidate, (), writes_performed=4)
