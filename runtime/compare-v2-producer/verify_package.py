"""Command-line package verification for the normal producer release."""
from __future__ import annotations

import json
from producer_package import PACKAGE_MANIFEST_SHA256, PRODUCER_RELEASE_ID, verify


def main() -> int:
    try:
        verify()
    except (OSError, ValueError, RuntimeError):
        print(json.dumps({"package_integrity": "FAIL"}, sort_keys=True))
        return 2
    print(json.dumps({
        "package_integrity": "PASS",
        "producer_release_id": PRODUCER_RELEASE_ID,
        "package_manifest_sha256": PACKAGE_MANIFEST_SHA256,
    }, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
