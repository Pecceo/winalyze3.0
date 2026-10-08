"""Score the frozen Wave 2 holdout without fitting or changing any parameter."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[3]
CERTIFICATION = Path(__file__).resolve().parent
RUNTIME = ROOT / "runtime/compare-v2-shadow/research/compare_v2"
sys.path.insert(0, str(RUNTIME))

from offline_point_in_time_scorer import load_packages  # noqa: E402
from offline_scorer import dataset_hash, future  # noqa: E402
from run_phase_4_research import load as load_phase4  # noqa: E402
from run_phase_5_research import load as load_phase5  # noqa: E402
from run_statistics_research import (  # noqa: E402
    build_point_in_time_features,
    league_baseline,
    load_frames,
)
from unified_engine.engine import nb_pmf  # noqa: E402


MARKETS = {
    "shots": ("SHOTS_FT", "shots_home", "shots_away"),
    "shots_on_target": ("SOT_FT", "shots_on_target_home", "shots_on_target_away"),
    "corners": ("CORNERS_FT", "corners_home", "corners_away"),
    "fouls": ("FOULS_FT", "fouls_home", "fouls_away"),
    "saves": ("SAVES_FT", "saves_home", "saves_away"),
    "offsides": ("OFFSIDES_FT", "offsides_home", "offsides_away"),
}
EXPECTED_FIXTURE_SET_SHA256 = (
    "bfe8aa29e8c065a06e3d4abdae67f3bba10ddd5d9b2fc3c294c3508eca1f0fc0"
)


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def canonical_fixture_set_hash(fixture_ids: list[int]) -> str:
    value = json.dumps(fixture_ids, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(value).hexdigest()


def verify_freeze(container: str) -> tuple[
    dict[str, Any],
    dict[str, Any],
    dict[str, dict[str, Any]],
    dict[str, pd.DataFrame],
]:
    protocol_path = CERTIFICATION / "wave2_holdout_protocol_v1.json"
    fixture_set_path = CERTIFICATION / "wave2_holdout_final_eligible_fixture_set_v1.json"
    protocol = load_json(protocol_path)
    fixture_set = load_json(fixture_set_path)
    if protocol["gate_source"] != "PRE_HOLDOUT":
        raise RuntimeError("GATE_SOURCE_CHANGED")
    if protocol["frozen_line_contract"]["rule"] != "max(0.5, floor(expected_home + expected_away) + 0.5)":
        raise RuntimeError("LINE_RULE_CHANGED")
    for evidence in protocol["evidence"].values():
        if sha256_file(ROOT / evidence["path"]) != evidence["sha256"]:
            raise RuntimeError(f"FROZEN_EVIDENCE_HASH_CHANGED:{evidence['path']}")
    deployment_path = ROOT / protocol["deployment_manifest"]["path"]
    deployment = load_json(deployment_path)
    if sha256_file(deployment_path) != protocol["deployment_manifest"]["sha256"]:
        raise RuntimeError("DEPLOYMENT_MANIFEST_HASH_CHANGED")
    if deployment["manifest_hash"] != protocol["deployment_manifest"]["internal_hash"]:
        raise RuntimeError("DEPLOYMENT_MANIFEST_INTERNAL_HASH_CHANGED")

    fixture_ids = [int(value) for value in fixture_set["fixture_ids"]]
    if len(fixture_ids) != 376 or fixture_ids != sorted(set(fixture_ids)):
        raise RuntimeError("FIXTURE_SET_CARDINALITY_OR_ORDER_CHANGED")
    fixture_hash = canonical_fixture_set_hash(fixture_ids)
    if fixture_hash != EXPECTED_FIXTURE_SET_SHA256 or fixture_hash != fixture_set["fixture_set_sha256"]:
        raise RuntimeError("FIXTURE_SET_HASH_CHANGED")

    packages = load_packages()
    for market, definition in protocol["markets"].items():
        package = packages[definition["deployment_package_id"]]
        if package["package_hash"] != definition["package_sha256"]:
            raise RuntimeError(f"PACKAGE_HASH_CHANGED:{market}")

    phase3, _ = load_frames(container)
    phase4, _ = load_phase4(container)
    phase5, _ = load_phase5(container)
    source_frames = {
        "SHOTS_FT": phase3["SHOTS_FT"],
        "SOT_FT": phase3["SOT_FT"],
        "CORNERS_FT": phase3["CORNERS_FT"],
        "FOULS_FT": phase4["FOULS_FT"],
        "SAVES_FT": phase5["SAVES_FT"],
        "OFFSIDES_FT": phase5["OFFSIDES_FT"],
    }
    frozen_frames: dict[str, pd.DataFrame] = {}
    for market, (family, _home, _away) in MARKETS.items():
        package = packages[protocol["markets"][market]["deployment_package_id"]]
        rows = future(source_frames[family])
        if len(rows) != int(package["training_rows"]):
            raise RuntimeError(f"TRAINING_ROW_COUNT_CHANGED:{market}")
        if rows.kickoff.max().isoformat() != package["max_training_kickoff"]:
            raise RuntimeError(f"TRAINING_BOUNDARY_CHANGED:{market}")
        if dataset_hash(rows, ["fixture_id", "kickoff", "raw_statistic_hash"]) != package["dataset_hash"]:
            raise RuntimeError(f"TRAINING_DATASET_HASH_CHANGED:{market}")
        frozen_frames[market] = rows
    return protocol, fixture_set, packages, frozen_frames


def batch_model_mean(package: dict[str, Any], features: np.ndarray, side: str) -> np.ndarray:
    model = package[f"{side}_model"]
    normalized = (features - np.asarray(model["mean"], dtype=float)) / np.asarray(
        model["scale"], dtype=float
    )
    design = np.column_stack([np.ones(len(normalized)), normalized])
    return np.exp(
        np.clip(design @ np.asarray(model["coefficient"], dtype=float), -5.0, 5.0)
    )


def fixed_ece(probability: np.ndarray, actual: np.ndarray, edges: list[float]) -> float:
    bins = np.searchsorted(np.asarray(edges[1:-1], dtype=float), probability, side="right")
    value = 0.0
    for bucket in np.unique(bins):
        mask = bins == bucket
        value += float(mask.mean()) * abs(
            float(probability[mask].mean() - actual[mask].mean())
        )
    return value


def over_probability(
    expected_home: np.ndarray,
    expected_away: np.ndarray,
    alpha_home: float,
    alpha_away: float,
    lines: np.ndarray,
) -> np.ndarray:
    values = np.empty(len(lines), dtype=float)
    for index, line in enumerate(lines):
        cutoff = int(math.floor(float(line)))
        home = nb_pmf(float(expected_home[index]), float(alpha_home), 60)
        away = nb_pmf(float(expected_away[index]), float(alpha_away), 60)
        not_over = 0.0
        for home_count in range(cutoff + 1):
            not_over += float(home[home_count]) * float(away[: cutoff - home_count + 1].sum())
        values[index] = np.clip(1.0 - not_over, 1e-12, 1.0 - 1e-12)
    return values


def score_market(
    market: str,
    protocol: dict[str, Any],
    gates: dict[str, Any],
    packages: dict[str, dict[str, Any]],
    training: pd.DataFrame,
    holdout: pd.DataFrame,
) -> dict[str, Any]:
    family, home_key, away_key = MARKETS[market]
    package = packages[protocol["markets"][market]["deployment_package_id"]]
    holdout_rows = holdout[
        ["fixture_id", "kickoff", "league_id", "season_id", "home_team_id", "away_team_id"]
    ].copy()
    holdout_rows["target_home"] = pd.to_numeric(holdout[home_key], errors="raise")
    holdout_rows["target_away"] = pd.to_numeric(holdout[away_key], errors="raise")
    training_columns = [
        "fixture_id", "kickoff", "league_id", "season_id", "home_team_id",
        "away_team_id", "target_home", "target_away",
    ]
    combined = pd.concat(
        [training[training_columns], holdout_rows[training_columns]], ignore_index=True
    ).sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)
    features, names, diagnostics = build_point_in_time_features(combined)
    target_mask = combined.fixture_id.isin(set(holdout.fixture_id)).to_numpy()
    target_positions = np.flatnonzero(target_mask)
    if len(target_positions) != 376:
        raise RuntimeError(f"HOLDOUT_ROWS_NOT_EXACT:{market}:{len(target_positions)}")
    selected = np.asarray(package["feature_indices"], dtype=int)
    selected_names = [names[index] for index in selected]
    if selected_names != package["feature_schema"]["ordered_feature_names"]:
        raise RuntimeError(f"FEATURE_SCHEMA_CHANGED:{market}")

    baseline_home = np.empty(len(target_positions), dtype=float)
    baseline_away = np.empty(len(target_positions), dtype=float)
    target_frame = combined.iloc[target_positions]
    for kickoff, batch in target_frame.groupby("kickoff", sort=False):
        positions = batch.index.to_numpy(dtype=int)
        output_positions = np.searchsorted(target_positions, positions)
        prior = combined[combined.kickoff < kickoff]
        home, away = league_baseline(prior, combined.loc[positions])
        baseline_home[output_positions] = home
        baseline_away[output_positions] = away

    selected_features = features[target_positions][:, selected]
    raw_home = batch_model_mean(package, selected_features, "home")
    raw_away = batch_model_mean(package, selected_features, "away")
    evidence = diagnostics.iloc[target_positions][["home_history", "away_history"]].min(axis=1).to_numpy(float)
    strength = float(package["history_blend_strength"])
    weight = evidence / (evidence + strength) if strength > 0 else (evidence > 0).astype(float)
    expected_home = weight * raw_home + (1.0 - weight) * baseline_home
    expected_away = weight * raw_away + (1.0 - weight) * baseline_away
    lines = np.maximum(0.5, np.floor(expected_home + expected_away) + 0.5)
    probability = over_probability(
        expected_home,
        expected_away,
        float(package["alpha_home"]),
        float(package["alpha_away"]),
        lines,
    )
    actual = (
        target_frame.target_home.to_numpy(float)
        + target_frame.target_away.to_numpy(float)
        > lines
    ).astype(float)
    limits = protocol["markets"][market]["pass_limits"]
    metrics = {
        "brier": float(np.square(probability - actual).mean()),
        "binary_log_loss": float(
            -(actual * np.log(probability) + (1.0 - actual) * np.log1p(-probability)).mean()
        ),
        "absolute_calibration_gap": abs(float(probability.mean() - actual.mean())),
        "ece_fixed_pre_holdout_deciles": fixed_ece(
            probability, actual, gates["markets"][family]["probability_bin_edges"]
        ),
        "dynamic_line_min": float(lines.min()),
        "dynamic_line_max": float(lines.max()),
    }
    failed: list[str] = []
    for metric in (
        "brier", "binary_log_loss", "absolute_calibration_gap",
        "ece_fixed_pre_holdout_deciles",
    ):
        if metrics[metric] > limits[f"{metric}_max"]:
            failed.append(f"{metric}_max")
    if metrics["dynamic_line_min"] < limits["dynamic_line_min"]:
        failed.append("dynamic_line_min")
    if metrics["dynamic_line_max"] > limits["dynamic_line_max"]:
        failed.append("dynamic_line_max")
    return {
        "result": "PASS" if not failed else "FAIL",
        "n": 376,
        "metrics": metrics,
        "limits": limits,
        "failed_gates": failed,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--verify-only", action="store_true")
    parser.add_argument("--input", type=Path)
    parser.add_argument(
        "--output",
        type=Path,
        default=CERTIFICATION / "wave2_holdout_certification_v1.json",
    )
    args = parser.parse_args()
    protocol, fixture_set, packages, frozen_frames = verify_freeze(args.container)
    if args.verify_only:
        print(json.dumps({
            "result": "PASS",
            "fixture_set_sha256": fixture_set["fixture_set_sha256"],
            "n": len(fixture_set["fixture_ids"]),
            "packages": {
                market: protocol["markets"][market]["package_sha256"]
                for market in MARKETS
            },
            "holdout_scored": False,
        }, sort_keys=True))
        return

    scoring_input = load_json(args.input) if args.input else json.loads(sys.stdin.readline())
    if scoring_input["fixture_set_sha256"] != fixture_set["fixture_set_sha256"]:
        raise RuntimeError("SCORING_INPUT_FIXTURE_SET_HASH_CHANGED")
    holdout = pd.DataFrame(scoring_input["rows"])
    holdout["kickoff"] = pd.to_datetime(holdout.kickoff, utc=True)
    integer_columns = [
        "fixture_id", "league_id", "season_id", "home_team_id", "away_team_id",
        "shots_home", "shots_away", "shots_on_target_home", "shots_on_target_away",
        "corners_home", "corners_away", "fouls_home", "fouls_away",
        "saves_home", "saves_away", "offsides_home", "offsides_away",
    ]
    for column in integer_columns:
        holdout[column] = pd.to_numeric(holdout[column], errors="raise").astype(int)
    expected_ids = fixture_set["fixture_ids"]
    received_ids = sorted(int(value) for value in holdout.fixture_id)
    if received_ids != expected_ids or canonical_fixture_set_hash(received_ids) != EXPECTED_FIXTURE_SET_SHA256:
        raise RuntimeError("SCORING_INPUT_FIXTURES_NOT_EXACT")

    gates = load_json(CERTIFICATION / "wave2_holdout_gate_evidence_v1.json")
    market_results = {
        market: score_market(
            market, protocol, gates, packages, frozen_frames[market], holdout
        )
        for market in MARKETS
    }
    overall = "PASS" if all(item["result"] == "PASS" for item in market_results.values()) else "FAIL"
    artifact = {
        "artifact_type": "compare_v2_wave2_blind_holdout_certification",
        "artifact_version": "v1",
        "result": overall,
        "scored_at": datetime.now(timezone.utc).isoformat(),
        "fixture_set_sha256": fixture_set["fixture_set_sha256"],
        "n": 376,
        "protocol": {
            "path": "runtime/compare-v2-producer/certification/wave2_holdout_protocol_v1.json",
            "sha256": sha256_file(CERTIFICATION / "wave2_holdout_protocol_v1.json"),
            "gate_source": "PRE_HOLDOUT",
        },
        "freeze_verification": {
            "protocol": "PASS",
            "gates": "PASS",
            "package_hashes": "PASS",
            "fixture_set": "PASS",
            "training_dataset_hashes": "PASS",
        },
        "scoring_input_source_revision_set_sha256": scoring_input["source_revision_set_sha256"],
        "line_rule": protocol["frozen_line_contract"]["rule"],
        "markets": market_results,
        "holdout_scored": True,
        "tuning_performed": False,
        "calibration_performed": False,
        "threshold_or_line_changes": False,
        "exclusions_after_freeze": 0,
        "ready_to_productionize": False,
    }
    args.output.write_text(
        json.dumps(artifact, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(json.dumps({
        "result": overall,
        "fixture_set_sha256": fixture_set["fixture_set_sha256"],
        "n": 376,
        "markets": {
            market: {
                "result": value["result"],
                "failed_gates": value["failed_gates"],
            }
            for market, value in market_results.items()
        },
        "artifact": args.output.as_posix(),
        "holdout_scored": True,
        "tuning_performed": False,
        "ready_to_productionize": False,
        "error": None,
    }, sort_keys=True))


if __name__ == "__main__":
    main()
