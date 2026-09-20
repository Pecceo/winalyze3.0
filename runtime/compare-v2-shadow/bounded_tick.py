"""One-shot production entrypoint for the certified bounded Compare V2 runner.

This file is intentionally only a composition boundary.  It neither changes
the certified closure nor creates, activates, schedules, or retries a run.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from uuid import UUID


RUNTIME_ROOT = Path(__file__).resolve().parent
CERTIFIED_CLOSURE = RUNTIME_ROOT / "research" / "compare_v2"
sys.path.insert(0, str(CERTIFIED_CLOSURE))

from bounded_shadow_orchestrator import BoundedShadowOrchestrator  # noqa: E402
from shadow_orchestrator import load_frozen_artifact_lock  # noqa: E402
from shadow_persistence_adapter import ShadowArtifactBinding  # noqa: E402
from shadow_runner_database import PsycopgRuntimeDatabase, RuntimeDatabaseError  # noqa: E402
from shadow_runtime_composition import build_bound_feature_snapshot, score_bound_feature_snapshot  # noqa: E402


def _public_result(result: object) -> dict[str, object]:
    """Return operational state only; DSNs and driver exceptions never escape."""
    return {
        "bounded_run_id": getattr(result, "bounded_run_id", None),
        "child_status": getattr(result, "child_status", None),
        "claim_status": getattr(result, "claim_status", None),
        "fixture_id": getattr(result, "fixture_id", None),
        "lifecycle_state": getattr(result, "lifecycle_state", None),
        "reason_codes": list(getattr(result, "reason_codes", ())),
        "slot_number": getattr(result, "slot_number", None),
        "status": getattr(result, "status", "UNKNOWN"),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Execute exactly one bounded Compare V2 shadow tick")
    parser.add_argument("--run-id", required=True, type=UUID, help="Existing bounded shadow run UUID")
    args = parser.parse_args(argv)

    database: PsycopgRuntimeDatabase | None = None
    try:
        artifact = ShadowArtifactBinding.from_mapping(load_frozen_artifact_lock(RUNTIME_ROOT).canonical())
        database = PsycopgRuntimeDatabase.from_environment()
        result = BoundedShadowOrchestrator(
            database,
            artifact,
            feature_snapshot_builder=build_bound_feature_snapshot,
            scorer=score_bound_feature_snapshot,
        ).tick(str(args.run_id))
    except (RuntimeDatabaseError, RuntimeError, ValueError):
        print(json.dumps({"entrypoint_status": "BLOCKED_RUNTIME_ERROR"}, sort_keys=True))
        return 2
    except Exception:
        print(json.dumps({"entrypoint_status": "BLOCKED_UNEXPECTED_ERROR"}, sort_keys=True))
        return 2
    finally:
        if database is not None:
            database.close()

    print(json.dumps({"entrypoint_status": "TICK_COMPLETED", **_public_result(result)}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
