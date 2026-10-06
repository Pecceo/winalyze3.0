"""Verify the normal producer overlay and the unchanged frozen scorer closure."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[1]
MANIFEST = ROOT / "producer_release_manifest.json"
PRODUCER_RELEASE_ID = "compare_v2_producer_1_1_1"
PACKAGE_MANIFEST_SHA256 = "69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3"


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
