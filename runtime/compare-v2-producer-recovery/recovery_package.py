"""Verify the separate cross-release recovery control package."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
MANIFEST = ROOT / "recovery_release_manifest.json"
RECOVERY_CONTROL_RELEASE_ID = "compare_v2_recovery_control_1_0_0"
RECOVERY_MANIFEST_SHA256 = "026fa7be29b70aed8a4992731cfaa13777594d94c80cc299d7afcf7fd3c750fc"


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify() -> None:
    if _sha(MANIFEST) != RECOVERY_MANIFEST_SHA256:
        raise RuntimeError("RECOVERY_MANIFEST_HASH_MISMATCH")
    payload = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if payload.get("recovery_control_release_id") != RECOVERY_CONTROL_RELEASE_ID:
        raise RuntimeError("RECOVERY_CONTROL_RELEASE_ID_MISMATCH")
    for item in payload.get("files", []):
        path = REPOSITORY_ROOT / str(item["path"])
        if not path.is_file() or _sha(path) != item["sha256"]:
            raise RuntimeError("RECOVERY_PACKAGE_FILE_HASH_MISMATCH")
    producer_manifest = REPOSITORY_ROOT / "runtime" / "compare-v2-producer" / "producer_release_manifest.json"
    if _sha(producer_manifest) != payload.get("producer_package_manifest_sha256"):
        raise RuntimeError("RECOVERY_PRODUCER_PACKAGE_HASH_MISMATCH")
