"""Wave 2A fouls-only serving overlay over the frozen Compare V2 scorer."""
from __future__ import annotations

import math
from typing import Any, Mapping, Sequence

import numpy as np

from producer_wave1 import (
    RELEASE_UNIVERSE_VERSION,
    canonical_hash,
    score_wave1_bound_feature_snapshot,
)


WAVE2A_REGISTRY_VERSION = "compare_v2_wave2a_fouls_selector_v1"
WAVE2A_SERVING_ALLOWLIST_SHA256 = "370089ec4ce054611923cd18cba984c0264e135c410231f27876c8236fd37974"
FOULS_PACKAGE_ID = "fouls_ft_nb_deployment_v1"
FOULS_PACKAGE_HASH = "009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845"
HOLDOUT_CERTIFICATION_SHA256 = "692ff4460cdd75185f3b67b281452a0c5f49682bd001ed79a88a9360fc3a4224"
POST_HOLDOUT_SPLIT_SHA256 = "7de05535f99abe1d9f83214f5f6540c423bd6cbe916622e47f409e246993a2b9"
WAVE2A_SERVING_ALLOWLIST = ("fouls",)
FAILED_WAVE2_SELECTORS = frozenset(
    {"shotsTotal", "shotsOnTarget", "corners", "saves", "offsides"}
)


def _finite_non_negative(value: object, error: str) -> float:
    numeric = float(value)
    if not math.isfinite(numeric) or numeric < 0:
        raise ValueError(error)
    return numeric


def _validated_pmf(value: object, name: str) -> list[float]:
    pmf = np.asarray(value, dtype=float)
    if pmf.ndim != 1 or len(pmf) < 2 or not np.isfinite(pmf).all() or (pmf < -1e-12).any():
        raise ValueError(f"WAVE2A_FOULS_{name}_INVALID")
    if not math.isclose(float(pmf.sum()), 1.0, rel_tol=0.0, abs_tol=1e-9):
        raise ValueError(f"WAVE2A_FOULS_{name}_NOT_NORMALIZED")
    return np.maximum(pmf, 0.0).tolist()


def build_fouls_overlay(selector_outputs: Mapping[str, Any]) -> dict[str, Any]:
    selectors = selector_outputs.get("selectors")
    if not isinstance(selectors, list):
        raise ValueError("WAVE2A_FROZEN_SELECTORS_MISSING")
    matches = [item for item in selectors if item.get("selector_id") == "fouls"]
    if len(matches) != 1:
        raise ValueError("WAVE2A_FOULS_SELECTOR_CARDINALITY_INVALID")
    source = matches[0]
    if (
        source.get("family") != "FOULS_FT"
        or source.get("computation_status") != "COMPUTED"
        or source.get("product_status") != "LINE_HOLDOUT_REQUIRED"
        or source.get("line_contract_id") != "fouls_ft_dynamic_half_line_v1"
    ):
        raise ValueError("WAVE2A_FOULS_FROZEN_SOURCE_INVALID")
    values = source.get("value")
    if not isinstance(values, list) or len(values) != 1:
        raise ValueError("WAVE2A_FOULS_CANDIDATE_CARDINALITY_INVALID")
    candidate = values[0]
    if not isinstance(candidate, dict) or candidate.get("engine_id") != FOULS_PACKAGE_ID:
        raise ValueError("WAVE2A_FOULS_PACKAGE_INVALID")
    expected = candidate.get("expected")
    distribution = candidate.get("distribution")
    if not isinstance(expected, dict) or not isinstance(distribution, dict):
        raise ValueError("WAVE2A_FOULS_VALUE_INVALID")
    home = _finite_non_negative(expected.get("home"), "WAVE2A_FOULS_EXPECTED_INVALID")
    away = _finite_non_negative(expected.get("away"), "WAVE2A_FOULS_EXPECTED_INVALID")
    total = _finite_non_negative(expected.get("total"), "WAVE2A_FOULS_EXPECTED_INVALID")
    if not math.isclose(total, home + away, rel_tol=0.0, abs_tol=1e-9):
        raise ValueError("WAVE2A_FOULS_EXPECTED_TOTAL_MISMATCH")
    dynamic_line = _finite_non_negative(
        candidate.get("dynamic_line"), "WAVE2A_FOULS_DYNAMIC_LINE_INVALID"
    )
    frozen_line = _finite_non_negative(source.get("line"), "WAVE2A_FOULS_DYNAMIC_LINE_INVALID")
    expected_line = max(0.5, math.floor(home + away) + 0.5)
    if dynamic_line != expected_line or frozen_line != expected_line:
        raise ValueError("WAVE2A_FOULS_DYNAMIC_LINE_MISMATCH")
    normalized_distribution = {
        "home_pmf": _validated_pmf(distribution.get("home_pmf"), "HOME_PMF"),
        "away_pmf": _validated_pmf(distribution.get("away_pmf"), "AWAY_PMF"),
        "total_pmf": _validated_pmf(distribution.get("total_pmf"), "TOTAL_PMF"),
    }
    overlay = {
        "selector_id": "fouls",
        "fixture_id": int(source["fixture_id"]),
        "family": "FOULS_FT",
        "period": "FT",
        "scope": "match",
        "value": {
            "engine_id": FOULS_PACKAGE_ID,
            "package_hash": FOULS_PACKAGE_HASH,
            "expected": {"home": home, "away": away, "total": total},
            "distribution": normalized_distribution,
            "dynamic_line": dynamic_line,
        },
        "line": dynamic_line,
        "engine_id": FOULS_PACKAGE_ID,
        "derivation_contract": WAVE2A_REGISTRY_VERSION,
        "line_contract_id": "fouls_ft_dynamic_half_line_v1",
        "feature_snapshot_id": source.get("feature_snapshot_id"),
        "universe_version": RELEASE_UNIVERSE_VERSION,
        "computation_status": "COMPUTED",
        "product_status": "READY",
        "serving_allowlist_sha256": WAVE2A_SERVING_ALLOWLIST_SHA256,
        "holdout_certification_sha256": HOLDOUT_CERTIFICATION_SHA256,
        "post_holdout_split_sha256": POST_HOLDOUT_SPLIT_SHA256,
        "frozen_selector_provenance_hash": source.get("provenance_hash"),
    }
    overlay["provenance_hash"] = canonical_hash(overlay)
    return overlay


def score_wave2a_bound_feature_snapshot(
    attempt: Mapping[str, Any], rows: Sequence[Mapping[str, Any]], snapshot: Mapping[str, Any]
) -> dict[str, Any]:
    output = score_wave1_bound_feature_snapshot(attempt, rows, snapshot)
    selector_outputs = output["selector_outputs"]
    overlay = build_fouls_overlay(selector_outputs)
    wave2a = [overlay]
    if tuple(item["selector_id"] for item in wave2a) != WAVE2A_SERVING_ALLOWLIST:
        raise ValueError("WAVE2A_SERVING_ALLOWLIST_VIOLATION")
    if any(item["selector_id"] in FAILED_WAVE2_SELECTORS for item in wave2a):
        raise ValueError("WAVE2A_FAILED_MARKET_LEAK")
    selector_outputs["wave2a_registry_version"] = WAVE2A_REGISTRY_VERSION
    selector_outputs["wave2a_serving_allowlist"] = list(WAVE2A_SERVING_ALLOWLIST)
    selector_outputs["wave2a_selectors"] = wave2a
    output["provenance_root_hash"] = canonical_hash(
        {
            "feature_snapshot_id": snapshot["feature_snapshot_id"],
            "source_revision_set_hash": snapshot["source_revision_set_hash"],
            "selector_outputs": selector_outputs,
        }
    )
    return output
