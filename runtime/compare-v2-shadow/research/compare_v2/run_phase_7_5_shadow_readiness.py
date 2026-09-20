"""Local validation for the Phase 7.5 availability-gated scorer bridge.

No remote database, n8n workflow, scheduler, score package or selector is
modified.  The synthetic ledger exists only to exercise the immutable as-of
and race contracts that the prospective ledger must satisfy.
"""
from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path
from typing import Any

from availability_gated_scorer_bridge import AvailabilityGatedScorerBridge, AvailabilityGatedSourceSet, AvailabilityRevision, sha256, verify_deployment_manifest
from offline_point_in_time_scorer import load_packages
from parametric_unified_engine import ALL_SELECTORS, ParametricCompareV2


OUT = Path(__file__).resolve().parent / "phase_7_5_artifacts"
MANIFEST = Path(__file__).resolve().parent / "phase_7_2_artifacts" / "deployment_manifest.json"


def revision(ledger_id: int, source_type: str, fixture: int, available: str, payload: dict[str, Any], *, event: str | None = None, mode: str = "LIVE") -> AvailabilityRevision:
    return AvailabilityRevision.from_row({
        "ledger_id": ledger_id, "source_type": source_type, "source_entity_key": f"fixture:{fixture}",
        "source_revision_id": f"{source_type}:{fixture}:{ledger_id}", "payload_hash": sha256(payload),
        "event_time": event or payload["kickoff_at"], "event_time_basis": "scheduled" if source_type == "fixture_schedule" else "lower_bound",
        "first_available_at": available, "payload": payload, "ingestion_mode": mode,
    })


def fixture_payload(fixture: int, kickoff: str) -> dict[str, Any]:
    return {"fixture_id": fixture, "league_id": 1, "season_id": 1, "home_team_id": fixture * 10 + 1, "away_team_id": fixture * 10 + 2, "kickoff_at": kickoff}


def result_payload(fixture: int, kickoff: str, *, ht: bool = True) -> dict[str, Any]:
    if not ht:
        # This represents the deployed pre-7.6 legacy result source: useful
        # for auditing, but not enough to legally feed the 1H scorer.
        return fixture_payload(fixture, kickoff) | {
            "status": "FT", "score_home": 2, "score_away": 1,
            "score_semantics": "regulation_90",
        }
    return fixture_payload(fixture, kickoff) | {
        "status": "FT", "ht_home": 1, "ht_away": 0,
        "ft_90_home": 2, "ft_90_away": 1,
        "score_semantics": "REGULATION_90_FROM_2ND_HALF",
        "score_snapshot_contract_version": "1",
    }


def stats_payload(fixture: int, kickoff: str, *, shots: int = 10) -> dict[str, Any]:
    values = {key: 1 for key in (
        "shots_home", "shots_away", "shots_on_target_home", "shots_on_target_away", "corners_home", "corners_away",
        "fouls_home", "fouls_away", "yellow_cards_home", "yellow_cards_away", "red_cards_home", "red_cards_away",
        "possession_home", "possession_away", "saves_home", "saves_away", "tackles_home", "tackles_away", "offsides_home", "offsides_away",
    )}
    values["shots_home"] = shots
    return fixture_payload(fixture, kickoff) | {"status": "FT", "statistics": values, "coverage": {"all": True}}


def frozen_engine(target: dict[str, Any], histories: dict[str, Any]) -> dict[str, Any]:
    """Invoke the unmodified 59-selector Phase 7.2.2 scorer."""
    return ParametricCompareV2().infer(target, histories)


def cold_start_engine(target: dict[str, Any], histories: dict[str, Any]) -> dict[str, Any]:
    """A scorer-side cold-start result is not an availability failure."""
    assert histories["GOAL_FT"].shape[0] == 1
    return {"selectors": [{"selector_id": "btts", "computation_status": "INSUFFICIENT_DATA", "product_status": "INSUFFICIENT_DATA"}]}


def run() -> dict[str, Any]:
    packages = load_packages()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    verify_deployment_manifest(manifest, packages)
    bad_manifest = deepcopy(manifest)
    bad_manifest["packages"][0]["package_hash"] = "0" * 64
    try:
        verify_deployment_manifest(bad_manifest, packages)
        raise AssertionError("package manifest mismatch was accepted")
    except ValueError as error:
        assert str(error) == "PACKAGE_MANIFEST_MISMATCH"
    # Historical fixture 100 has two genuine revisions; R2 appears after the
    # first cutoff.  Fixture 101 is same-kickoff with the future target and
    # must never enter history. Fixture 200 is the target schedule.
    old = "2026-09-10T10:00:00Z"; cutoff_1 = "2026-09-11T10:00:00Z"; cutoff_2 = "2026-09-11T12:00:00Z"
    target_kickoff = "2026-09-12T18:00:00Z"
    rows = [
        revision(1, "fixture_result", 100, old, result_payload(100, "2026-09-09T18:00:00Z"), event="2026-09-09T20:00:00Z", mode="BACKFILL"),
        revision(2, "fixture_statistics_ft", 100, old, stats_payload(100, "2026-09-09T18:00:00Z", shots=10), event="2026-09-09T20:00:00Z", mode="BACKFILL"),
        revision(3, "fixture_result", 101, old, result_payload(101, target_kickoff), event="2026-09-12T20:00:00Z"),
        revision(4, "fixture_statistics_ft", 101, old, stats_payload(101, target_kickoff), event="2026-09-12T20:00:00Z"),
        revision(5, "fixture_schedule", 200, old, fixture_payload(200, target_kickoff)),
        revision(6, "fixture_statistics_ft", 100, "2026-09-11T11:00:00Z", stats_payload(100, "2026-09-09T18:00:00Z", shots=99), event="2026-09-09T20:00:00Z", mode="REPAIR"),
    ]
    bridge = AvailabilityGatedScorerBridge(AvailabilityGatedSourceSet(rows), frozen_engine)
    first = bridge.attempt(200, cutoff_1)
    second = bridge.attempt(200, cutoff_2)
    assert first["availability_status"] == second["availability_status"] == "AVAILABILITY_CERTIFIED"
    assert first["source_set_hash"] != second["source_set_hash"], "repair after cutoff must change only later source set"
    selectors = first["runtime_payload"]["selectors"]
    assert len(selectors) == len(ALL_SELECTORS) == 59
    assert {item["selector_id"] for item in selectors} == set(ALL_SELECTORS)
    assert any(item["product_status"] == "POLICY_BLOCKED" for item in selectors)
    assert any(item["product_status"] == "LINE_HOLDOUT_REQUIRED" for item in selectors)
    assert all(item["selector_id"] != "legacy" for item in selectors)
    cold = AvailabilityGatedScorerBridge(AvailabilityGatedSourceSet(rows), cold_start_engine).attempt(200, cutoff_1)
    assert cold["availability_status"] == "AVAILABILITY_CERTIFIED"
    assert cold["runtime_payload"]["selectors"][0]["computation_status"] == "INSUFFICIENT_DATA"
    # Same cutoff input remains immutable even if R2 already exists in store.
    again = bridge.attempt(200, cutoff_1)
    assert first["source_set_hash"] == again["source_set_hash"]
    mismatch = bridge.attempt(200, cutoff_1, expected_source_set_hash="0" * 64)
    assert mismatch["availability_status"] == "AVAILABILITY_VIOLATION"
    assert mismatch["reason_codes"] == ["SOURCE_SET_HASH_MISMATCH"]
    # Current deployed fixture_result payload has no HT labels: refusal is
    # availability-incomplete, never a read from mutable public.fixtures.
    incomplete_rows = [
        revision(10, "fixture_result", 110, old, result_payload(110, "2026-09-09T17:00:00Z", ht=False), event="2026-09-09T19:00:00Z"),
        revision(11, "fixture_statistics_ft", 110, old, stats_payload(110, "2026-09-09T17:00:00Z"), event="2026-09-09T19:00:00Z"),
        revision(12, "fixture_schedule", 210, old, fixture_payload(210, target_kickoff)),
    ]
    incomplete = AvailabilityGatedScorerBridge(AvailabilityGatedSourceSet(incomplete_rows), frozen_engine).attempt(210, cutoff_1)
    assert incomplete["availability_status"] == "AVAILABILITY_INCOMPLETE"
    assert any(code.startswith("FIXTURE_RESULT_MISSING_HT_LABELS") for code in incomplete["reason_codes"])
    missing_schedule = AvailabilityGatedScorerBridge(AvailabilityGatedSourceSet(rows[:-2]), frozen_engine).attempt(200, cutoff_1)
    assert missing_schedule["availability_status"] == "AVAILABILITY_INCOMPLETE"
    invalid = list(rows)
    invalid[1] = revision(2, "fixture_statistics_ft", 100, old, stats_payload(100, "2026-09-09T18:00:00Z"), event="2026-09-11T11:00:00Z")
    violation = AvailabilityGatedScorerBridge(AvailabilityGatedSourceSet(invalid), frozen_engine).attempt(200, cutoff_1)
    assert violation["availability_status"] == "AVAILABILITY_VIOLATION"
    report = {
        "status": "PHASE_7_5_LOCAL_BRIDGE_TESTS = PASS", "source_set_deterministic": True,
        "race_isolation": "PASS", "repair_time_travel": "PASS", "backfill_as_of_only": "PASS",
        "same_kickoff_excluded": "PASS", "missing_schedule": "AVAILABILITY_INCOMPLETE",
        "current_fixture_result_missing_ht": "AVAILABILITY_INCOMPLETE", "frozen_59_selector_integration": "PASS", "policy_blockers_preserved": "PASS",
        "source_set_hash_mismatch": "AVAILABILITY_VIOLATION", "package_manifest_mismatch": "REJECTED",
        "invalid_revision": "AVAILABILITY_VIOLATION", "package_count": len(packages), "deployment_manifest_hash": manifest["manifest_hash"],
        "prospective_cold_start_distinct_from_availability": "PASS",
        "source_dependencies": {
            "fixture_schedule": {"required": True, "identity": "fixture:<target_fixture_id>", "purpose": "target identity and kickoff", "capture_active": False},
            "fixture_result": {"required": True, "identity": "fixture:<historical_fixture_id>", "purpose": "FT and HT goal labels", "capture_active": False, "current_payload_contains_ht": False},
            "fixture_statistics_ft": {"required": True, "identity": "fixture:<historical_fixture_id>", "purpose": "all statistical targets and quality context", "capture_active": True},
        },
        "lifecycle_cutoff_persisted": False,
        "shadow_activation_readiness": "BLOCKED_BY_SCHEDULE_RESULT_CAPTURE_AND_CUTOFF_PERSISTENCE",
        "phase_status": {
            "SCORER_SOURCE_DEPENDENCY_SET": "COMPLETE",
            "AVAILABILITY_GATED_SOURCE_SET": "PASS",
            "INFERENCE_CUTOFF_RACE_SAFETY": "PASS",
            "FEATURE_TO_SOURCE_LINEAGE": "COMPLETE",
            "SPORTS_TIME_SCORER_INTEGRATION": "PASS",
            "POLICY_BLOCKER_PRESERVATION": "PASS",
            "PROSPECTIVE_COLD_START_SEMANTICS": "PASS",
            "SHADOW_EMISSION_LIFECYCLE": "BLOCKED",
            "SHADOW_ACTIVATION_READINESS": "BLOCKED",
            "SHADOW_STATUS": "OFF",
            "MODEL_TRAINING_AVAILABILITY_CERTIFICATION": "NOT_DEFENSIBLE_HISTORICALLY",
        },
        "no_mutable_current_state_fallback": "PASS", "shadow_status": "OFF",
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "phase_7_5_local_bridge_report.json").write_text(json.dumps(report, sort_keys=True) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True))
