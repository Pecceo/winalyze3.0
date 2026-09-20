#!/usr/bin/env python3
"""Phase 2.1 local research hardening for the Compare V2 goal/1X2 slice."""

from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import pandas as pd

from run_goal_1x2_research import (
    CLASSES, CLASS_TO_INDEX, build_point_in_time_features, ece, fit_poisson_ridge,
    fit_softmax_ridge, joint_goal_log_loss, load_rows, mean_baseline,
    multiclass_brier, multiclass_log_loss, one_x_two_from_poisson,
)


FINAL_HOLDOUT_START = pd.Timestamp("2026-04-01", tz="UTC")
# Phase 2 evaluated this same calendar range before this hardening run existed.
# The code now keeps it isolated, but this is a re-sequestered evaluation rather
# than a pristine never-inspected holdout.  Its status is intentionally emitted
# in metadata so it cannot be used as a model-promotion claim.
HOLDOUT_INDEPENDENCE_STATUS = "RESEQUESTERED_AFTER_PRIOR_PHASE_2_EVALUATION_NOT_PRISTINE"
DEVELOPMENT_FOLDS = [
    (pd.Timestamp("2024-04-01", tz="UTC"), pd.Timestamp("2024-10-01", tz="UTC")),
    (pd.Timestamp("2024-10-01", tz="UTC"), pd.Timestamp("2025-04-01", tz="UTC")),
    (pd.Timestamp("2025-04-01", tz="UTC"), pd.Timestamp("2025-10-01", tz="UTC")),
    (pd.Timestamp("2025-10-01", tz="UTC"), FINAL_HOLDOUT_START),
]
POISSON_ALPHAS = (0.1, 1.0, 5.0, 20.0)
SOFTMAX_ALPHAS = (0.03, 0.1, 0.3, 1.0)
FEATURE_GROUPS = {
    "league_prior": (2,),
    "team_attack_defence": (0, 1, 5, 6, 7, 8, 9, 10),
    "venue": (3, 4),
    "recent_form": (11, 12),
    "interactions": (13, 14),
}


def metric_row(probabilities: np.ndarray, labels: np.ndarray, prefix: str = "") -> dict[str, float]:
    global_ece, per_class = ece(probabilities, labels)
    return {
        f"{prefix}log_loss_1x2": multiclass_log_loss(probabilities, labels),
        f"{prefix}brier_1x2": multiclass_brier(probabilities, labels),
        f"{prefix}ece_global": global_ece,
        f"{prefix}ece_home": per_class["H"], f"{prefix}ece_draw": per_class["D"], f"{prefix}ece_away": per_class["A"],
    }


def chronological_inner_split(rows: pd.DataFrame, train_mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    dates = rows.loc[train_mask, "kickoff"].sort_values().unique()
    boundary = dates[max(1, int(len(dates) * 0.75) - 1)]
    inner_train = train_mask & (rows["kickoff"].to_numpy() < boundary)
    inner_validation = train_mask & (rows["kickoff"].to_numpy() >= boundary)
    if not inner_train.any() or not inner_validation.any():
        raise RuntimeError("inner temporal split is empty")
    return inner_train, inner_validation


def choose_poisson_alpha(features: np.ndarray, home: np.ndarray, away: np.ndarray, labels: np.ndarray, inner_train: np.ndarray, inner_validation: np.ndarray) -> float:
    scores: dict[float, float] = {}
    for alpha in POISSON_ALPHAS:
        home_model = fit_poisson_ridge(features[inner_train], home[inner_train], alpha)
        away_model = fit_poisson_ridge(features[inner_train], away[inner_train], alpha)
        probabilities = one_x_two_from_poisson(home_model.predict_mean(features[inner_validation]), away_model.predict_mean(features[inner_validation]))
        scores[alpha] = multiclass_log_loss(probabilities, labels[inner_validation])
    return min(scores, key=scores.get)


def choose_softmax_alpha(features: np.ndarray, labels: np.ndarray, inner_train: np.ndarray, inner_validation: np.ndarray) -> float:
    scores = {}
    for alpha in SOFTMAX_ALPHAS:
        model = fit_softmax_ridge(features[inner_train], labels[inner_train], alpha)
        scores[alpha] = multiclass_log_loss(model.predict_proba(features[inner_validation]), labels[inner_validation])
    return min(scores, key=scores.get)


def candidate_predictions(train: pd.DataFrame, test: pd.DataFrame, x_train: np.ndarray, x_test: np.ndarray, labels_train: np.ndarray, alpha_poisson: float, alpha_softmax: float) -> dict[str, tuple[np.ndarray, np.ndarray | None, np.ndarray | None]]:
    baseline_home, baseline_away = mean_baseline(train, test)
    home_model = fit_poisson_ridge(x_train, train.goal_ft_90_home.to_numpy(float), alpha_poisson)
    away_model = fit_poisson_ridge(x_train, train.goal_ft_90_away.to_numpy(float), alpha_poisson)
    generated_home, generated_away = home_model.predict_mean(x_test), away_model.predict_mean(x_test)
    direct = fit_softmax_ridge(x_train, labels_train, alpha_softmax).predict_proba(x_test)
    return {
        "league_shrunk_poisson_baseline": (one_x_two_from_poisson(baseline_home, baseline_away), baseline_home, baseline_away),
        "point_in_time_poisson_generative": (one_x_two_from_poisson(generated_home, generated_away), generated_home, generated_away),
        "point_in_time_direct_1x2_softmax": (direct, None, None),
    }


def decorate_slices(rows: pd.DataFrame, features: np.ndarray) -> pd.DataFrame:
    output = rows[["fixture_id", "kickoff", "league_id", "season_id"]].copy()
    # Analysis-only proxy: official promotion is unavailable in admitted raw facts.
    changes, seen = [], {}
    # Work from the source rows directly.  State is updated only once all
    # fixtures with a kickoff have been classified, matching the feature
    # builder's same-kickoff anti-leakage contract.
    for _, batch in rows.groupby("kickoff", sort=False):
        batch_changes = []
        for row in batch.itertuples(index=False):
            previous_home = seen.get(int(row.home_team_id))
            previous_away = seen.get(int(row.away_team_id))
            changed = (previous_home is not None and previous_home[0] != row.league_id) or (previous_away is not None and previous_away[0] != row.league_id)
            batch_changes.append(changed)
        changes.extend(batch_changes)
        for row in batch.itertuples(index=False):
            seen[int(row.home_team_id)] = (int(row.league_id), int(row.season_id))
            seen[int(row.away_team_id)] = (int(row.league_id), int(row.season_id))
    output["league_change_proxy"] = changes
    output["league_season_match_number"] = output.groupby(["league_id", "season_id"]).cumcount() + 1
    output["early_season"] = output["league_season_match_number"] <= 10
    output["small_historical_sample"] = (np.expm1(features[:, 0]) <= 3) | (np.expm1(features[:, 1]) <= 3)
    return output


def prediction_records(test: pd.DataFrame, probabilities: np.ndarray, model: str, fold: int | str, split: str, slices: pd.DataFrame) -> list[dict]:
    records = []
    slice_rows = slices.set_index("fixture_id")
    for position, row in enumerate(test.itertuples(index=False)):
        extra = slice_rows.loc[int(row.fixture_id)]
        records.append({
            "fold": fold, "split": split, "model": model, "fixture_id": int(row.fixture_id), "kickoff": row.kickoff,
            "league_id": int(row.league_id), "season_id": int(row.season_id), "actual": row.one_x_two_ft_90,
            "prob_home": probabilities[position, 0], "prob_draw": probabilities[position, 1], "prob_away": probabilities[position, 2],
            "early_season": bool(extra.early_season), "league_change_proxy": bool(extra.league_change_proxy),
            "small_historical_sample": bool(extra.small_historical_sample),
        })
    return records


def reliability(predictions: pd.DataFrame) -> pd.DataFrame:
    records = []
    for model, group in predictions.groupby("model"):
        actual = group.actual.map(CLASS_TO_INDEX).to_numpy()
        probabilities = group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        for class_index, label in enumerate(CLASSES):
            values, outcomes = probabilities[:, class_index], (actual == class_index).astype(float)
            for bucket in range(10):
                low, high = bucket / 10, (bucket + 1) / 10
                mask = (values >= low) & ((values < high) if bucket < 9 else (values <= high))
                if mask.any():
                    records.append({"model": model, "class": label, "bucket": f"{low:.1f}-{high:.1f}", "rows": int(mask.sum()), "mean_prediction": float(values[mask].mean()), "observed_rate": float(outcomes[mask].mean()), "absolute_gap": float(abs(values[mask].mean() - outcomes[mask].mean()))})
    return pd.DataFrame(records)


def bootstrap_clustered(predictions: pd.DataFrame, iterations: int = 2000, seed: int = 20260907) -> pd.DataFrame:
    baseline = predictions[predictions.model == "league_shrunk_poisson_baseline"].set_index("fixture_id")
    results = []
    rng = np.random.default_rng(seed)
    for model in ("point_in_time_poisson_generative", "point_in_time_direct_1x2_softmax"):
        challenger = predictions[predictions.model == model].set_index("fixture_id").loc[baseline.index]
        actual = baseline.actual.map(CLASS_TO_INDEX).to_numpy()
        p_base = baseline[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        p_challenge = challenger[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        difference = pd.DataFrame({
            "league_id": baseline.league_id.to_numpy(), "season_id": baseline.season_id.to_numpy(),
            "log_loss_delta": -np.log(np.clip(p_challenge[np.arange(len(actual)), actual], 1e-12, 1)).astype(float) + np.log(np.clip(p_base[np.arange(len(actual)), actual], 1e-12, 1)).astype(float),
            "brier_delta": np.square(p_challenge - np.eye(3)[actual]).sum(axis=1) - np.square(p_base - np.eye(3)[actual]).sum(axis=1),
        })
        clusters = [group for _, group in difference.groupby(["league_id", "season_id"])]
        for metric in ("log_loss_delta", "brier_delta"):
            samples = np.empty(iterations)
            for index in range(iterations):
                selected = rng.integers(0, len(clusters), size=len(clusters))
                samples[index] = pd.concat([clusters[item] for item in selected])[metric].mean()
            results.append({"model": model, "metric": metric, "paired_delta_vs_baseline": float(difference[metric].mean()), "ci_2_5": float(np.quantile(samples, 0.025)), "ci_97_5": float(np.quantile(samples, 0.975)), "clusters": len(clusters), "iterations": iterations})
    return pd.DataFrame(results)


def slice_metrics(predictions: pd.DataFrame) -> pd.DataFrame:
    records = []
    for slice_name in ("early_season", "league_change_proxy", "small_historical_sample"):
        for model, group in predictions[predictions[slice_name]].groupby("model"):
            if len(group) < 20:
                continue
            probabilities = group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
            labels = group.actual.map(CLASS_TO_INDEX).to_numpy()
            records.append({"slice": slice_name, "model": model, "rows": len(group), **metric_row(probabilities, labels)})
    for (model, league, season), group in predictions.groupby(["model", "league_id", "season_id"]):
        if len(group) >= 50:
            continue
        if len(group) < 20:
            continue
        probabilities = group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        labels = group.actual.map(CLASS_TO_INDEX).to_numpy()
        records.append({"slice": "low_coverage_league_season", "model": model, "rows": len(group), "league_id": league, "season_id": season, **metric_row(probabilities, labels)})
    return pd.DataFrame(records)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/hardening_artifacts")
    args = parser.parse_args()
    rows = load_rows(args.container)
    features, feature_names = build_point_in_time_features(rows)
    labels = rows.one_x_two_ft_90.map(CLASS_TO_INDEX).to_numpy()
    slices = decorate_slices(rows, features)
    metrics, records, tuning, ablations = [], [], [], []
    poisson_choices, softmax_choices = [], []
    for fold, (train_end, test_end) in enumerate(DEVELOPMENT_FOLDS, start=1):
        train_mask = (rows.kickoff < train_end).to_numpy()
        test_mask = ((rows.kickoff >= train_end) & (rows.kickoff < test_end)).to_numpy()
        inner_train, inner_validation = chronological_inner_split(rows, train_mask)
        poisson_alpha = choose_poisson_alpha(features, rows.goal_ft_90_home.to_numpy(float), rows.goal_ft_90_away.to_numpy(float), labels, inner_train, inner_validation)
        softmax_alpha = choose_softmax_alpha(features, labels, inner_train, inner_validation)
        poisson_choices.append(poisson_alpha)
        softmax_choices.append(softmax_alpha)
        tuning.append({"fold": fold, "outer_train_end": train_end, "inner_validation_start": rows.loc[inner_validation, "kickoff"].min(), "poisson_alpha": poisson_alpha, "softmax_alpha": softmax_alpha})
        train, test = rows.loc[train_mask], rows.loc[test_mask]
        candidates = candidate_predictions(train, test, features[train_mask], features[test_mask], labels[train_mask], poisson_alpha, softmax_alpha)
        for model, (probabilities, home_mean, away_mean) in candidates.items():
            item = {"fold": fold, "split": "development", "model": model, "train_rows": int(train_mask.sum()), "test_rows": int(test_mask.sum()), **metric_row(probabilities, labels[test_mask])}
            item["goal_joint_log_loss"] = None if home_mean is None else joint_goal_log_loss(home_mean, away_mean, rows.goal_ft_90_home.to_numpy(float)[test_mask], rows.goal_ft_90_away.to_numpy(float)[test_mask])
            metrics.append(item)
            records.extend(prediction_records(test, probabilities, model, fold, "development", slices))
        # Ablation isolates one group at a time using alphas selected only
        # within this outer train period.  It is measured for both challengers.
        full_prob = candidates["point_in_time_poisson_generative"][0]
        ablations.append({"fold": fold, "model": "point_in_time_poisson_generative", "ablation": "full", "removed_features": "", **metric_row(full_prob, labels[test_mask])})
        direct_full_prob = candidates["point_in_time_direct_1x2_softmax"][0]
        ablations.append({"fold": fold, "model": "point_in_time_direct_1x2_softmax", "ablation": "full", "removed_features": "", **metric_row(direct_full_prob, labels[test_mask])})
        for group, indexes in FEATURE_GROUPS.items():
            kept = [index for index in range(features.shape[1]) if index not in indexes]
            home_model = fit_poisson_ridge(features[train_mask][:, kept], rows.goal_ft_90_home.to_numpy(float)[train_mask], poisson_alpha)
            away_model = fit_poisson_ridge(features[train_mask][:, kept], rows.goal_ft_90_away.to_numpy(float)[train_mask], poisson_alpha)
            probability = one_x_two_from_poisson(home_model.predict_mean(features[test_mask][:, kept]), away_model.predict_mean(features[test_mask][:, kept]))
            ablations.append({"fold": fold, "model": "point_in_time_poisson_generative", "ablation": f"without_{group}", "removed_features": ",".join(feature_names[index] for index in indexes), **metric_row(probability, labels[test_mask])})
            direct_probability = fit_softmax_ridge(features[train_mask][:, kept], labels[train_mask], softmax_alpha).predict_proba(features[test_mask][:, kept])
            ablations.append({"fold": fold, "model": "point_in_time_direct_1x2_softmax", "ablation": f"without_{group}", "removed_features": ",".join(feature_names[index] for index in indexes), **metric_row(direct_probability, labels[test_mask])})
    # The final holdout starts here. Its observations are not used above for tuning or selection.
    poisson_alpha = Counter(poisson_choices).most_common(1)[0][0]
    softmax_alpha = Counter(softmax_choices).most_common(1)[0][0]
    final_train_mask = (rows.kickoff < FINAL_HOLDOUT_START).to_numpy()
    final_test_mask = ~final_train_mask
    final_candidates = candidate_predictions(rows.loc[final_train_mask], rows.loc[final_test_mask], features[final_train_mask], features[final_test_mask], labels[final_train_mask], poisson_alpha, softmax_alpha)
    for model, (probabilities, home_mean, away_mean) in final_candidates.items():
        item = {"fold": "frozen_final", "split": "frozen_holdout", "model": model, "train_rows": int(final_train_mask.sum()), "test_rows": int(final_test_mask.sum()), **metric_row(probabilities, labels[final_test_mask])}
        item["goal_joint_log_loss"] = None if home_mean is None else joint_goal_log_loss(home_mean, away_mean, rows.goal_ft_90_home.to_numpy(float)[final_test_mask], rows.goal_ft_90_away.to_numpy(float)[final_test_mask])
        metrics.append(item)
        records.extend(prediction_records(rows.loc[final_test_mask], probabilities, model, "frozen_final", "frozen_holdout", slices))
    metric_frame, prediction_frame = pd.DataFrame(metrics), pd.DataFrame(records)
    development_predictions = prediction_frame[prediction_frame.split == "development"]
    stability = []
    baseline_groups = prediction_frame[prediction_frame.model == "league_shrunk_poisson_baseline"].groupby(["split", "league_id", "season_id"])
    for (split, league, season), baseline in baseline_groups:
        for model in ("point_in_time_poisson_generative", "point_in_time_direct_1x2_softmax"):
            challenger = prediction_frame[(prediction_frame.split == split) & (prediction_frame.model == model) & (prediction_frame.league_id == league) & (prediction_frame.season_id == season)]
            if len(baseline) < 20 or len(challenger) != len(baseline):
                continue
            actual = baseline.actual.map(CLASS_TO_INDEX).to_numpy()
            base_prob = baseline[["prob_home", "prob_draw", "prob_away"]].to_numpy()
            challenger_prob = challenger.set_index("fixture_id").loc[baseline.fixture_id][["prob_home", "prob_draw", "prob_away"]].to_numpy()
            stability.append({"split": split, "model": model, "league_id": league, "season_id": season, "fixtures": len(baseline), "baseline_log_loss": multiclass_log_loss(base_prob, actual), "challenger_log_loss": multiclass_log_loss(challenger_prob, actual), "delta_log_loss": multiclass_log_loss(challenger_prob, actual) - multiclass_log_loss(base_prob, actual)})
    stability_frame = pd.DataFrame(stability)
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    metric_frame.to_csv(output / "metrics.csv", index=False)
    prediction_frame.to_csv(output / "predictions.csv", index=False)
    pd.DataFrame(tuning).to_csv(output / "nested_tuning.csv", index=False)
    pd.DataFrame(ablations).to_csv(output / "ablations.csv", index=False)
    reliability(prediction_frame[prediction_frame.split == "frozen_holdout"]).to_csv(output / "frozen_holdout_reliability.csv", index=False)
    bootstrap_clustered(development_predictions).to_csv(output / "paired_cluster_bootstrap.csv", index=False)
    bootstrap_clustered(prediction_frame[prediction_frame.split == "frozen_holdout"]).to_csv(output / "frozen_holdout_paired_cluster_bootstrap.csv", index=False)
    slice_metrics(prediction_frame[prediction_frame.split == "frozen_holdout"]).to_csv(output / "frozen_holdout_slices.csv", index=False)
    stability_frame[stability_frame.delta_log_loss > 0].sort_values("delta_log_loss", ascending=False).to_csv(output / "generative_regressions_vs_baseline.csv", index=False)
    metadata = {"research_only": True, "dataset_run_id": str(rows.run_id.iloc[0]), "dataset_hash": str(rows.dataset_hash.iloc[0]), "holdout_start": FINAL_HOLDOUT_START.isoformat(), "holdout_independence_status": HOLDOUT_INDEPENDENCE_STATUS, "development_folds": [{"train_end": train.isoformat(), "test_end": test.isoformat()} for train, test in DEVELOPMENT_FOLDS], "poisson_alpha_mode_from_development": poisson_alpha, "softmax_alpha_mode_from_development": softmax_alpha, "feature_groups": FEATURE_GROUPS, "official_promotion_status": "unavailable_in_admitted_raw; league_change_proxy_only"}
    (output / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(metric_frame.groupby(["split", "model"], as_index=False)[["log_loss_1x2", "brier_1x2", "ece_global", "goal_joint_log_loss"]].mean().to_string(index=False, float_format=lambda x: f"{x:.6f}"))
    print(f"artifacts={output.resolve()}")


if __name__ == "__main__":
    main()
