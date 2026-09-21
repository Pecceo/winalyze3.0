"""Verify the promoted frozen artifacts and required runtime closure paths."""
from __future__ import annotations

import json
from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parent
CERTIFIED_CLOSURE = ROOT / "research" / "compare_v2"
sys.path.insert(0, str(CERTIFIED_CLOSURE))

from shadow_orchestrator import load_frozen_artifact_lock  # noqa: E402


REQUIRED_PATHS = (
    "bounded_shadow_orchestrator.py",
    "shadow_one_shot_runner.py",
    "shadow_runner_database.py",
    "shadow_runtime_composition.py",
    "shadow_runtime_principal.py",
    "phase_7_2_artifacts/deployment_manifest.json",
    "phase_7_5_artifacts/phase_7_5_availability_gated_bridge_provenance_v1.json",
)


def main() -> int:
    missing = [path for path in REQUIRED_PATHS if not (CERTIFIED_CLOSURE / path).is_file()]
    if missing:
        print(json.dumps({"package_integrity": "FAIL", "missing_count": len(missing)}, sort_keys=True))
        return 2
    try:
        artifact = load_frozen_artifact_lock(ROOT).canonical()
    except (OSError, ValueError):
        print(json.dumps({"package_integrity": "FAIL", "artifact_lock": "INVALID"}, sort_keys=True))
        return 2
    print(json.dumps({"artifact_lock": artifact, "package_integrity": "PASS", "required_path_count": len(REQUIRED_PATHS)}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
