"""Exact-cell certification for the eight Wave 1 serving markets."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "compare-v2-shadow" / "research" / "compare_v2"))
sys.path.insert(0, str(ROOT))

from producer_wave1 import canonical_hash, derive_exact_probabilities, score_wave1_bound_feature_snapshot  # noqa: E402


class Wave1ExactMathTests(unittest.TestCase):
    def test_frozen_selector_payload_is_unchanged_by_producer_overlay(self) -> None:
        from run_phase_7_5_shadow_readiness import (  # noqa: PLC0415
            fixture_payload, result_payload, revision, stats_payload,
        )
        from availability_gated_scorer_bridge import AvailabilityGatedSourceSet  # noqa: PLC0415
        from shadow_runtime_composition import score_bound_feature_snapshot  # noqa: PLC0415

        old_kickoff = "2026-09-09T18:00:00Z"
        target_kickoff = "2026-09-12T18:00:00Z"
        revisions = [
            revision(1, "fixture_result", 100, "2026-09-10T10:00:00Z", result_payload(100, old_kickoff)),
            revision(2, "fixture_statistics_ft", 100, "2026-09-10T10:00:00Z", stats_payload(100, old_kickoff)),
            revision(3, "fixture_schedule", 200, "2026-09-10T10:00:00Z", fixture_payload(200, target_kickoff)),
        ]
        source = AvailabilityGatedSourceSet(revisions).build(200, "2026-09-11T10:00:00Z")
        self.assertEqual(source.status, "AVAILABILITY_CERTIFIED")
        target = dict(source.target)
        target["feature_snapshot_id"] = source.feature_snapshot_hash
        snapshot = {
            "feature_snapshot_id": source.feature_snapshot_hash,
            "source_revision_set_hash": "a" * 64,
            "target": target,
            "histories": AvailabilityGatedSourceSet.materialize_histories(source),
        }
        frozen = score_bound_feature_snapshot({}, [], snapshot)
        wave1 = score_wave1_bound_feature_snapshot({}, [], snapshot)
        self.assertEqual(
            canonical_hash(frozen["selector_outputs"]["selectors"]),
            canonical_hash(wave1["selector_outputs"]["selectors"]),
        )
        self.assertEqual(len(wave1["selector_outputs"]["wave1_selectors"]), 8)
        self.assertEqual({x["product_status"] for x in wave1["selector_outputs"]["wave1_selectors"]}, {"READY"})
        from offline_point_in_time_scorer import SportsTimeScorer  # noqa: PLC0415
        scorer = SportsTimeScorer()
        ft_matrix = scorer.score_goal_ft(snapshot["histories"]["GOAL_FT"], target)["summary"]["score_matrix"]
        h1_matrix = scorer.score_goal_1h(snapshot["histories"]["GOAL_1H"], target)["summary"]["score_matrix"]
        values = {item["selector_id"]: item["value"] for item in wave1["selector_outputs"]["wave1_selectors"]}
        self.assertAlmostEqual(
            values["uo_match_1h"]["1.5"]["over"],
            sum(float(p) for (h, a), p in np.ndenumerate(h1_matrix) if h + a > 1.5), places=12,
        )
        self.assertAlmostEqual(
            values["c06_gng_uo"]["2.5"]["goal_over"],
            sum(float(p) for (h, a), p in np.ndenumerate(ft_matrix) if h > 0 and a > 0 and h + a > 2.5), places=12,
        )
        self.assertAlmostEqual(
            values["c16_uo_home_away"]["1.5"]["home_over_away_under"],
            sum(float(p) for (h, a), p in np.ndenumerate(ft_matrix) if h > 1.5 and a <= 1.5), places=12,
        )
        self.assertAlmostEqual(
            values["cc_nogoal_or_over"]["2.5"]["yes"],
            sum(float(p) for (h, a), p in np.ndenumerate(ft_matrix) if not (h > 0 and a > 0) or h + a > 2.5), places=12,
        )

    def test_every_market_matches_direct_score_cell_enumeration(self) -> None:
        ft = np.array([[0.05, 0.15, 0.10], [0.20, 0.10, 0.05], [0.05, 0.10, 0.20]])
        h1 = np.array([[0.10, 0.15, 0.05], [0.20, 0.25, 0.05], [0.05, 0.05, 0.10]])
        result = derive_exact_probabilities(ft, h1)

        for line in (0.5, 1.5, 2.5):
            key = str(line)
            over = sum(float(p) for (home, away), p in np.ndenumerate(h1) if home + away > line)
            self.assertAlmostEqual(result["uo_match_1h"][key]["over"], over)
            self.assertAlmostEqual(sum(result["uo_match_1h"][key].values()), 1.0)
            if line <= 1.5:
                for side, index in (("home", 0), ("away", 1)):
                    over_team = sum(float(p) for cell, p in np.ndenumerate(h1) if cell[index] > line)
                    self.assertAlmostEqual(result["uo_team_1h"][side][key]["over"], over_team)
                    self.assertAlmostEqual(sum(result["uo_team_1h"][side][key].values()), 1.0)
        h1_over = [result["uo_match_1h"][str(line)]["over"] for line in (0.5, 1.5, 2.5)]
        self.assertEqual(h1_over, sorted(h1_over, reverse=True))

        for line in (0.5, 1.5, 2.5, 3.5, 4.5):
            key = str(line)
            for goal in (True, False):
                for over in (True, False):
                    direct = sum(
                        float(p) for (home, away), p in np.ndenumerate(ft)
                        if ((home > 0 and away > 0) == goal) and ((home + away > line) == over)
                    )
                    name = f"{'goal' if goal else 'nogoal'}_{'over' if over else 'under'}"
                    self.assertAlmostEqual(result["c06_gng_uo"][key][name], direct)
            self.assertAlmostEqual(sum(result["c06_gng_uo"][key].values()), 1.0)
            for market, event in (
                ("cc_goal_or_over", lambda h, a: (h > 0 and a > 0) or h + a > line),
                ("cc_goal_or_under", lambda h, a: (h > 0 and a > 0) or h + a <= line),
                ("cc_nogoal_or_over", lambda h, a: not (h > 0 and a > 0) or h + a > line),
                ("cc_nogoal_or_under", lambda h, a: not (h > 0 and a > 0) or h + a <= line),
            ):
                direct = sum(float(p) for (home, away), p in np.ndenumerate(ft) if event(home, away))
                self.assertAlmostEqual(result[market][key]["yes"], direct)
                self.assertAlmostEqual(sum(result[market][key].values()), 1.0)
            for home_over in (True, False):
                for away_over in (True, False):
                    direct = sum(
                        float(p) for (home, away), p in np.ndenumerate(ft)
                        if (home > line) == home_over and (away > line) == away_over
                    )
                    name = f"home_{'over' if home_over else 'under'}_away_{'over' if away_over else 'under'}"
                    self.assertAlmostEqual(result["c16_uo_home_away"][key][name], direct)
            self.assertAlmostEqual(sum(result["c16_uo_home_away"][key].values()), 1.0)

        # This correlated FT matrix is not a product of home and away marginals.
        joint = result["c16_uo_home_away"]["0.5"]["home_over_away_over"]
        independent = float(ft[1:, :].sum() * ft[:, 1:].sum())
        self.assertNotAlmostEqual(joint, independent)
        # A union has a real overlap and cannot be computed by naive addition.
        union = result["cc_goal_or_over"]["1.5"]["yes"]
        naive = float(ft[1:, 1:].sum() + sum(p for (h, a), p in np.ndenumerate(ft) if h + a > 1.5))
        self.assertNotAlmostEqual(union, naive)

    def test_zero_one_and_single_cell_boundaries(self) -> None:
        zero_zero = np.zeros((3, 3))
        zero_zero[0, 0] = 1.0
        result = derive_exact_probabilities(zero_zero, zero_zero)
        self.assertEqual(result["c06_gng_uo"]["0.5"]["nogoal_under"], 1.0)
        self.assertEqual(result["cc_goal_or_over"]["0.5"]["yes"], 0.0)
        self.assertEqual(result["cc_nogoal_or_under"]["0.5"]["yes"], 1.0)
        self.assertEqual(result["uo_match_1h"]["0.5"]["over"], 0.0)
        single = np.zeros((3, 3))
        single[2, 1] = 1.0
        result = derive_exact_probabilities(single, single)
        self.assertEqual(result["c16_uo_home_away"]["0.5"]["home_over_away_over"], 1.0)
        self.assertEqual(result["cc_goal_or_over"]["0.5"]["yes"], 1.0)

    def test_normalization_tolerance_and_invalid_mass(self) -> None:
        almost = np.array([[1.0 + 1e-11, 0.0], [0.0, 0.0]])
        self.assertEqual(derive_exact_probabilities(almost, almost)["uo_match_1h"]["0.5"]["under"], 1.0)
        with self.assertRaisesRegex(ValueError, "NOT_NORMALIZED"):
            derive_exact_probabilities(np.array([[0.3, 0.0], [0.0, 0.0]]), almost)
        with self.assertRaisesRegex(ValueError, "MASS_INVALID"):
            derive_exact_probabilities(np.array([[float("nan"), 0.0], [0.0, 0.0]]), almost)


if __name__ == "__main__":
    unittest.main()
