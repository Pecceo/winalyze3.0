"""Verify the normal producer overlay and the unchanged frozen scorer closure."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
MANIFEST = ROOT / "producer_release_manifest.json"
PRODUCER_RELEASE_ID = "compare_v2_producer_1_1_0"
PACKAGE_MANIFEST_SHA256 = "a230ff2f9cadb9f9e900ef51c619039a51eba19685ea92e7fc792d3d81f3bebe"


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify() -> None:
    if _sha(MANIFEST) != PACKAGE_MANIFEST_SHA256:
        raise RuntimeError("PRODUCER_MANIFEST_HASH_MISMATCH")
    payload = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if payload.get("producer_release_id") != PRODUCER_RELEASE_ID:
        raise RuntimeError("PRODUCER_RELEASE_ID_MISMATCH")
    for item in payload.get("files", []):
        path = REPOSITORY_ROOT / str(item["path"])
        if not path.is_file() or _sha(path) != item["sha256"]:
            raise RuntimeError("PRODUCER_PACKAGE_FILE_HASH_MISMATCH")
