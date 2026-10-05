"""Wave 1 serving overlay over the unchanged frozen Compare V2 scorer.

Only the normal producer imports this module.  The 59 frozen selector records
are left intact; eight versioned, exact market records are added separately.
"""
from __future__ import annotations

import hashlib
import json
import math
from typing import Any, Mapping, Sequence

import numpy as np

from offline_point_in_time_scorer import SportsTimeScorer
from parametric_unified_engine import ALL_SELECTORS, ParametricCompareV2
from shadow_orchestrator import ShadowOrchestrator


WAVE1_REGISTRY_VERSION = "compare_v2_wave1_selector_v1"
FROZEN_DEPLOYMENT_MANIFEST_SHA256 = "b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93"
FROZEN_SELECTOR_REGISTRY_SHA256 = "9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4"
RELEASE_UNIVERSE_VERSION = "future_winalyze_v1_excludes_27_390_486_609"
H1_MATCH_LINES = (0.5, 1.5, 2.5)
H1_TEAM_LINES = (0.5, 1.5)
FT_MATCH_LINES = (0.5, 1.5, 2.5, 3.5, 4.5)
FT_TEAM_LINES = (0.5, 1.5, 2.5, 3.5, 4.5)
WAVE1_SELECTORS = (
    "uo_match_1h", "uo_team_1h", "c06_gng_uo", "c16_uo_home_away",
    "cc_goal_or_over", "cc_goal_or_under", "cc_nogoal_or_over", "cc_nogoal_or_under",
)


def canonical_hash(value: object) -> str:
    def default(item: object) -> object:
        if hasattr(item, "tolist"):
            return item.tolist()
        if hasattr(item, "item"):
            return item.item()
        if hasattr(item, "isoformat"):
            return item.isoformat()
        raise TypeError(type(item).__name__)

    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True,
                         allow_nan=False, default=default)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _distribution(value: object, *, dimensions: int) -> np.ndarray:
    array = np.asarray(value, dtype=float)
    if array.ndim != dimensions or any(size < 2 for size in array.shape):
        raise ValueError("WAVE1_DISTRIBUTION_SHAPE_INVALID")
    if not np.isfinite(array).all() or (array < -1e-12).any():
        raise ValueError("WAVE1_DISTRIBUTION_MASS_INVALID")
    total = float(array.sum())
    if not math.isclose(total, 1.0, rel_tol=0.0, abs_tol=1e-9):
        raise ValueError("WAVE1_DISTRIBUTION_NOT_NORMALIZED")
    return np.maximum(array, 0.0) / total


def _ou(pmf: np.ndarray, lines: tuple[float, ...]) -> dict[str, dict[str, float]]:
    return {
        str(line): {
            "over": float(pmf[int(line) + 1:].sum()),
            "under": float(pmf[:int(line) + 1].sum()),
        }
        for line in lines
    }


def derive_exact_probabilities(ft_matrix: object, h1_matrix: object) -> dict[str, object]:
    """Enumerate frozen score cells; never multiply market marginals."""
    ft = _distribution(ft_matrix, dimensions=2)
    h1 = _distribution(h1_matrix, dimensions=2)
    h1_home, h1_away = h1.sum(axis=1), h1.sum(axis=0)
    h1_direct = np.bincount(
        np.add.outer(np.arange(h1.shape[0]), np.arange(h1.shape[1])).ravel(),
        weights=h1.ravel(), minlength=h1.shape[0] + h1.shape[1] - 1,
    )
    home_goals, away_goals = np.indices(ft.shape)
    total_goals = home_goals + away_goals
    goal = (home_goals > 0) & (away_goals > 0)

    c06: dict[str, dict[str, float]] = {}
    c16: dict[str, dict[str, float]] = {}
    chances: dict[str, dict[str, dict[str, float]]] = {name: {} for name in WAVE1_SELECTORS[4:]}
    for line in FT_MATCH_LINES:
        over = total_goals > line
        under = ~over
        c06[str(line)] = {
            f"{goal_side}_{total_side}": float(ft[goal_mask & total_mask].sum())
            for goal_side, goal_mask in (("goal", goal), ("nogoal", ~goal))
            for total_side, total_mask in (("over", over), ("under", under))
        }
        for name, event in (
            ("cc_goal_or_over", goal | over),
            ("cc_goal_or_under", goal | under),
            ("cc_nogoal_or_over", ~goal | over),
            ("cc_nogoal_or_under", ~goal | under),
        ):
            chances[name][str(line)] = {
                "yes": float(ft[event].sum()),
                "no": float(ft[~event].sum()),
            }
    for line in FT_TEAM_LINES:
        home_over, away_over = home_goals > line, away_goals > line
        c16[str(line)] = {
            f"home_{home_side}_away_{away_side}": float(ft[home_mask & away_mask].sum())
            for home_side, home_mask in (("over", home_over), ("under", ~home_over))
            for away_side, away_mask in (("over", away_over), ("under", ~away_over))
        }
    return {
        "uo_match_1h": _ou(h1_direct, H1_MATCH_LINES),
        "uo_team_1h": {
            "home": _ou(h1_home, H1_TEAM_LINES),
            "away": _ou(h1_away, H1_TEAM_LINES),
        },
        "c06_gng_uo": c06,
        "c16_uo_home_away": c16,
        **chances,
    }


class _CapturingScorer(SportsTimeScorer):
    """Observe the frozen scorer's return values without changing them."""

    def __init__(self) -> None:
        super().__init__()
        self.ft: dict[str, Any] | None = None
        self.h1: dict[str, Any] | None = None

    def score_goal_ft(self, history: Any, target: dict[str, Any]) -> dict[str, Any]:
        self.ft = super().score_goal_ft(history, target)
        return self.ft

    def score_goal_1h(self, history: Any, target: dict[str, Any]) -> dict[str, Any]:
        self.h1 = super().score_goal_1h(history, target)
        return self.h1


def score_wave1_bound_feature_snapshot(
    attempt: Mapping[str, Any], rows: Sequence[Mapping[str, Any]], snapshot: Mapping[str, Any],
) -> dict[str, Any]:
    """Run one frozen inference and append a separately versioned serving overlay."""
    del attempt, rows
    scorer = _CapturingScorer()
    payload = ParametricCompareV2(scorer=scorer).infer(
        dict(snapshot["target"]), dict(snapshot["histories"])
    )
    selectors = payload.get("selectors")
    if not isinstance(selectors, list) or len(selectors) != len(ALL_SELECTORS):
        raise ValueError("FROZEN_SELECTOR_COUNT_MISMATCH")
    if scorer.ft is None or scorer.h1 is None:
        raise ValueError("WAVE1_REQUIRED_GOAL_PRIMITIVE_UNAVAILABLE")
    values = derive_exact_probabilities(
        scorer.ft["summary"]["score_matrix"], scorer.h1["summary"]["score_matrix"]
    )
    wave1 = []
    for selector_id in WAVE1_SELECTORS:
        period = "H1" if selector_id.startswith("uo_") else "FT"
        scope = "team" if selector_id == "uo_team_1h" else "match"
        item = {
            "selector_id": selector_id,
            "fixture_id": int(snapshot["target"]["fixture_id"]),
            "period": period,
            "scope": scope,
            "value": values[selector_id],
            "derivation_contract": WAVE1_REGISTRY_VERSION,
            "line_contract_id": (
                "goal_1h_match_static_v1" if selector_id == "uo_match_1h" else
                "goal_1h_team_static_v1" if selector_id == "uo_team_1h" else
                "goal_ft_team_static_v1" if selector_id == "c16_uo_home_away" else
                "goal_ft_match_static_v1"
            ),
            "engine_id": (
                "goal_1h_blended_generative" if period == "H1" else
                "goal_ft_base_score_distribution_shared_poisson_core"
            ),
            "feature_snapshot_id": snapshot["feature_snapshot_id"],
            "source_revision_set_hash": snapshot["source_revision_set_hash"],
            "deployment_manifest_hash": FROZEN_DEPLOYMENT_MANIFEST_SHA256,
            "frozen_selector_registry_hash": FROZEN_SELECTOR_REGISTRY_SHA256,
            "universe_version": RELEASE_UNIVERSE_VERSION,
            "computation_status": "COMPUTED",
            "product_status": "READY",
        }
        item["provenance_hash"] = canonical_hash(item)
        wave1.append(item)
    payload["wave1_registry_version"] = WAVE1_REGISTRY_VERSION
    payload["wave1_selectors"] = wave1
    return {
        "selector_outputs": payload,
        "selector_status_summary": ShadowOrchestrator._selector_summary(payload),
        "availability_notes": [],
        "provenance_root_hash": canonical_hash({
            "feature_snapshot_id": snapshot["feature_snapshot_id"],
            "source_revision_set_hash": snapshot["source_revision_set_hash"],
            "selector_outputs": payload,
        }),
    }
