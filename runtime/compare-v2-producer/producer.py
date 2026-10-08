"""One finite normal-production Compare V2 producer batch and then exit."""
from __future__ import annotations

import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
FROZEN_RUNTIME_ROOT = REPOSITORY_ROOT / "runtime" / "compare-v2-shadow"
FROZEN_CLOSURE = FROZEN_RUNTIME_ROOT / "research" / "compare_v2"
sys.path.insert(0, str(FROZEN_CLOSURE))

from producer_database import ProducerDatabase, ProducerDatabaseError  # noqa: E402
from producer_runtime import ProducerBatchRunner  # noqa: E402
from shadow_runtime_composition import build_bound_feature_snapshot  # noqa: E402
from producer_wave2a import score_wave2a_bound_feature_snapshot  # noqa: E402
from producer_package import PACKAGE_MANIFEST_SHA256, PRODUCER_RELEASE_ID, verify  # noqa: E402


def main() -> int:
    database: ProducerDatabase | None = None
    try:
        verify()
        database = ProducerDatabase.from_environment()
        result = ProducerBatchRunner(
            database,
            release_id=PRODUCER_RELEASE_ID,
            package_manifest_sha256=PACKAGE_MANIFEST_SHA256,
            feature_snapshot_builder=build_bound_feature_snapshot,
            scorer=score_wave2a_bound_feature_snapshot,
        ).run()
    except (ProducerDatabaseError, OSError, RuntimeError, ValueError):
        print(json.dumps({"producer_status": "BLOCKED_RUNTIME_ERROR"}, sort_keys=True))
        return 2
    except Exception:
        print(json.dumps({"producer_status": "BLOCKED_UNEXPECTED_ERROR"}, sort_keys=True))
        return 2
    finally:
        if database is not None:
            database.close()

    print(json.dumps({
        "producer_status": result.status,
        "batch_id": result.batch_id,
        "cutoff_at": result.cutoff_at,
        "processed": result.processed,
        "emitted": result.emitted,
        "failed_retryable": result.failed_retryable,
        "failed_terminal": result.failed_terminal,
        "fixture_count": len(result.fixtures),
    }, sort_keys=True))
    return 0 if result.status == "COMPLETED" else 2


if __name__ == "__main__":
    raise SystemExit(main())
