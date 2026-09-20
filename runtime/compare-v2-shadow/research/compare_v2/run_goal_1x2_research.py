#!/usr/bin/env python3
"""Local, research-only Compare V2 Phase 2 vertical slice.

The script deliberately reads only compare_v2.research_goal_dataset_rows from the
isolated Docker database. It neither connects to Supabase remote nor writes any
database state. Feature state is updated only after every same-kickoff batch has
been scored, so a fixture cannot be its own historical observation.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import math
import subprocess
from collections import defaultdict, deque
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable

import numpy as np
import pandas as pd


CLASSES = np.array(["H", "D", "A"])
CLASS_TO_INDEX = {label: index for index, label in enumerate(CLASSES)}
FORBIDDEN_SOURCE_TOKENS = (
    "prediction_",
    "odds",
    "ai_",
    "legacy",
    "match_statistics",
    "events",
)
DATA_QUERY = """
select r.run_id, run.dataset_hash, r.fixture_id, r.kickoff, r.league_id, r.season_id,
       r.home_team_id, r.away_team_id, r.goal_ft_90_home,
       r.goal_ft_90_away, r.one_x_two_ft_90, r.raw_fixture_hash,
       r.score_semantics_assumption
from compare_v2.research_goal_dataset_rows r
join compare_v2.research_goal_dataset_runs run on run.run_id = r.run_id
where run.source_relation = 'public.fixtures'
order by r.kickoff, r.fixture_id
"""


def assert_research_query() -> None:
    lowered = DATA_QUERY.lower()
    if "research_goal_dataset_rows" not in lowered:
        raise RuntimeError("research source contract is missing")
    if any(token in lowered for token in FORBIDDEN_SOURCE_TOKENS):
        raise RuntimeError("forbidden legacy/market source referenced by research query")


def load_rows(container: str, before: pd.Timestamp | None = None) -> pd.DataFrame:
    assert_research_query()
    query = DATA_QUERY
    if before is not None:
        cutoff = pd.Timestamp(before)
        if cutoff.tzinfo is None:
            cutoff = cutoff.tz_localize("UTC")
        cutoff_text = cutoff.tz_convert("UTC").strftime("%Y-%m-%dT%H:%M:%SZ")
        query = DATA_QUERY.replace(
            "order by r.kickoff, r.fixture_id",
            f"and r.kickoff < '{cutoff_text}'::timestamptz\norder by r.kickoff, r.fixture_id",
        )
    command = [
        "docker", "exec", container, "psql", "-X", "-A", "-t", "-F", "\t",
        "-U", "research_owner", "-d", "research", "-c", query,
    ]
    result = subprocess.run(command, check=True, capture_output=True, text=True)
    expected = {
        "run_id", "dataset_hash", "fixture_id", "kickoff", "league_id", "season_id",
        "home_team_id", "away_team_id", "goal_ft_90_home", "goal_ft_90_away",
        "one_x_two_ft_90", "raw_fixture_hash", "score_semantics_assumption",
    }
    frame = pd.read_csv(io.StringIO(result.stdout), sep="\t", names=[
        "run_id", "dataset_hash", "fixture_id", "kickoff", "league_id", "season_id", "home_team_id", "away_team_id",
        "goal_ft_90_home", "goal_ft_90_away", "one_x_two_ft_90", "raw_fixture_hash", "score_semantics_assumption",
    ], header=None)
    if set(frame.columns) != expected:
        raise RuntimeError(f"unexpected research dataset columns: {sorted(frame.columns)}")
    if frame.empty or frame["run_id"].nunique() != 1:
        raise RuntimeError("expected exactly one non-empty immutable research dataset run")
    if frame["raw_fixture_hash"].isna().any() or frame["raw_fixture_hash"].duplicated().any():
        raise RuntimeError("raw provenance hash is missing or unexpectedly duplicated")
    if not (frame["score_semantics_assumption"] == "FT_STATUS_IMPUTED_REGULATION_90").all():
        raise RuntimeError("research rows do not satisfy the declared FT-90 score policy")
    if not frame["one_x_two_ft_90"].isin(CLASSES).all():
        raise RuntimeError("unexpected 1X2 label")
    frame["kickoff"] = pd.to_datetime(frame["kickoff"], utc=True)
    return frame.sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)


@dataclass
class Totals:
    matches: int = 0
    home_goals: float = 0.0
    away_goals: float = 0.0


@dataclass
class TeamTotals:
    home_matches: int = 0
    home_gf: float = 0.0
    home_ga: float = 0.0
    away_matches: int = 0
    away_gf: float = 0.0
    away_ga: float = 0.0
    all_matches: int = 0
    all_gf: float = 0.0
    all_ga: float = 0.0
    recent_goal_diff: deque[float] | None = None

    def __post_init__(self) -> None:
        if self.recent_goal_diff is None:
            self.recent_goal_diff = deque(maxlen=5)


def ratio(total: float, n: int, prior_mean: float, prior_n: float = 5.0) -> float:
    return (total + prior_n * prior_mean) / (n + prior_n)


def build_point_in_time_features(rows: pd.DataFrame) -> tuple[np.ndarray, list[str]]:
    """Build pre-kickoff features, withholding each entire equal-kickoff batch."""
    global_totals = Totals()
    league_totals: dict[int, Totals] = defaultdict(Totals)
    teams: dict[int, TeamTotals] = defaultdict(TeamTotals)
    all_features: list[list[float]] = []
    names = [
        "home_sample_log", "away_sample_log", "league_sample_log",
        "league_home_rate", "league_away_rate", "home_attack_rate",
        "home_defence_rate", "away_attack_rate", "away_defence_rate",
        "home_goal_difference", "away_goal_difference", "home_form_goal_difference",
        "away_form_goal_difference", "attack_defence_home_interaction",
        "attack_defence_away_interaction",
    ]
    for _, batch in rows.groupby("kickoff", sort=False):
        batch_features: list[list[float]] = []
        global_home = ratio(global_totals.home_goals, global_totals.matches, 1.35, 20.0)
        global_away = ratio(global_totals.away_goals, global_totals.matches, 1.05, 20.0)
        for row in batch.itertuples(index=False):
            league = league_totals[int(row.league_id)]
            home = teams[int(row.home_team_id)]
            away = teams[int(row.away_team_id)]
            league_home = ratio(league.home_goals, league.matches, global_home, 12.0)
            league_away = ratio(league.away_goals, league.matches, global_away, 12.0)
            home_attack = ratio(home.home_gf, home.home_matches, league_home)
            home_defence = ratio(home.home_ga, home.home_matches, league_away)
            away_attack = ratio(away.away_gf, away.away_matches, league_away)
            away_defence = ratio(away.away_ga, away.away_matches, league_home)
            home_gd = ratio(home.all_gf - home.all_ga, home.all_matches, 0.0)
            away_gd = ratio(away.all_gf - away.all_ga, away.all_matches, 0.0)
            home_form = float(np.mean(home.recent_goal_diff)) if home.recent_goal_diff else 0.0
            away_form = float(np.mean(away.recent_goal_diff)) if away.recent_goal_diff else 0.0
            batch_features.append([
                math.log1p(home.home_matches), math.log1p(away.away_matches), math.log1p(league.matches),
                league_home, league_away, home_attack, home_defence, away_attack, away_defence,
                home_gd, away_gd, home_form, away_form,
                home_attack * away_defence, away_attack * home_defence,
            ])
        all_features.extend(batch_features)
        for row in batch.itertuples(index=False):
            home_goals, away_goals = float(row.goal_ft_90_home), float(row.goal_ft_90_away)
            league = league_totals[int(row.league_id)]
            league.matches += 1
            league.home_goals += home_goals
            league.away_goals += away_goals
            global_totals.matches += 1
            global_totals.home_goals += home_goals
            global_totals.away_goals += away_goals
            home, away = teams[int(row.home_team_id)], teams[int(row.away_team_id)]
            home.home_matches += 1
            home.home_gf += home_goals
            home.home_ga += away_goals
            home.all_matches += 1
            home.all_gf += home_goals
            home.all_ga += away_goals
            home.recent_goal_diff.append(home_goals - away_goals)
            away.away_matches += 1
            away.away_gf += away_goals
            away.away_ga += home_goals
            away.all_matches += 1
            away.all_gf += away_goals
            away.all_ga += home_goals
            away.recent_goal_diff.append(away_goals - home_goals)
    return np.asarray(all_features, dtype=float), names


@dataclass
class Standardizer:
    mean: np.ndarray
    scale: np.ndarray

    @classmethod
    def fit(cls, values: np.ndarray) -> "Standardizer":
        scale = values.std(axis=0)
        scale[scale < 1e-8] = 1.0
        return cls(values.mean(axis=0), scale)

    def transform(self, values: np.ndarray) -> np.ndarray:
        return (values - self.mean) / self.scale


@dataclass
class PoissonModel:
    standardizer: Standardizer
    beta: np.ndarray

    def predict_mean(self, values: np.ndarray) -> np.ndarray:
        design = np.column_stack([np.ones(len(values)), self.standardizer.transform(values)])
        return np.exp(np.clip(design @ self.beta, -4.0, 4.0))


def fit_poisson_ridge(values: np.ndarray, target: np.ndarray, alpha: float = 1.0) -> PoissonModel:
    standardizer = Standardizer.fit(values)
    design = np.column_stack([np.ones(len(values)), standardizer.transform(values)])
    penalty = np.diag(np.r_[0.0, np.repeat(alpha, design.shape[1] - 1)])
    beta = np.zeros(design.shape[1])
    beta[0] = math.log(max(float(target.mean()), 0.05))
    for _ in range(60):
        mean = np.exp(np.clip(design @ beta, -5.0, 5.0))
        gradient = design.T @ (target - mean) - penalty @ beta
        hessian = design.T @ (design * mean[:, None]) + penalty
        step = np.linalg.solve(hessian + np.eye(hessian.shape[0]) * 1e-8, gradient)
        beta_next = beta + step
        if np.max(np.abs(step)) < 1e-7:
            beta = beta_next
            break
        beta = beta_next
    return PoissonModel(standardizer, beta)


@dataclass
class SoftmaxModel:
    standardizer: Standardizer
    weights: np.ndarray

    def predict_proba(self, values: np.ndarray) -> np.ndarray:
        design = np.column_stack([np.ones(len(values)), self.standardizer.transform(values)])
        return softmax(design @ self.weights)


def softmax(logits: np.ndarray) -> np.ndarray:
    stabilized = logits - logits.max(axis=1, keepdims=True)
    exponentiated = np.exp(stabilized)
    return exponentiated / exponentiated.sum(axis=1, keepdims=True)


def fit_softmax_ridge(values: np.ndarray, labels: np.ndarray, alpha: float = 0.3) -> SoftmaxModel:
    standardizer = Standardizer.fit(values)
    design = np.column_stack([np.ones(len(values)), standardizer.transform(values)])
    targets = np.eye(3)[labels]
    class_prior = np.clip(targets.mean(axis=0), 1e-5, 1.0)
    weights = np.zeros((design.shape[1], 3))
    weights[0] = np.log(class_prior)
    for iteration in range(700):
        probabilities = softmax(design @ weights)
        gradient = design.T @ (probabilities - targets) / len(design)
        gradient[1:] += alpha * weights[1:]
        learning_rate = 0.35 / (1.0 + iteration / 250.0)
        weights -= learning_rate * gradient
    return SoftmaxModel(standardizer, weights)


def poisson_probability_vector(mean: np.ndarray, max_goals: int = 10) -> np.ndarray:
    values = np.arange(max_goals + 1)
    factorial = np.asarray([math.factorial(int(value)) for value in values], dtype=float)
    probability = np.exp(-mean[:, None]) * np.power(mean[:, None], values) / factorial
    probability[:, -1] += np.maximum(0.0, 1.0 - probability.sum(axis=1))
    return probability


def one_x_two_from_poisson(home_mean: np.ndarray, away_mean: np.ndarray) -> np.ndarray:
    home = poisson_probability_vector(home_mean)
    away = poisson_probability_vector(away_mean)
    output = np.empty((len(home_mean), 3))
    for index in range(len(home_mean)):
        joint = np.outer(home[index], away[index])
        output[index, 0] = np.tril(joint, -1).sum()  # home goals > away goals
        output[index, 1] = np.trace(joint)
        output[index, 2] = np.triu(joint, 1).sum()
    return output / output.sum(axis=1, keepdims=True)


def mean_baseline(train: pd.DataFrame, test: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    global_home, global_away = train["goal_ft_90_home"].mean(), train["goal_ft_90_away"].mean()
    grouped = train.groupby("league_id")[["goal_ft_90_home", "goal_ft_90_away"]].agg(["sum", "count"])
    h_means, a_means = [], []
    for league in test["league_id"]:
        if league in grouped.index:
            h_sum, n = grouped.loc[league, ("goal_ft_90_home", "sum")], grouped.loc[league, ("goal_ft_90_home", "count")]
            a_sum = grouped.loc[league, ("goal_ft_90_away", "sum")]
            h_means.append((h_sum + 12 * global_home) / (n + 12))
            a_means.append((a_sum + 12 * global_away) / (n + 12))
        else:
            h_means.append(global_home)
            a_means.append(global_away)
    return np.asarray(h_means), np.asarray(a_means)


def multiclass_log_loss(probabilities: np.ndarray, labels: np.ndarray) -> float:
    return float(-np.log(np.clip(probabilities[np.arange(len(labels)), labels], 1e-12, 1.0)).mean())


def multiclass_brier(probabilities: np.ndarray, labels: np.ndarray) -> float:
    return float(np.square(probabilities - np.eye(3)[labels]).sum(axis=1).mean())


def ece(probabilities: np.ndarray, labels: np.ndarray, bins: int = 10) -> tuple[float, dict[str, float]]:
    confidence = probabilities.max(axis=1)
    prediction = probabilities.argmax(axis=1)
    global_ece = 0.0
    for lower in np.linspace(0.0, 1.0, bins, endpoint=False):
        mask = (confidence >= lower) & (confidence < lower + 1.0 / bins)
        if mask.any():
            global_ece += mask.mean() * abs((prediction[mask] == labels[mask]).mean() - confidence[mask].mean())
    per_class: dict[str, float] = {}
    for class_index, label in enumerate(CLASSES):
        class_ece = 0.0
        values = probabilities[:, class_index]
        outcomes = (labels == class_index).astype(float)
        for lower in np.linspace(0.0, 1.0, bins, endpoint=False):
            mask = (values >= lower) & (values < lower + 1.0 / bins)
            if mask.any():
                class_ece += mask.mean() * abs(outcomes[mask].mean() - values[mask].mean())
        per_class[str(label)] = float(class_ece)
    return float(global_ece), per_class


def joint_goal_log_loss(home_mean: np.ndarray, away_mean: np.ndarray, home_goals: np.ndarray, away_goals: np.ndarray) -> float:
    def poisson_log_pmf(values: np.ndarray, means: np.ndarray) -> np.ndarray:
        return values * np.log(np.clip(means, 1e-12, None)) - means - np.vectorize(math.lgamma)(values + 1.0)
    return float(-(poisson_log_pmf(home_goals, home_mean) + poisson_log_pmf(away_goals, away_mean)).mean())


def fold_boundaries() -> list[tuple[pd.Timestamp, pd.Timestamp]]:
    return [
        (pd.Timestamp("2024-04-01", tz="UTC"), pd.Timestamp("2024-10-01", tz="UTC")),
        (pd.Timestamp("2024-10-01", tz="UTC"), pd.Timestamp("2025-04-01", tz="UTC")),
        (pd.Timestamp("2025-04-01", tz="UTC"), pd.Timestamp("2025-10-01", tz="UTC")),
        (pd.Timestamp("2025-10-01", tz="UTC"), pd.Timestamp("2026-04-01", tz="UTC")),
        (pd.Timestamp("2026-04-01", tz="UTC"), pd.Timestamp("2026-09-07", tz="UTC")),
    ]


def evaluate(rows: pd.DataFrame, features: np.ndarray) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    labels = rows["one_x_two_ft_90"].map(CLASS_TO_INDEX).to_numpy()
    goal_home = rows["goal_ft_90_home"].to_numpy(float)
    goal_away = rows["goal_ft_90_away"].to_numpy(float)
    fold_metrics, prediction_rows = [], []
    for fold_number, (train_end, test_end) in enumerate(fold_boundaries(), start=1):
        train_mask = rows["kickoff"] < train_end
        test_mask = (rows["kickoff"] >= train_end) & (rows["kickoff"] < test_end)
        if not train_mask.any() or not test_mask.any():
            continue
        train, test = rows.loc[train_mask], rows.loc[test_mask]
        x_train, x_test = features[train_mask.to_numpy()], features[test_mask.to_numpy()]
        y_train, y_test = labels[train_mask.to_numpy()], labels[test_mask.to_numpy()]
        baseline_home, baseline_away = mean_baseline(train, test)
        home_model = fit_poisson_ridge(x_train, goal_home[train_mask.to_numpy()])
        away_model = fit_poisson_ridge(x_train, goal_away[train_mask.to_numpy()])
        generated_home, generated_away = home_model.predict_mean(x_test), away_model.predict_mean(x_test)
        direct_model = fit_softmax_ridge(x_train, y_train)
        candidates = {
            "league_shrunk_poisson_baseline": (one_x_two_from_poisson(baseline_home, baseline_away), baseline_home, baseline_away),
            "point_in_time_poisson_generative": (one_x_two_from_poisson(generated_home, generated_away), generated_home, generated_away),
            "point_in_time_direct_1x2_softmax": (direct_model.predict_proba(x_test), None, None),
        }
        for name, (probabilities, home_mean, away_mean) in candidates.items():
            global_ece, class_ece = ece(probabilities, y_test)
            metric = {
                "fold": fold_number, "model": name, "train_end": train_end.isoformat(), "test_end": test_end.isoformat(),
                "train_rows": int(train_mask.sum()), "test_rows": int(test_mask.sum()),
                "log_loss_1x2": multiclass_log_loss(probabilities, y_test),
                "brier_1x2": multiclass_brier(probabilities, y_test),
                "ece_global": global_ece, "ece_home": class_ece["H"], "ece_draw": class_ece["D"], "ece_away": class_ece["A"],
                "goal_joint_log_loss": None if home_mean is None else joint_goal_log_loss(home_mean, away_mean, goal_home[test_mask.to_numpy()], goal_away[test_mask.to_numpy()]),
            }
            fold_metrics.append(metric)
            for position, (_, record) in enumerate(test.iterrows()):
                prediction_rows.append({
                    "fold": fold_number, "model": name, "fixture_id": int(record.fixture_id), "kickoff": record.kickoff,
                    "league_id": int(record.league_id), "season_id": int(record.season_id), "actual": record.one_x_two_ft_90,
                    "prob_home": probabilities[position, 0], "prob_draw": probabilities[position, 1], "prob_away": probabilities[position, 2],
                })
    metrics = pd.DataFrame(fold_metrics)
    predictions = pd.DataFrame(prediction_rows)
    stability = []
    for (model, league, season), group in predictions.groupby(["model", "league_id", "season_id"]):
        if len(group) < 20:
            continue
        probability = group[["prob_home", "prob_draw", "prob_away"]].to_numpy()
        actual = group["actual"].map(CLASS_TO_INDEX).to_numpy()
        stability.append({
            "model": model, "league_id": int(league), "season_id": int(season), "fixtures": len(group),
            "log_loss_1x2": multiclass_log_loss(probability, actual), "brier_1x2": multiclass_brier(probability, actual),
            "ece_global": ece(probability, actual)[0],
        })
    return metrics, predictions, pd.DataFrame(stability)


def stable_hash(frame: pd.DataFrame) -> str:
    payload = frame.to_csv(index=False, float_format="%.12g", lineterminator="\n")
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/artifacts")
    args = parser.parse_args()
    rows = load_rows(args.container)
    features, feature_names = build_point_in_time_features(rows)
    metrics, predictions, stability = evaluate(rows, features)
    if metrics.empty:
        raise RuntimeError("walk-forward evaluation produced no folds")
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    metrics.to_csv(output / "walk_forward_metrics.csv", index=False)
    stability.to_csv(output / "league_season_stability.csv", index=False)
    predictions.to_csv(output / "walk_forward_predictions.csv", index=False)
    metadata = {
        "research_only": True,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset_run_id": str(rows.run_id.iloc[0]),
        "dataset_hash": str(rows.dataset_hash.iloc[0]),
        "rows": int(len(rows)),
        "raw_provenance_hash": stable_hash(rows[["fixture_id", "raw_fixture_hash"]]),
        "feature_names": feature_names,
        "feature_matrix_hash": hashlib.sha256(features.tobytes()).hexdigest(),
        "folds": [{"train_end": start.isoformat(), "test_end": end.isoformat()} for start, end in fold_boundaries()],
        "sources": ["compare_v2.research_goal_dataset_rows"],
        "forbidden_sources": list(FORBIDDEN_SOURCE_TOKENS),
    }
    (output / "run_metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    summary = metrics.groupby("model", as_index=False).agg(
        folds=("fold", "nunique"), test_rows=("test_rows", "sum"),
        log_loss_1x2=("log_loss_1x2", "mean"), brier_1x2=("brier_1x2", "mean"),
        ece_global=("ece_global", "mean"), ece_home=("ece_home", "mean"),
        ece_draw=("ece_draw", "mean"), ece_away=("ece_away", "mean"),
        goal_joint_log_loss=("goal_joint_log_loss", "mean"),
    )
    summary.to_csv(output / "summary.csv", index=False)
    print(summary.to_string(index=False, float_format=lambda value: f"{value:.6f}"))
    print(f"artifacts={output.resolve()}")


if __name__ == "__main__":
    main()
