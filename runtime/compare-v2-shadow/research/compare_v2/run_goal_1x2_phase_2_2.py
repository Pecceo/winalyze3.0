#!/usr/bin/env python3
"""Phase 2.2: development-only hardening for Compare V2 goal/1X2.

The previously inspected final segment is excluded in SQL before any feature,
fit, tuning, calibration, or threshold calculation occurs.  This module is
strictly local and research-only; it cannot connect to Supabase remote and it
does not write database state.
"""

from __future__ import annotations

import argparse
import json
import math
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

from run_goal_1x2_hardening import (
    DEVELOPMENT_FOLDS, FINAL_HOLDOUT_START, choose_poisson_alpha,
    choose_softmax_alpha, metric_row,
)
from run_goal_1x2_research import (
    CLASSES, CLASS_TO_INDEX, build_point_in_time_features, ece,
    fit_poisson_ridge, fit_softmax_ridge, load_rows, mean_baseline,
    multiclass_brier, multiclass_log_loss, one_x_two_from_poisson,
)


LOCKED_REEXAMINED_SEGMENT_START = FINAL_HOLDOUT_START
NEW_PRISTINE_HOLDOUT_START = pd.Timestamp("2026-09-08T00:00:00Z")
SIMPLIFIED_REMOVED_FEATURES = {
    "league_home_rate", "league_away_rate",  # league-level venue terms
    "attack_defence_home_interaction", "attack_defence_away_interaction",
}
BLEND_STRENGTHS = (0.25, 0.5, 1.0, 2.0, 3.0, 5.0, 8.0, 13.0, 21.0)
FALLBACK_THRESHOLDS = tuple(range(0, 11))
BOOTSTRAP_ITERATIONS = 2000


def simplified_feature_matrix(rows: pd.DataFrame) -> tuple[np.ndarray, list[str]]:
    values, names = build_point_in_time_features(rows)
    keep = [index for index, name in enumerate(names) if name not in SIMPLIFIED_REMOVED_FEATURES]
    kept_names = [names[index] for index in keep]
    if set(names) - set(kept_names) != SIMPLIFIED_REMOVED_FEATURES:
        raise RuntimeError("simplified feature contract does not remove exactly the approved terms")
    return values[:, keep], kept_names


def minimum_history(values: np.ndarray) -> np.ndarray:
    # The two first retained features preserve the original log1p sample counts.
    home = np.rint(np.expm1(values[:, 0])).astype(int)
    away = np.rint(np.expm1(values[:, 1])).astype(int)
    return np.minimum(home, away)


def blend_with_baseline(candidate: np.ndarray, baseline: np.ndarray, history: np.ndarray, strength: float) -> np.ndarray:
    weight = history.astype(float) / (history.astype(float) + strength)
    return weight[:, None] * candidate + (1.0 - weight[:, None]) * baseline


def fallback_to_baseline(candidate: np.ndarray, baseline: np.ndarray, history: np.ndarray, threshold: int) -> np.ndarray:
    return np.where((history <= threshold)[:, None], baseline, candidate)


def select_low_history_parameters(candidate: np.ndarray, baseline: np.ndarray, labels: np.ndarray, history: np.ndarray) -> dict[str, float | int]:
    blend_strength = min(
        BLEND_STRENGTHS,
        key=lambda value: multiclass_log_loss(blend_with_baseline(candidate, baseline, history, value), labels),
    )
    fallback_threshold = min(
        FALLBACK_THRESHOLDS,
        key=lambda value: multiclass_log_loss(fallback_to_baseline(candidate, baseline, history, value), labels),
    )
    return {"blend_strength": blend_strength, "fallback_threshold": fallback_threshold}


def fit_candidate(model: str, train: pd.DataFrame, x_train: np.ndarray, x_test: np.ndarray, labels_train: np.ndarray, alpha: float) -> np.ndarray:
    if model == "generative":
        home = fit_poisson_ridge(x_train, train.goal_ft_90_home.to_numpy(float), alpha).predict_mean(x_test)
        away = fit_poisson_ridge(x_train, train.goal_ft_90_away.to_numpy(float), alpha).predict_mean(x_test)
        return one_x_two_from_poisson(home, away)
    if model == "direct":
        return fit_softmax_ridge(x_train, labels_train, alpha).predict_proba(x_test)
    raise ValueError(f"unknown candidate model: {model}")


def temperature_scale(probabilities: np.ndarray, temperature: float) -> np.ndarray:
    logits = np.log(np.clip(probabilities, 1e-12, 1.0)) / temperature
    logits -= logits.max(axis=1, keepdims=True)
    exponentiated = np.exp(logits)
    return exponentiated / exponentiated.sum(axis=1, keepdims=True)


def fit_oof_temperature(previous_oof: pd.DataFrame) -> tuple[float, str]:
    if previous_oof.empty:
        return 1.0, "identity_no_prior_oof"
    probabilities = previous_oof[["prob_home", "prob_draw", "prob_away"]].to_numpy()
    labels = previous_oof.actual.map(CLASS_TO_INDEX).to_numpy()
    temperatures = np.geomspace(0.35, 3.0, 81)
    value = min(temperatures, key=lambda item: multiclass_log_loss(temperature_scale(probabilities, float(item)), labels))
    return float(value), "prequential_prior_oof"


def make_records(test: pd.DataFrame, probabilities: np.ndarray, fold: int, model: str, policy: str, calibrated: bool, history: np.ndarray) -> list[dict]:
    records = []
    for index, row in enumerate(test.itertuples(index=False)):
        records.append({
            "fold": fold, "fixture_id": int(row.fixture_id), "kickoff": row.kickoff,
            "league_id": int(row.league_id), "season_id": int(row.season_id),
            "actual": row.one_x_two_ft_90, "method": "baseline" if model == "baseline" else method_name(model, policy, calibrated),
            "model": model, "policy": policy,
            "calibrated": calibrated, "minimum_historical_matches": int(history[index]),
            "prob_home": probabilities[index, 0], "prob_draw": probabilities[index, 1], "prob_away": probabilities[index, 2],
        })
    return records


def method_name(model: str, policy: str, calibrated: bool) -> str:
    return f"{model}_{policy}_{'oof_temperature' if calibrated else 'uncalibrated'}"


def paired_cluster_bootstrap(predictions: pd.DataFrame, left: str, right: str, iterations: int = BOOTSTRAP_ITERATIONS, seed: int = 20260908) -> list[dict]:
    left_frame = predictions[predictions["method"] == left].set_index("fixture_id").sort_index()
    right_frame = predictions[predictions["method"] == right].set_index("fixture_id").sort_index().loc[left_frame.index]
    if len(left_frame) != len(right_frame) or not (left_frame.actual == right_frame.actual).all():
        raise RuntimeError(f"paired comparison is not fixture-aligned: {left} / {right}")
    labels = left_frame.actual.map(CLASS_TO_INDEX).to_numpy()
    left_prob = left_frame[["prob_home", "prob_draw", "prob_away"]].to_numpy()
    right_prob = right_frame[["prob_home", "prob_draw", "prob_away"]].to_numpy()
    difference = pd.DataFrame({
        "league_id": left_frame.league_id.to_numpy(), "season_id": left_frame.season_id.to_numpy(),
        "log_loss_delta_left_minus_right": -np.log(np.clip(left_prob[np.arange(len(labels)), labels], 1e-12, 1.0)) + np.log(np.clip(right_prob[np.arange(len(labels)), labels], 1e-12, 1.0)),
        "brier_delta_left_minus_right": np.square(left_prob - np.eye(3)[labels]).sum(axis=1) - np.square(right_prob - np.eye(3)[labels]).sum(axis=1),
    })
    clusters = [group for _, group in difference.groupby(["league_id", "season_id"])]
    rng = np.random.default_rng(seed)
    result = []
    for metric in ("log_loss_delta_left_minus_right", "brier_delta_left_minus_right"):
        cluster_sums = np.asarray([group[metric].sum() for group in clusters], dtype=float)
        cluster_counts = np.asarray([len(group) for group in clusters], dtype=float)
        bootstrap = np.empty(iterations)
        for iteration in range(iterations):
            selected = rng.integers(0, len(clusters), size=len(clusters))
            bootstrap[iteration] = cluster_sums[selected].sum() / cluster_counts[selected].sum()
        result.append({
            "left_method": left, "right_method": right, "metric": metric,
            "paired_delta_left_minus_right": float(difference[metric].mean()),
            "ci_2_5": float(np.quantile(bootstrap, 0.025)), "ci_97_5": float(np.quantile(bootstrap, 0.975)),
            "clusters": len(clusters), "iterations": iterations,
        })
    return result


def reliability_by_method(predictions: pd.DataFrame) -> pd.DataFrame:
    """Reliability buckets must never pool distinct prediction policies."""
    records = []
    for method, group in predictions.groupby("method"):
        labels = group.actual.map(CLASS_TO_INDEX).to_numpy()
        probabilities = group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        for class_index, label in enumerate(CLASSES):
            values, outcomes = probabilities[:, class_index], (labels == class_index).astype(float)
            for bucket in range(10):
                low, high = bucket / 10, (bucket + 1) / 10
                mask = (values >= low) & ((values < high) if bucket < 9 else (values <= high))
                if mask.any():
                    records.append({
                        "method": method, "class": label, "bucket": f"{low:.1f}-{high:.1f}",
                        "rows": int(mask.sum()), "mean_prediction": float(values[mask].mean()),
                        "observed_rate": float(outcomes[mask].mean()),
                        "absolute_gap": float(abs(values[mask].mean() - outcomes[mask].mean())),
                    })
    return pd.DataFrame(records)


def wilson_interval(successes: int, total: int, z: float = 1.96) -> tuple[float, float]:
    if total == 0:
        return math.nan, math.nan
    proportion = successes / total
    denominator = 1.0 + z * z / total
    centre = (proportion + z * z / (2.0 * total)) / denominator
    radius = z * math.sqrt((proportion * (1.0 - proportion) + z * z / (4.0 * total)) / total) / denominator
    return centre - radius, centre + radius


def regression_distribution(predictions: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    baseline = predictions[predictions["method"] == "baseline"].set_index("fixture_id")
    detailed, summary = [], []
    for method in sorted(set(predictions["method"]) - {"baseline"}):
        challenger = predictions[predictions["method"] == method].set_index("fixture_id").loc[baseline.index]
        for (league, season), base_group in baseline.groupby(["league_id", "season_id"]):
            fixture_ids = base_group.index
            challenge_group = challenger.loc[fixture_ids]
            labels = base_group.actual.map(CLASS_TO_INDEX).to_numpy()
            base_prob = base_group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
            challenge_prob = challenge_group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
            detailed.append({
                "method": method, "league_id": league, "season_id": season, "fixtures": len(base_group),
                "baseline_log_loss": multiclass_log_loss(base_prob, labels),
                "challenger_log_loss": multiclass_log_loss(challenge_prob, labels),
                "delta_log_loss": multiclass_log_loss(challenge_prob, labels) - multiclass_log_loss(base_prob, labels),
                "baseline_brier": multiclass_brier(base_prob, labels),
                "challenger_brier": multiclass_brier(challenge_prob, labels),
                "delta_brier": multiclass_brier(challenge_prob, labels) - multiclass_brier(base_prob, labels),
            })
    detailed_frame = pd.DataFrame(detailed)
    for method, group in detailed_frame.groupby("method"):
        regressions = int((group.delta_log_loss > 0).sum())
        low, high = wilson_interval(regressions, len(group))
        summary.append({
            "method": method, "league_season_clusters": len(group), "regression_clusters": regressions,
            "regression_rate": regressions / len(group), "regression_rate_ci_95_low": low,
            "regression_rate_ci_95_high": high, "mean_delta_log_loss": group.delta_log_loss.mean(),
            "p90_delta_log_loss": group.delta_log_loss.quantile(0.9), "worst_delta_log_loss": group.delta_log_loss.max(),
            "mean_delta_brier": group.delta_brier.mean(),
        })
    return detailed_frame, pd.DataFrame(summary)


def history_frontier(predictions: pd.DataFrame) -> pd.DataFrame:
    baseline = predictions[predictions["method"] == "baseline"].set_index("fixture_id")
    rows = []
    # These are the only candidate policy boundaries.  Reporting the retained
    # and withheld cohorts with the same cluster bootstrap makes an abstention
    # decision evidence-led rather than a fixed minimum-match convention.
    methods = [
        method for method in sorted(set(predictions["method"]) - {"baseline"})
        if method.endswith("_uncalibrated")
    ]
    for method in methods:
        candidate = predictions[predictions["method"] == method].set_index("fixture_id").loc[baseline.index]
        for threshold in FALLBACK_THRESHOLDS:
            for cohort, mask in (("emitted", candidate.minimum_historical_matches > threshold), ("withheld", candidate.minimum_historical_matches <= threshold)):
                if not mask.any():
                    continue
                fixture_ids = candidate.index[mask]
                pair = predictions[(predictions.fixture_id.isin(fixture_ids)) & (predictions["method"].isin([method, "baseline"]))]
                paired = paired_cluster_bootstrap(pair, method, "baseline")
                item = {
                    "method": method, "insufficient_if_minimum_history_at_or_below": int(threshold),
                    "cohort": cohort, "fixture_count": int(mask.sum()), "coverage": float(mask.mean()),
                }
                for result in paired:
                    metric = result["metric"].replace("_delta_left_minus_right", "")
                    item[f"{metric}_delta_vs_baseline"] = result["paired_delta_left_minus_right"]
                    item[f"{metric}_ci_2_5"] = result["ci_2_5"]
                    item[f"{metric}_ci_97_5"] = result["ci_97_5"]
                    item["clusters"] = result["clusters"]
                    item["iterations"] = result["iterations"]
                rows.append(item)
    return pd.DataFrame(rows)


def holdout_manifest(rows: pd.DataFrame) -> dict:
    if not (rows.kickoff < LOCKED_REEXAMINED_SEGMENT_START).all():
        raise RuntimeError("locked reexamined holdout reached the Phase 2.2 development query")
    return {
        "protocol_version": "compare_v2_phase_2_2_future_holdout_v1",
        "research_only": True,
        "locked_reexamined_segment_start": LOCKED_REEXAMINED_SEGMENT_START.isoformat(),
        "new_pristine_holdout_start": NEW_PRISTINE_HOLDOUT_START.isoformat(),
        "current_development_dataset_run_id": str(rows.run_id.iloc[0]),
        "current_development_dataset_hash": str(rows.dataset_hash.iloc[0]),
        "admission_rule": "only later immutable sports-time runs, GOAL_FT_90 / 1X2_FT_90 rows with the same FT-90 policy, kickoff >= new_pristine_holdout_start, and raw_fixture_hash absent from development",
        "prohibition": "no fit, feature decision, hyperparameter choice, model choice, calibration fit, threshold selection, or gate selection may read this segment before one final evaluation",
        "calibration_protocol": "fit temperature only on chronological development OOF predictions generated before the holdout; freeze it with the selected development-only policy",
        "current_status": "NO_ELIGIBLE_FIXTURES_IN_CURRENT_SNAPSHOT",
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/phase_2_2_artifacts")
    args = parser.parse_args()
    # The query itself excludes the already inspected segment.
    rows = load_rows(args.container, before=LOCKED_REEXAMINED_SEGMENT_START)
    values, feature_names = simplified_feature_matrix(rows)
    labels = rows.one_x_two_ft_90.map(CLASS_TO_INDEX).to_numpy()
    history = minimum_history(values)
    records, metrics, tuning = [], [], []
    calibration_history: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for fold, (train_end, test_end) in enumerate(DEVELOPMENT_FOLDS, start=1):
        train_mask = (rows.kickoff < train_end).to_numpy()
        test_mask = ((rows.kickoff >= train_end) & (rows.kickoff < test_end)).to_numpy()
        if not test_mask.any():
            continue
        train, test = rows.loc[train_mask], rows.loc[test_mask]
        inner_dates = rows.loc[train_mask, "kickoff"].sort_values().unique()
        boundary = inner_dates[max(1, int(len(inner_dates) * 0.75) - 1)]
        inner_train = train_mask & (rows.kickoff.to_numpy() < boundary)
        inner_validation = train_mask & (rows.kickoff.to_numpy() >= boundary)
        poisson_alpha = choose_poisson_alpha(values, rows.goal_ft_90_home.to_numpy(float), rows.goal_ft_90_away.to_numpy(float), labels, inner_train, inner_validation)
        softmax_alpha = choose_softmax_alpha(values, labels, inner_train, inner_validation)
        baseline_inner_home, baseline_inner_away = mean_baseline(rows.loc[inner_train], rows.loc[inner_validation])
        baseline_inner = one_x_two_from_poisson(baseline_inner_home, baseline_inner_away)
        baseline_test_home, baseline_test_away = mean_baseline(train, test)
        baseline_test = one_x_two_from_poisson(baseline_test_home, baseline_test_away)
        fold_history_inner, fold_history_test = history[inner_validation], history[test_mask]
        tuning.append({"fold": fold, "outer_train_end": train_end, "inner_validation_start": rows.loc[inner_validation, "kickoff"].min(), "poisson_alpha": poisson_alpha, "softmax_alpha": softmax_alpha})
        records.extend(make_records(test, baseline_test, fold, "baseline", "baseline", False, fold_history_test))
        for model, alpha in (("generative", poisson_alpha), ("direct", softmax_alpha)):
            inner_candidate = fit_candidate(model, rows.loc[inner_train], values[inner_train], values[inner_validation], labels[inner_train], alpha)
            selected = select_low_history_parameters(inner_candidate, baseline_inner, labels[inner_validation], fold_history_inner)
            test_candidate = fit_candidate(model, train, values[train_mask], values[test_mask], labels[train_mask], alpha)
            policy_probabilities = {
                "raw": test_candidate,
                "shrinkage": blend_with_baseline(test_candidate, baseline_test, fold_history_test, float(selected["blend_strength"])),
                "fallback": fallback_to_baseline(test_candidate, baseline_test, fold_history_test, int(selected["fallback_threshold"])),
            }
            for policy, probability in policy_probabilities.items():
                previous = pd.DataFrame(calibration_history[(model, policy)])
                temperature, calibration_source = fit_oof_temperature(previous)
                calibrated = temperature_scale(probability, temperature)
                for calibrated_flag, item in ((False, probability), (True, calibrated)):
                    name = method_name(model, policy, calibrated_flag)
                    metrics.append({
                        "fold": fold, "method": name, "model": model, "policy": policy,
                        "calibrated": calibrated_flag, "calibration_temperature": temperature,
                        "calibration_source": calibration_source, "test_rows": int(test_mask.sum()),
                        **metric_row(item, labels[test_mask]),
                    })
                    records.extend(make_records(test, item, fold, model, policy, calibrated_flag, fold_history_test))
                calibration_history[(model, policy)].extend(make_records(test, probability, fold, model, policy, False, fold_history_test))
            tuning[-1].update({f"{model}_blend_strength": selected["blend_strength"], f"{model}_fallback_threshold": selected["fallback_threshold"]})
        metrics.append({"fold": fold, "method": "baseline", "model": "baseline", "policy": "baseline", "calibrated": False, "calibration_temperature": 1.0, "calibration_source": "not_applicable", "test_rows": int(test_mask.sum()), **metric_row(baseline_test, labels[test_mask])})
    prediction_frame = pd.DataFrame(records)
    metric_frame = pd.DataFrame(metrics)
    # Baseline was recorded once per fold; candidate records are unique by method and fixture.
    if prediction_frame[prediction_frame["method"] == "baseline"].fixture_id.duplicated().any():
        raise RuntimeError("baseline OOF records are duplicated")
    comparison_rows = []
    for policy in ("raw", "shrinkage", "fallback"):
        for calibrated in (False, True):
            generative = method_name("generative", policy, calibrated)
            direct = method_name("direct", policy, calibrated)
            comparison_rows.extend(paired_cluster_bootstrap(prediction_frame, generative, direct))
            comparison_rows.extend(paired_cluster_bootstrap(prediction_frame, generative, "baseline"))
            comparison_rows.extend(paired_cluster_bootstrap(prediction_frame, direct, "baseline"))
        for model in ("generative", "direct"):
            comparison_rows.extend(paired_cluster_bootstrap(
                prediction_frame,
                method_name(model, policy, True),
                method_name(model, policy, False),
            ))
    regression_detail, regression_summary = regression_distribution(prediction_frame)
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    metric_frame.to_csv(output / "development_oof_metrics.csv", index=False)
    prediction_frame.to_csv(output / "development_oof_predictions.csv", index=False)
    pd.DataFrame(tuning).to_csv(output / "nested_tuning_and_history_policy.csv", index=False)
    pd.DataFrame(comparison_rows).to_csv(output / "paired_same_fold_comparisons.csv", index=False)
    reliability_by_method(prediction_frame).to_csv(output / "development_oof_reliability.csv", index=False)
    regression_detail.to_csv(output / "league_season_regression_detail.csv", index=False)
    regression_summary.to_csv(output / "league_season_regression_distribution.csv", index=False)
    history_frontier(prediction_frame).to_csv(output / "insufficient_data_frontier.csv", index=False)
    future_calibrators = []
    for (model, policy), history_records in calibration_history.items():
        temperature, source = fit_oof_temperature(pd.DataFrame(history_records))
        future_calibrators.append({"model": model, "policy": policy, "temperature": temperature, "fit_source": source, "oof_rows": len(history_records)})
    pd.DataFrame(future_calibrators).to_csv(output / "future_holdout_oof_calibrators.csv", index=False)
    manifest = holdout_manifest(rows)
    manifest_path = output / "future_pristine_holdout_manifest.json"
    if manifest_path.exists():
        prior = json.loads(manifest_path.read_text(encoding="utf-8"))
        immutable_keys = ("new_pristine_holdout_start", "current_development_dataset_hash", "locked_reexamined_segment_start")
        if any(prior.get(key) != manifest[key] for key in immutable_keys):
            raise RuntimeError("refusing to overwrite a future-holdout manifest with different boundaries or provenance")
    else:
        manifest["defined_at"] = datetime.now(timezone.utc).isoformat()
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    metadata = {
        "research_only": True,
        "dataset_run_id": str(rows.run_id.iloc[0]),
        "dataset_hash": str(rows.dataset_hash.iloc[0]),
        "query_cutoff_exclusive": LOCKED_REEXAMINED_SEGMENT_START.isoformat(),
        "rows": int(len(rows)), "feature_names": feature_names,
        "removed_features": sorted(SIMPLIFIED_REMOVED_FEATURES),
        "score_semantics_policy": sorted(rows.score_semantics_assumption.unique().tolist()),
        "new_pristine_holdout_manifest": manifest_path.name,
    }
    (output / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    summary = metric_frame.groupby("method", as_index=False).agg(
        folds=("fold", "nunique"), rows=("test_rows", "sum"), log_loss_1x2=("log_loss_1x2", "mean"),
        brier_1x2=("brier_1x2", "mean"), ece_global=("ece_global", "mean"),
    )
    summary.to_csv(output / "development_oof_summary.csv", index=False)
    print(summary.to_string(index=False, float_format=lambda value: f"{value:.6f}"))
    print(f"artifacts={output.resolve()}")


if __name__ == "__main__":
    main()
