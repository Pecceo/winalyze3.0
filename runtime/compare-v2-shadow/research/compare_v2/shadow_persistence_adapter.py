"""Pure request adapter for the governed Compare V2 shadow persistence RPCs.

This module does not contain a database client and cannot start a shadow run.
It defines the exact, deterministic parameters that a future privileged runner
may submit only after the DB-side control plane has admitted the attempt.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping, Sequence


_HASH_KEYS = (
    "bridge_sha256",
    "deployment_manifest_sha256",
    "deployment_manifest_internal_hash",
    "selector_registry_sha256",
    "source_dependency_manifest_sha256",
)


def _require_hash(value: object, field: str) -> str:
    text = str(value)
    if len(text) != 64 or any(char not in "0123456789abcdef" for char in text):
        raise ValueError(f"INVALID_SHA256:{field}")
    return text


@dataclass(frozen=True)
class ShadowArtifactBinding:
    bridge_sha256: str
    deployment_manifest_sha256: str
    deployment_manifest_internal_hash: str
    selector_registry_sha256: str
    source_dependency_manifest_sha256: str
    universe_version: str

    @classmethod
    def from_mapping(cls, raw: Mapping[str, object]) -> "ShadowArtifactBinding":
        values = {key: _require_hash(raw.get(key, ""), key) for key in _HASH_KEYS}
        universe_version = str(raw.get("universe_version", "")).strip()
        if not universe_version:
            raise ValueError("MISSING_UNIVERSE_VERSION")
        return cls(**values, universe_version=universe_version)

    def database_payload(self, canary: Mapping[str, object]) -> dict[str, object]:
        """Compose the exact immutable artifact/config object guarded by SQL."""
        required = (
            "mode", "max_targets_per_run", "max_attempts_per_run",
            "max_valid_emissions_per_run", "concurrency", "timeout_seconds",
        )
        missing = [key for key in required if key not in canary]
        if missing:
            raise ValueError("MISSING_CANARY_CONFIG:" + ",".join(missing))
        payload: dict[str, object] = {
            "bridge_sha256": self.bridge_sha256,
            "deployment_manifest_sha256": self.deployment_manifest_sha256,
            "deployment_manifest_internal_hash": self.deployment_manifest_internal_hash,
            "selector_registry_sha256": self.selector_registry_sha256,
            "source_dependency_manifest_sha256": self.source_dependency_manifest_sha256,
            "universe_version": self.universe_version,
        }
        payload.update({key: canary[key] for key in required})
        return payload


@dataclass(frozen=True)
class BeginShadowAttemptRequest:
    fixture_id: int
    source_ledger_ids: tuple[int, ...]
    feature_snapshot_id: str
    artifact: ShadowArtifactBinding
    canary: Mapping[str, object]
    runner_invocation_ref: str
    explicit_retry_token: str | None = None

    def rpc_parameters(self) -> dict[str, object]:
        if self.fixture_id < 1:
            raise ValueError("INVALID_FIXTURE_ID")
        if not self.runner_invocation_ref.strip():
            raise ValueError("MISSING_RUNNER_INVOCATION_REF")
        if not self.feature_snapshot_id.strip():
            raise ValueError("MISSING_FEATURE_SNAPSHOT_ID")
        if any(item < 1 for item in self.source_ledger_ids):
            raise ValueError("INVALID_SOURCE_LEDGER_ID")
        return {
            "p_fixture_id": self.fixture_id,
            "p_source_ledger_ids": list(self.source_ledger_ids),
            "p_feature_snapshot_id": self.feature_snapshot_id,
            "p_artifact": self.artifact.database_payload(self.canary),
            "p_explicit_retry_token": self.explicit_retry_token,
            "p_provenance": {"runner_invocation_ref": self.runner_invocation_ref},
        }


@dataclass(frozen=True)
class RecordShadowOutcomeRequest:
    attempt_id: str
    outcome: str
    reason_codes: tuple[str, ...]
    runner_invocation_ref: str

    def rpc_parameters(self) -> dict[str, object]:
        if not self.attempt_id or not self.runner_invocation_ref.strip():
            raise ValueError("INCOMPLETE_ATTEMPT_OUTCOME_PROVENANCE")
        return {
            "p_attempt_id": self.attempt_id,
            "p_outcome": self.outcome,
            "p_reason_codes": list(self.reason_codes),
            "p_provenance": {"runner_invocation_ref": self.runner_invocation_ref},
        }


@dataclass(frozen=True)
class PersistShadowEmissionRequest:
    attempt_id: str
    selectors: Sequence[Mapping[str, Any]]
    selector_status_summary: Mapping[str, object]
    availability_notes: Sequence[object]
    provenance_root_hash: str
    runner_invocation_ref: str

    def rpc_parameters(self) -> dict[str, object]:
        if not self.attempt_id or not self.runner_invocation_ref.strip():
            raise ValueError("INCOMPLETE_EMISSION_PROVENANCE")
        if len(self.selectors) != 59:
            raise ValueError("SELECTOR_COUNT_MUST_BE_59")
        return {
            "p_attempt_id": self.attempt_id,
            "p_selector_outputs": {"selectors": list(self.selectors)},
            "p_selector_status_summary": dict(self.selector_status_summary),
            "p_availability_notes": list(self.availability_notes),
            "p_provenance_root_hash": _require_hash(self.provenance_root_hash, "provenance_root_hash"),
            "p_provenance": {"runner_invocation_ref": self.runner_invocation_ref},
        }


RPC_CONTRACT = {
    "begin_attempt": "compare_v2.begin_shadow_canary_attempt",
    "record_outcome": "compare_v2.record_shadow_attempt_outcome",
    "persist_emission": "compare_v2.persist_shadow_canary_emission",
    "control_event": "compare_v2.shadow_record_control_event",
    "readiness_gate": "compare_v2.shadow_readiness_gate",
}
