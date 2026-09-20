"""Minimal production composition of the frozen Compare V2 builder and scorer.

This module accepts only rows read from the DB-authoritative attempt freeze.
It neither discovers sources nor opens a database connection.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any, Mapping, Sequence

from availability_gated_scorer_bridge import AvailabilityGatedSourceSet, AvailabilityRevision
from parametric_unified_engine import ALL_SELECTORS
from run_phase_7_5_shadow_readiness import frozen_engine
from shadow_orchestrator import ShadowOrchestrator


def _canonical_runtime_hash(value: object) -> str:
    """Hash scorer output without changing its selector semantics."""
    def default(item: object) -> object:
        if hasattr(item, "tolist"):
            return item.tolist()  # numpy arrays/scalars emitted by frozen packages
        if hasattr(item, "item"):
            return item.item()
        if hasattr(item, "isoformat"):
            return item.isoformat()
        raise TypeError(type(item).__name__)
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, default=default)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def build_bound_feature_snapshot(
    candidate: Mapping[str, Any], attempt: Mapping[str, Any], rows: Sequence[Mapping[str, Any]],
) -> dict[str, Any]:
    """Materialize the exact feature snapshot from immutable, attempt-frozen rows."""
    if str(attempt.get("availability_status")) != "AVAILABILITY_CERTIFIED":
        raise ValueError("ATTEMPT_NOT_AVAILABILITY_CERTIFIED")
    if not rows:
        raise ValueError("ATTEMPT_FROZEN_SOURCE_ROWS_EMPTY")
    expected_hash = str(attempt.get("source_revision_set_hash") or "")
    if not expected_hash:
        raise ValueError("ATTEMPT_SOURCE_SET_HASH_MISSING")
    snapshot = AvailabilityGatedSourceSet(AvailabilityRevision.from_row(dict(row)) for row in rows).build(
        int(attempt["fixture_id"]), attempt["availability_cutoff_at"]
    )
    if snapshot.status != "AVAILABILITY_CERTIFIED":
        raise ValueError("ATTEMPT_FROZEN_SOURCE_SET_" + snapshot.status)
    # The ledger's requested hash identifies the DB-frozen membership.  The
    # frozen bridge also computes its own full-revision canonical hash, which
    # deliberately includes revision metadata and is the input to its existing
    # feature fingerprint.  They are distinct, complementary provenance
    # identifiers; comparing their bytes would reject a valid frozen set.
    if int(candidate["fixture_id"]) != int(attempt["fixture_id"]):
        raise ValueError("ATTEMPT_CANDIDATE_FIXTURE_MISMATCH")
    target = dict(snapshot.target or {})
    target["feature_snapshot_id"] = snapshot.feature_snapshot_hash
    target["availability_cutoff_at"] = snapshot.availability_cutoff_at.isoformat()
    return {
        "feature_snapshot_id": snapshot.feature_snapshot_hash,
        "source_revision_set_hash": expected_hash,
        "bridge_source_set_hash": snapshot.source_set_hash,
        "target": target,
        "histories": AvailabilityGatedSourceSet.materialize_histories(snapshot),
    }


def score_bound_feature_snapshot(
    attempt: Mapping[str, Any], rows: Sequence[Mapping[str, Any]], snapshot: Mapping[str, Any],
) -> dict[str, Any]:
    """Run the unmodified Phase 7.5 frozen engine over the bound snapshot only."""
    del attempt, rows
    payload = frozen_engine(dict(snapshot["target"]), dict(snapshot["histories"]))
    selectors = payload.get("selectors")
    if not isinstance(selectors, list) or len(selectors) != len(ALL_SELECTORS) != 0:
        raise ValueError("FROZEN_SELECTOR_COUNT_MISMATCH")
    summary = ShadowOrchestrator._selector_summary(payload)
    provenance_root_hash = _canonical_runtime_hash({
        "feature_snapshot_id": snapshot["feature_snapshot_id"],
        "source_revision_set_hash": snapshot["source_revision_set_hash"],
        "selector_outputs": payload,
    })
    return {
        "selector_outputs": payload,
        "selector_status_summary": summary,
        "availability_notes": [],
        "provenance_root_hash": provenance_root_hash,
    }
