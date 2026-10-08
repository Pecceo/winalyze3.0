from __future__ import annotations

import math
from pathlib import Path
import sys
import unittest

import numpy as np


PACKAGE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PACKAGE_ROOT))

from producer_wave1 import canonical_hash  # noqa: E402
from producer_wave2a import (  # noqa: E402
    FAILED_WAVE2_SELECTORS,
    FOULS_PACKAGE_HASH,
    WAVE2A_SERVING_ALLOWLIST,
    build_fouls_overlay,
)


def _selector(selector_id: str, *, product_status: str = "LINE_HOLDOUT_REQUIRED") -> dict:
    total = 25.2
    line = max(0.5, math.floor(total) + 0.5)
    pmf = np.array([0.2, 0.3, 0.5])
    value = [{
        "engine_id": "fouls_ft_nb_deployment_v1",
        "expected": {"home": 12.1, "away": 13.1, "total": total},
        "distribution": {"home_pmf": pmf, "away_pmf": pmf, "total_pmf": pmf},
        "dynamic_line": line,
    }]
    item = {
        "selector_id": selector_id,
        "fixture_id": 99,
        "family": "FOULS_FT" if selector_id == "fouls" else "FAILED_FAMILY",
        "line_contract_id": "fouls_ft_dynamic_half_line_v1",
        "value": value,
        "line": line,
        "feature_snapshot_id": "a" * 64,
        "universe_version": "future_winalyze_v1",
        "computation_status": "COMPUTED",
        "product_status": product_status,
    }
    item["provenance_hash"] = canonical_hash(item)
    return item


class Wave2AFoulsTests(unittest.TestCase):
    def test_frozen_dynamic_line_and_package_are_preserved(self) -> None:
        overlay = build_fouls_overlay({"selectors": [_selector("fouls")]})
        self.assertEqual(overlay["selector_id"], "fouls")
        self.assertEqual(overlay["line"], 25.5)
        self.assertEqual(overlay["value"]["dynamic_line"], 25.5)
        self.assertEqual(overlay["value"]["package_hash"], FOULS_PACKAGE_HASH)
        self.assertEqual(overlay["product_status"], "READY")

    def test_failed_markets_cannot_enter_the_serving_overlay(self) -> None:
        selectors = [_selector("fouls")] + [_selector(item) for item in FAILED_WAVE2_SELECTORS]
        overlay = build_fouls_overlay({"selectors": selectors})
        self.assertEqual(WAVE2A_SERVING_ALLOWLIST, (overlay["selector_id"],))
        self.assertTrue(FAILED_WAVE2_SELECTORS.isdisjoint(WAVE2A_SERVING_ALLOWLIST))

    def test_non_frozen_line_is_rejected(self) -> None:
        fouls = _selector("fouls")
        fouls["value"][0]["dynamic_line"] = 24.5
        with self.assertRaisesRegex(ValueError, "DYNAMIC_LINE_MISMATCH"):
            build_fouls_overlay({"selectors": [fouls]})

    def test_source_cannot_be_premarked_ready(self) -> None:
        with self.assertRaisesRegex(ValueError, "FROZEN_SOURCE_INVALID"):
            build_fouls_overlay({"selectors": [_selector("fouls", product_status="READY")]})


if __name__ == "__main__":
    unittest.main()
