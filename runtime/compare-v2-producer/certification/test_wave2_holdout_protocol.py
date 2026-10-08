from __future__ import annotations

import hashlib
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
CERTIFICATION = Path(__file__).resolve().parent


def load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


class Wave2HoldoutProtocolTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.protocol = load(CERTIFICATION / "wave2_holdout_protocol_v1.json")
        cls.gates = load(CERTIFICATION / "wave2_holdout_gate_evidence_v1.json")
        cls.preflight = load(CERTIFICATION / "wave2_holdout_preflight_2026-10-07.json")
        cls.final_set = load(
            CERTIFICATION / "wave2_holdout_final_eligible_fixture_set_v1.json"
        )
        cls.certification = load(
            CERTIFICATION / "wave2_holdout_certification_v1.json"
        )
        cls.post_holdout_split = load(
            CERTIFICATION / "wave2_post_holdout_split_v1.json"
        )
        cls.deployment = load(
            ROOT
            / "runtime/compare-v2-shadow/research/compare_v2/phase_7_2_artifacts/deployment_manifest.json"
        )

    def test_exact_base_and_unscored_boundary_are_frozen(self) -> None:
        self.assertEqual(
            self.protocol["base_commit"],
            "430c22db6d456f5becd7a08c3afe690c9a1c35b3",
        )
        self.assertEqual(self.protocol["gate_source"], "PRE_HOLDOUT")
        self.assertFalse(self.protocol["holdout"]["scored"])
        self.assertFalse(self.protocol["holdout"]["outcomes_inspected_for_gate_definition"])
        self.assertFalse(self.preflight["outcome_values_projected"])
        self.assertFalse(self.preflight["holdout_scored"])

    def test_six_package_hashes_match_frozen_deployment_manifest(self) -> None:
        deployment_path = (
            ROOT
            / "runtime/compare-v2-shadow/research/compare_v2/phase_7_2_artifacts/deployment_manifest.json"
        )
        self.assertEqual(
            sha256(deployment_path), self.protocol["deployment_manifest"]["sha256"]
        )
        self.assertEqual(
            self.deployment["manifest_hash"],
            self.protocol["deployment_manifest"]["internal_hash"],
        )
        expected = {
            item["deployment_package_id"]: item["package_hash"]
            for item in self.deployment["packages"]
        }
        self.assertEqual(len(self.protocol["markets"]), 6)
        for market in self.protocol["markets"].values():
            self.assertEqual(
                market["package_sha256"], expected[market["deployment_package_id"]]
            )

    def test_numeric_limits_equal_derived_pre_holdout_evidence(self) -> None:
        self.assertEqual(
            self.protocol["frozen_line_contract"]["rule"], self.gates["line_rule"]
        )
        for market in self.protocol["markets"].values():
            evidence = self.gates["markets"][market["family"]]
            self.assertEqual(market["oof_rows"], evidence["oof_rows"])
            self.assertEqual(market["pass_limits"], evidence["pass_limits"])
        for source in self.gates["sources"].values():
            self.assertLess(source["maximum_kickoff"], self.gates["holdout_start"])

    def test_evidence_hashes_are_current(self) -> None:
        for entry in self.protocol["evidence"].values():
            self.assertEqual(sha256(ROOT / entry["path"]), entry["sha256"])

    def test_preflight_aggregates_are_internally_consistent(self) -> None:
        completed_by_date = sum(item["completed"] for item in self.preflight["by_date_for_each_market"])
        eligible_by_date = sum(item["eligible"] for item in self.preflight["by_date_for_each_market"])
        completed_by_league = sum(item["completed"] for item in self.preflight["by_league_for_each_market"])
        eligible_by_league = sum(item["eligible"] for item in self.preflight["by_league_for_each_market"])
        self.assertEqual((completed_by_date, eligible_by_date), (381, 376))
        self.assertEqual((completed_by_league, eligible_by_league), (381, 376))
        for market in self.preflight["markets"].values():
            self.assertEqual(market["completed"], 381)
            self.assertEqual(market["eligible"], 376)
            self.assertEqual(market["missing_statistics"], 5)

    def test_final_fixture_set_is_frozen_and_blinded(self) -> None:
        fixture_ids = self.final_set["fixture_ids"]
        self.assertEqual(len(fixture_ids), 376)
        self.assertEqual(fixture_ids, sorted(set(fixture_ids)))
        canonical = json.dumps(fixture_ids, separators=(",", ":")).encode("utf-8")
        self.assertEqual(
            hashlib.sha256(canonical).hexdigest(),
            self.final_set["fixture_set_sha256"],
        )
        self.assertFalse(self.final_set["outcome_values_projected"])
        self.assertFalse(self.final_set["holdout_scored"])
        self.assertTrue(self.final_set["ready_for_scoring"])
        self.assertEqual(set(self.final_set["eligible_counts"].values()), {376})

    def test_final_exclusions_use_one_availability_rule(self) -> None:
        excluded = self.final_set["excluded"]
        self.assertEqual(len(excluded), 5)
        self.assertEqual(
            {item["fixture_id"] for item in excluded},
            {19621874, 19621877, 19716397, 19716409, 19720018},
        )
        self.assertTrue(
            all(
                item["reason_code"] == "NO_CERTIFIED_LIVE_STATISTICS_REVISION"
                and item["statistics_revision_any_count"] == 0
                and item["raw_match_statistics_present"] is False
                for item in excluded
            )
        )
        self.assertEqual(
            sum(item["eligible_count"] for item in self.final_set["by_league"]),
            376,
        )
        self.assertEqual(
            sum(item["eligible_count"] for item in self.final_set["by_date"]),
            376,
        )
        query = self.final_set["evidence"]["blinded_preflight_query"]
        self.assertEqual(sha256(ROOT / query["path"]), query["sha256"])

    def test_holdout_certification_is_exact_and_untuned(self) -> None:
        artifact = self.certification
        self.assertEqual(artifact["fixture_set_sha256"], self.final_set["fixture_set_sha256"])
        self.assertEqual(artifact["n"], 376)
        self.assertTrue(artifact["holdout_scored"])
        self.assertFalse(artifact["tuning_performed"])
        self.assertFalse(artifact["calibration_performed"])
        self.assertFalse(artifact["threshold_or_line_changes"])
        self.assertEqual(artifact["exclusions_after_freeze"], 0)
        self.assertEqual(
            sha256(ROOT / artifact["protocol"]["path"]),
            artifact["protocol"]["sha256"],
        )
        self.assertEqual(set(artifact["freeze_verification"].values()), {"PASS"})

    def test_holdout_gate_results_follow_only_frozen_limits(self) -> None:
        artifact = self.certification
        failed_markets = 0
        for market in artifact["markets"].values():
            metrics, limits = market["metrics"], market["limits"]
            expected_failed = []
            for metric in (
                "brier",
                "binary_log_loss",
                "absolute_calibration_gap",
                "ece_fixed_pre_holdout_deciles",
            ):
                if metrics[metric] > limits[f"{metric}_max"]:
                    expected_failed.append(f"{metric}_max")
            if metrics["dynamic_line_min"] < limits["dynamic_line_min"]:
                expected_failed.append("dynamic_line_min")
            if metrics["dynamic_line_max"] > limits["dynamic_line_max"]:
                expected_failed.append("dynamic_line_max")
            self.assertEqual(market["failed_gates"], expected_failed)
            self.assertEqual(market["result"], "PASS" if not expected_failed else "FAIL")
            failed_markets += bool(expected_failed)
        self.assertGreater(failed_markets, 0)
        self.assertEqual(artifact["result"], "FAIL")

    def test_post_holdout_split_is_frozen_from_exact_certification(self) -> None:
        split = self.post_holdout_split
        source = split["source_certification"]
        self.assertEqual(
            sha256(ROOT / source["path"]),
            source["sha256"],
        )
        self.assertEqual(source["result"], self.certification["result"])
        self.assertEqual(source["n"], self.certification["n"])
        self.assertEqual(
            split["fixture_set_sha256"],
            self.certification["fixture_set_sha256"],
        )
        self.assertTrue(split["holdout"]["observed"])
        self.assertFalse(split["holdout"]["reusable_for_confirmation"])
        self.assertTrue(
            split["holdout"][
                "new_untouched_future_holdout_required_for_any_modified_candidate"
            ]
        )

    def test_post_holdout_classifications_match_gate_patterns(self) -> None:
        expected = {
            "shots": "broad_predictive_failure",
            "shots_on_target": "broad_predictive_failure",
            "corners": "calibration_only",
            "saves": "calibration_only",
            "offsides": "calibration_only",
        }
        for market, classification in expected.items():
            frozen = self.post_holdout_split["failed_markets"][market]
            self.assertEqual(frozen["classification"], classification)
            self.assertEqual(
                frozen["failed_gates"],
                self.certification["markets"][market]["failed_gates"],
            )

    def test_fouls_is_independently_bounded_and_no_change_is_authorized(self) -> None:
        split = self.post_holdout_split
        fouls = split["fouls"]
        self.assertEqual(fouls["certification_result"], "PASS")
        self.assertTrue(fouls["productionization_eligible_independently"])
        self.assertEqual(fouls["selector_id"], "fouls")
        self.assertEqual(fouls["family"], "FOULS_FT")
        self.assertEqual(
            fouls["package_sha256"],
            self.protocol["markets"]["fouls"]["package_sha256"],
        )
        self.assertFalse(fouls["production_changed"])
        self.assertEqual(set(split["prohibited_in_this_freeze"].values()), {True})
        for evidence in split["independence_evidence"].values():
            self.assertEqual(sha256(ROOT / evidence["path"]), evidence["sha256"])


if __name__ == "__main__":
    unittest.main()
