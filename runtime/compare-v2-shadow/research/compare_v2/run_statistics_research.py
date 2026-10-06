"""Phase 3 local research-only SHOTS/SOT/CORNERS walk-forward evaluation.

The script reads only immutable Compare V2 sports-time snapshots in the local
research container.  It deliberately has no remote, shadow, inference, UI or
production integration.  Every point-in-time feature is emitted before the
entire equal-kickoff batch updates its historical state.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import subprocess
from collections import defaultdict, deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd


METRICS = ("SHOTS_FT", "SOT_FT", "CORNERS_FT")
FORBIDDEN_SOURCE_TOKENS = (
    "prediction", "odds", "premium_odds", "ai_backtest", "ai_bt", "shadow", "legacy", "xg",
)
FOLDS = (
    (pd.Timestamp("2024-04-01T00:00:00Z"), pd.Timestamp("2024-10-01T00:00:00Z")),
    (pd.Timestamp("2024-10-01T00:00:00Z"), pd.Timestamp("2025-04-01T00:00:00Z")),
    (pd.Timestamp("2025-04-01T00:00:00Z"), pd.Timestamp("2025-10-01T00:00:00Z")),
    (pd.Timestamp("2025-10-01T00:00:00Z"), pd.Timestamp("2026-04-01T00:00:00Z")),
    (pd.Timestamp("2026-04-01T00:00:00Z"), pd.Timestamp("2026-09-08T00:00:00Z")),
)

DATA_QUERY = """
with candidate_import as (
  select import_id
  from compare_v2.research_statistics_imports imported
  join compare_v2.research_statistics_dataset_runs run using(import_id)
  group by import_id, imported.imported_at
  having count(distinct run.metric_key) = 3
  order by imported.imported_at desc
  limit 1
)
select run.import_id, imported.source_export_sha256, run.metric_key, run.run_id,
       run.dataset_hash, row.fixture_id, row.kickoff, row.league_id, row.season_id,
       row.home_team_id, row.away_team_id, row.target_home, row.target_away,
       row.raw_statistic_hash
from compare_v2.research_statistics_dataset_runs run
join candidate_import selected on selected.import_id = run.import_id
join compare_v2.research_statistics_imports imported on imported.import_id = run.import_id
join compare_v2.research_statistics_dataset_rows row on row.run_id = run.run_id
where row.eligible
order by run.metric_key, row.kickoff, row.fixture_id
"""


def assert_research_query() -> None:
    lowered = DATA_QUERY.lower()
    if "research_statistics_dataset_rows" not in lowered:
        raise RuntimeError("research must read only immutable statistics snapshots")
    if any(token in lowered for token in FORBIDDEN_SOURCE_TOKENS):
        raise RuntimeError("forbidden legacy, market or production source referenced by research query")


def load_frames(container: str) -> tuple[dict[str, pd.DataFrame], dict[str, object]]:
    assert_research_query()
    result = subprocess.run(
        ["docker", "exec", container, "psql", "-X", "-A", "-t", "-F", "\t", "-U", "research_owner", "-d", "research", "-c", DATA_QUERY],
        check=True, capture_output=True, text=True,
    )
    columns = [
        "import_id", "source_export_sha256", "metric_key", "run_id", "dataset_hash", "fixture_id", "kickoff",
        "league_id", "season_id", "home_team_id", "away_team_id", "target_home", "target_away", "raw_statistic_hash",
    ]
    frame = pd.read_csv(io.StringIO(result.stdout), sep="\t", names=columns, header=None)
    if frame.empty or set(frame.metric_key.unique()) != set(METRICS):
        raise RuntimeError("expected one complete eligible research snapshot set for SHOTS, SOT and CORNERS")
    if frame.import_id.nunique() != 1 or frame.source_export_sha256.nunique() != 1:
        raise RuntimeError("statistics snapshot provenance is not a single import")
    frame["kickoff"] = pd.to_datetime(frame["kickoff"], utc=True)
    for numeric in ("fixture_id", "league_id", "season_id", "home_team_id", "away_team_id", "target_home", "target_away"):
        frame[numeric] = pd.to_numeric(frame[numeric], errors="raise").astype(int)
    frames = {
        metric: group.sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)
        for metric, group in frame.groupby("metric_key", sort=False)
    }
    metadata = {
        "import_id": str(frame.import_id.iloc[0]), "source_export_sha256": str(frame.source_export_sha256.iloc[0]),
        "runs": {metric: {"run_id": str(group.run_id.iloc[0]), "dataset_hash": str(group.dataset_hash.iloc[0]), "rows": int(len(group))} for metric, group in frames.items()},
    }
    return frames, metadata


@dataclass
class Totals:
    matches: int = 0
    home: float = 0.0
    away: float = 0.0


@dataclass
class TeamTotals:
    home_matches: int = 0
    home_for: float = 0.0
    home_against: float = 0.0
    away_matches: int = 0
    away_for: float = 0.0
    away_against: float = 0.0
    recent_difference: deque[float] = field(default_factory=lambda: deque(maxlen=5))


def shrink(total: float, count: int, prior: float, prior_count: float = 6.0) -> float:
    return float((total + prior_count * prior) / (count + prior_count))


def build_point_in_time_features(rows: pd.DataFrame) -> tuple[np.ndarray, list[str], pd.DataFrame]:
    """Features at T: no target row and no same-kickoff result enters state."""
    global_totals = Totals()
    league_season: dict[tuple[int, int], Totals] = defaultdict(Totals)
    teams: dict[int, TeamTotals] = defaultdict(TeamTotals)
    values: list[list[float]] = []
    diagnostics: list[dict[str, int]] = []
    names = [
        "league_home_rate", "league_away_rate", "league_season_history_log",
        "home_attack", "away_defence", "away_attack", "home_defence",
        "home_history_log", "away_history_log", "home_recent_difference", "away_recent_difference",
        "venue_home_delta", "venue_away_delta", "home_attack_x_away_defence", "away_attack_x_home_defence",
    ]
    # ``DataFrame.groupby`` materializes thousands of tiny frames for the
    # production history.  Preserve its sort=False grouping and equal-kickoff
    # update barrier while iterating the immutable row tuples only once.
    batches: dict[object, list[object]] = {}
    for row in rows.itertuples(index=False):
        batches.setdefault(row.kickoff, []).append(row)
    for batch in batches.values():
        global_home = shrink(global_totals.home, global_totals.matches, 12.0, 30.0)
        global_away = shrink(global_totals.away, global_totals.matches, 10.0, 30.0)
        for row in batch:
            league = league_season[(int(row.league_id), int(row.season_id))]
            home, away = teams[int(row.home_team_id)], teams[int(row.away_team_id)]
            league_home = shrink(league.home, league.matches, global_home, 18.0)
            league_away = shrink(league.away, league.matches, global_away, 18.0)
            home_attack = shrink(home.home_for, home.home_matches, league_home)
            away_defence = shrink(away.away_against, away.away_matches, league_home)
            away_attack = shrink(away.away_for, away.away_matches, league_away)
            home_defence = shrink(home.home_against, home.home_matches, league_away)
            home_all_for = shrink(home.home_for + home.away_for, home.home_matches + home.away_matches, (league_home + league_away) / 2)
            away_all_for = shrink(away.home_for + away.away_for, away.home_matches + away.away_matches, (league_home + league_away) / 2)
            home_form = float(np.mean(home.recent_difference)) if home.recent_difference else 0.0
            away_form = float(np.mean(away.recent_difference)) if away.recent_difference else 0.0
            home_n = home.home_matches + home.away_matches
            away_n = away.home_matches + away.away_matches
            values.append([
                league_home, league_away, math.log1p(league.matches), home_attack, away_defence, away_attack, home_defence,
                math.log1p(home_n), math.log1p(away_n), home_form, away_form,
                home_attack - home_all_for, away_attack - away_all_for,
                home_attack * away_defence, away_attack * home_defence,
            ])
            diagnostics.append({"league_season_history": league.matches, "home_history": home_n, "away_history": away_n})
        for row in batch:
            home_value, away_value = float(row.target_home), float(row.target_away)
            league = league_season[(int(row.league_id), int(row.season_id))]
            league.matches += 1; league.home += home_value; league.away += away_value
            global_totals.matches += 1; global_totals.home += home_value; global_totals.away += away_value
            home, away = teams[int(row.home_team_id)], teams[int(row.away_team_id)]
            home.home_matches += 1; home.home_for += home_value; home.home_against += away_value
            away.away_matches += 1; away.away_for += away_value; away.away_against += home_value
            home.recent_difference.append(home_value - away_value); away.recent_difference.append(away_value - home_value)
    return np.asarray(values, dtype=float), names, pd.DataFrame(diagnostics)


@dataclass
class Standardizer:
    mean: np.ndarray
    scale: np.ndarray

    @classmethod
    def fit(cls, values: np.ndarray) -> "Standardizer":
        scale = values.std(axis=0); scale[scale < 1e-8] = 1.0
        return cls(values.mean(axis=0), scale)

    def transform(self, values: np.ndarray) -> np.ndarray:
        return (values - self.mean) / self.scale


@dataclass
class PoissonModel:
    standardizer: Standardizer
    beta: np.ndarray

    def predict_mean(self, values: np.ndarray) -> np.ndarray:
        design = np.column_stack([np.ones(len(values)), self.standardizer.transform(values)])
        return np.exp(np.clip(design @ self.beta, -4.5, 4.5))


def fit_poisson_ridge(values: np.ndarray, target: np.ndarray, alpha: float = 1.5) -> PoissonModel:
    standardizer = Standardizer.fit(values)
    design = np.column_stack([np.ones(len(values)), standardizer.transform(values)])
    penalty = np.diag(np.r_[0.0, np.repeat(alpha, design.shape[1] - 1)])
    beta = np.zeros(design.shape[1]); beta[0] = math.log(max(float(target.mean()), 0.05))
    for _ in range(80):
        mean = np.exp(np.clip(design @ beta, -5.0, 5.0))
        gradient = design.T @ (target - mean) - penalty @ beta
        hessian = design.T @ (design * mean[:, None]) + penalty + np.eye(design.shape[1]) * 1e-8
        step = np.linalg.solve(hessian, gradient)
        beta += step
        if np.max(np.abs(step)) < 1e-7:
            break
    return PoissonModel(standardizer, beta)


def league_baseline(train: pd.DataFrame, test: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    global_home, global_away = train.target_home.mean(), train.target_away.mean()
    aggregate = train.groupby(["league_id", "season_id"])[["target_home", "target_away"]].agg(["sum", "count"])
    home, away = [], []
    for row in test.itertuples(index=False):
        key = (row.league_id, row.season_id)
        if key in aggregate.index:
            n = int(aggregate.loc[key, ("target_home", "count")])
            home.append(shrink(float(aggregate.loc[key, ("target_home", "sum")]), n, global_home, 20.0))
            away.append(shrink(float(aggregate.loc[key, ("target_away", "sum")]), n, global_away, 20.0))
        else:
            home.append(float(global_home)); away.append(float(global_away))
    return np.asarray(home), np.asarray(away)


def estimate_nb_alpha(observed: np.ndarray, mean: np.ndarray) -> float:
    numerator = float(np.maximum(((observed - mean) ** 2 - observed).sum(), 0.0))
    denominator = float(np.maximum((mean ** 2).sum(), 1e-9))
    return float(np.clip(numerator / denominator, 0.0, 5.0))


def log_probability(values: np.ndarray, mean: np.ndarray, alpha: float) -> np.ndarray:
    if alpha <= 1e-9:
        return values * np.log(np.clip(mean, 1e-12, None)) - mean - np.vectorize(math.lgamma)(values + 1.0)
    shape = 1.0 / alpha
    probability = shape / (shape + mean)
    return np.vectorize(math.lgamma)(values + shape) - math.lgamma(shape) - np.vectorize(math.lgamma)(values + 1.0) + shape * np.log(probability) + values * np.log1p(-probability)


def probability_zero(mean: np.ndarray, alpha: float) -> np.ndarray:
    alpha_values = np.asarray(alpha, dtype=float)
    return np.where(
        alpha_values <= 1e-9,
        np.exp(-mean),
        np.power(1.0 + alpha_values * mean, -1.0 / np.maximum(alpha_values, 1e-9)),
    )


def cdf(value: int, mean: float, alpha: float) -> float:
    values = np.arange(value + 1, dtype=float)
    return float(np.exp(log_probability(values, np.repeat(mean, len(values)), alpha)).sum())


def interval_coverage(values: np.ndarray, mean: np.ndarray, alpha: float, probability: float = 0.8) -> float:
    # Exact discrete CDF over a deliberately conservative support.  Vectorising
    # the complete fold avoids a fixture-by-fixture numerical loop.
    support = np.arange(61, dtype=float)
    means = mean[:, None]
    if alpha <= 1e-9:
        log_pmf = support * np.log(np.clip(means, 1e-12, None)) - means - np.vectorize(math.lgamma)(support + 1.0)
    else:
        shape = 1.0 / alpha
        p = shape / (shape + means)
        log_pmf = np.vectorize(math.lgamma)(support + shape) - math.lgamma(shape) - np.vectorize(math.lgamma)(support + 1.0) + shape * np.log(p) + support * np.log1p(-p)
    cumulative = np.cumsum(np.exp(log_pmf), axis=1)
    lower = np.argmax(cumulative >= (1 - probability) / 2, axis=1)
    upper = np.argmax(cumulative >= 1 - (1 - probability) / 2, axis=1)
    return float(np.mean((values >= lower) & (values <= upper)))


def count_metrics(actual_home: np.ndarray, actual_away: np.ndarray, predicted_home: np.ndarray, predicted_away: np.ndarray, alpha_home: float, alpha_away: float) -> dict[str, float]:
    actual = np.r_[actual_home, actual_away]
    predicted = np.r_[predicted_home, predicted_away]
    alpha = np.r_[np.repeat(alpha_home, len(actual_home)), np.repeat(alpha_away, len(actual_away))]
    log_scores = np.concatenate([log_probability(actual_home, predicted_home, alpha_home), log_probability(actual_away, predicted_away, alpha_away)])
    zero_probability = probability_zero(predicted, alpha)
    return {
        "count_log_loss": float(-log_scores.mean()),
        "mae": float(np.abs(actual - predicted).mean()),
        "zero_brier": float(np.square(zero_probability - (actual == 0).astype(float)).mean()),
        "interval80_coverage": float((interval_coverage(actual_home, predicted_home, alpha_home) + interval_coverage(actual_away, predicted_away, alpha_away)) / 2),
    }


def feature_indices(names: list[str], ablation: str) -> np.ndarray:
    drops = {
        "full": set(),
        "no_team": {"home_attack", "away_defence", "away_attack", "home_defence", "home_history_log", "away_history_log", "venue_home_delta", "venue_away_delta", "home_attack_x_away_defence", "away_attack_x_home_defence"},
        "no_form": {"home_recent_difference", "away_recent_difference"},
        "no_venue": {"venue_home_delta", "venue_away_delta"},
        "no_interactions": {"home_attack_x_away_defence", "away_attack_x_home_defence"},
    }[ablation]
    return np.asarray([index for index, name in enumerate(names) if name not in drops], dtype=int)


def history_blend(candidate: np.ndarray, baseline: np.ndarray, history: np.ndarray, strength: float = 5.0) -> np.ndarray:
    weight = history / (history + strength)
    return weight * candidate + (1 - weight) * baseline


def structural_sot_mean(rows: pd.DataFrame, shot_features: np.ndarray, train_mask: np.ndarray, test_mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Conditional SOT challenger: forecast shots, then a shrunk SOT/shots rate."""
    train, test = rows.loc[train_mask], rows.loc[test_mask]
    x_train, x_test = shot_features[train_mask], shot_features[test_mask]
    shot_home = fit_poisson_ridge(x_train, train.shots_home.to_numpy(float)).predict_mean(x_test)
    shot_away = fit_poisson_ridge(x_train, train.shots_away.to_numpy(float)).predict_mean(x_test)
    global_home = shrink(train.target_home.sum(), len(train), train.target_home.mean(), 40.0) / max(shrink(train.shots_home.sum(), len(train), train.shots_home.mean(), 40.0), 0.1)
    global_away = shrink(train.target_away.sum(), len(train), train.target_away.mean(), 40.0) / max(shrink(train.shots_away.sum(), len(train), train.shots_away.mean(), 40.0), 0.1)
    global_home, global_away = min(global_home, 1.0), min(global_away, 1.0)
    home_att = train.groupby("home_team_id")[["target_home", "shots_home"]].sum()
    away_def = train.groupby("away_team_id")[["target_home", "shots_home"]].sum()
    away_att = train.groupby("away_team_id")[["target_away", "shots_away"]].sum()
    home_def = train.groupby("home_team_id")[["target_away", "shots_away"]].sum()
    def rate(table: pd.DataFrame, key: int, numerator: str, denominator: str, prior: float) -> float:
        if key not in table.index:
            return prior
        den = float(table.loc[key, denominator]); num = float(table.loc[key, numerator])
        return min(1.0, (num + 12 * prior) / (den + 12))
    rates_home, rates_away = [], []
    for row in test.itertuples(index=False):
        h = math.sqrt(rate(home_att, row.home_team_id, "target_home", "shots_home", global_home) * rate(away_def, row.away_team_id, "target_home", "shots_home", global_home))
        a = math.sqrt(rate(away_att, row.away_team_id, "target_away", "shots_away", global_away) * rate(home_def, row.home_team_id, "target_away", "shots_away", global_away))
        rates_home.append(h); rates_away.append(a)
    return shot_home * np.asarray(rates_home), shot_away * np.asarray(rates_away)


def evaluate_metric(metric: str, rows: pd.DataFrame, features: np.ndarray, names: list[str], diagnostics: pd.DataFrame, shots_rows: pd.DataFrame | None = None, shots_features: np.ndarray | None = None) -> tuple[pd.DataFrame, pd.DataFrame]:
    metrics: list[dict[str, object]] = []
    predictions: list[dict[str, object]] = []
    ablations = ("full", "no_team", "no_form", "no_venue", "no_interactions")
    for fold, (train_end, test_end) in enumerate(FOLDS, start=1):
        train_mask = (rows.kickoff < train_end).to_numpy()
        test_mask = ((rows.kickoff >= train_end) & (rows.kickoff < test_end)).to_numpy()
        if not train_mask.any() or not test_mask.any():
            continue
        train, test = rows.loc[train_mask].copy(), rows.loc[test_mask].copy()
        baseline_home, baseline_away = league_baseline(train, test)
        cases: dict[str, tuple[np.ndarray, np.ndarray, float, float, str]] = {
            "league_shrunk_poisson_baseline": (baseline_home, baseline_away, 0.0, 0.0, "baseline"),
        }
        base_alpha_h = estimate_nb_alpha(train.target_home.to_numpy(float), np.repeat(train.target_home.mean(), len(train)))
        base_alpha_a = estimate_nb_alpha(train.target_away.to_numpy(float), np.repeat(train.target_away.mean(), len(train)))
        cases["league_shrunk_negative_binomial"] = (baseline_home, baseline_away, base_alpha_h, base_alpha_a, "candidate")
        for ablation in ablations:
            subset = feature_indices(names, ablation)
            home_model = fit_poisson_ridge(features[train_mask][:, subset], train.target_home.to_numpy(float))
            away_model = fit_poisson_ridge(features[train_mask][:, subset], train.target_away.to_numpy(float))
            candidate_home = home_model.predict_mean(features[test_mask][:, subset])
            candidate_away = away_model.predict_mean(features[test_mask][:, subset])
            history = diagnostics.loc[test_mask, ["home_history", "away_history"]].min(axis=1).to_numpy(float)
            candidate_home = history_blend(candidate_home, baseline_home, history)
            candidate_away = history_blend(candidate_away, baseline_away, history)
            suffix = "team_poisson" if ablation == "full" else f"ablation_{ablation}_poisson"
            cases[suffix] = (candidate_home, candidate_away, 0.0, 0.0, "candidate" if ablation == "full" else "ablation")
            if ablation == "full":
                alpha_h = estimate_nb_alpha(train.target_home.to_numpy(float), home_model.predict_mean(features[train_mask][:, subset]))
                alpha_a = estimate_nb_alpha(train.target_away.to_numpy(float), away_model.predict_mean(features[train_mask][:, subset]))
                cases["team_negative_binomial"] = (candidate_home, candidate_away, alpha_h, alpha_a, "candidate")
        if metric == "SOT_FT" and shots_rows is not None and shots_features is not None:
            shots_lookup = shots_rows.set_index("fixture_id")[["target_home", "target_away"]].rename(columns={"target_home": "shots_home", "target_away": "shots_away"})
            structural = rows.join(shots_lookup, on="fixture_id", how="inner")
            if len(structural) != len(rows):
                raise RuntimeError("SOT structural candidate requires every SOT-eligible fixture to remain SHOTS-eligible")
            shot_feature_lookup = {fixture: value for fixture, value in zip(shots_rows.fixture_id, shots_features)}
            aligned_shot_features = np.asarray([shot_feature_lookup[fixture] for fixture in rows.fixture_id])
            sh, sa = structural_sot_mean(structural, aligned_shot_features, train_mask, test_mask)
            cases["structural_shots_to_sot_poisson"] = (sh, sa, 0.0, 0.0, "candidate")
        actual_h, actual_a = test.target_home.to_numpy(float), test.target_away.to_numpy(float)
        for model, (mean_h, mean_a, alpha_h, alpha_a, kind) in cases.items():
            values = count_metrics(actual_h, actual_a, mean_h, mean_a, alpha_h, alpha_a)
            metrics.append({"metric": metric, "fold": fold, "model": model, "kind": kind, "train_end": train_end.isoformat(), "test_end": test_end.isoformat(), "train_rows": int(train_mask.sum()), "test_rows": int(test_mask.sum()), "alpha_home": alpha_h, "alpha_away": alpha_a, **values})
            for position, record in enumerate(test.itertuples(index=False)):
                row_diagnostic = diagnostics.iloc[np.flatnonzero(test_mask)[position]]
                predictions.append({
                    "metric": metric, "fold": fold, "model": model, "kind": kind, "fixture_id": int(record.fixture_id), "kickoff": record.kickoff,
                    "league_id": int(record.league_id), "season_id": int(record.season_id), "actual_home": record.target_home, "actual_away": record.target_away,
                    "predicted_home": mean_h[position], "predicted_away": mean_a[position], "alpha_home": alpha_h, "alpha_away": alpha_a,
                    "log_score": float(-(log_probability(np.asarray([record.target_home]), np.asarray([mean_h[position]]), alpha_h)[0] + log_probability(np.asarray([record.target_away]), np.asarray([mean_a[position]]), alpha_a)[0]) / 2),
                    "early_season": bool(row_diagnostic.league_season_history < 10), "small_team_history": bool(min(row_diagnostic.home_history, row_diagnostic.away_history) < 3),
                })
    return pd.DataFrame(metrics), pd.DataFrame(predictions)


def calibration_table(predictions: pd.DataFrame) -> pd.DataFrame:
    output: list[dict[str, object]] = []
    for (metric, model), group in predictions.groupby(["metric", "model"]):
        values = pd.concat([
            group[["predicted_home", "actual_home", "alpha_home"]].rename(columns={"predicted_home": "mean", "actual_home": "actual", "alpha_home": "alpha"}),
            group[["predicted_away", "actual_away", "alpha_away"]].rename(columns={"predicted_away": "mean", "actual_away": "actual", "alpha_away": "alpha"}),
        ], ignore_index=True)
        values["p_zero"] = probability_zero(values["mean"].to_numpy(float), values["alpha"].to_numpy(float))
        values["bucket"] = pd.qcut(values["mean"], q=min(10, values["mean"].nunique()), duplicates="drop")
        for bucket, part in values.groupby("bucket", observed=True):
            output.append({"metric": metric, "model": model, "calibration": "mean", "bucket": str(bucket), "n": len(part), "predicted": part["mean"].mean(), "observed": part["actual"].mean()})
        values["bucket"] = pd.qcut(values["p_zero"], q=min(10, values["p_zero"].nunique()), duplicates="drop")
        for bucket, part in values.groupby("bucket", observed=True):
            output.append({"metric": metric, "model": model, "calibration": "zero_probability", "bucket": str(bucket), "n": len(part), "predicted": part["p_zero"].mean(), "observed": (part["actual"] == 0).mean()})
    return pd.DataFrame(output)


def stability_table(predictions: pd.DataFrame) -> pd.DataFrame:
    rows: list[dict[str, object]] = []
    for (metric, model, league, season), group in predictions.groupby(["metric", "model", "league_id", "season_id"]):
        if len(group) < 5:
            continue
        score = group.log_score.mean()
        rows.append({"metric": metric, "model": model, "league_id": league, "season_id": season, "fixtures": len(group), "mean_log_loss": score, "low_sample_league_season": len(group) < 50})
    return pd.DataFrame(rows)


def slice_table(predictions: pd.DataFrame) -> pd.DataFrame:
    records: list[dict[str, object]] = []
    for (metric, model), group in predictions.groupby(["metric", "model"]):
        for name, mask in {"all": np.ones(len(group), dtype=bool), "early_season": group.early_season.to_numpy(), "small_team_history": group.small_team_history.to_numpy()}.items():
            part = group.loc[mask]
            if len(part):
                records.append({"metric": metric, "model": model, "slice": name, "fixtures": len(part), "mean_log_loss": part.log_score.mean()})
    return pd.DataFrame(records)


def paired_cluster_bootstrap(predictions: pd.DataFrame, draws: int = 500) -> pd.DataFrame:
    rng = np.random.default_rng(20260908)
    result: list[dict[str, object]] = []
    for metric, group in predictions.groupby("metric"):
        baseline = group[group.model == "league_shrunk_poisson_baseline"][["fixture_id", "fold", "log_score", "league_id", "season_id"]].rename(columns={"log_score": "baseline"})
        for model, candidate in group[group.model != "league_shrunk_poisson_baseline"].groupby("model"):
            paired = baseline.merge(candidate[["fixture_id", "fold", "log_score"]].rename(columns={"log_score": "candidate"}), on=["fixture_id", "fold"], validate="one_to_one")
            paired["delta"] = paired.candidate - paired.baseline
            clusters = [part.delta.to_numpy() for _, part in paired.groupby(["league_id", "season_id"])]
            if not clusters:
                continue
            draw_values = []
            for _ in range(draws):
                sampled = [clusters[index] for index in rng.integers(0, len(clusters), len(clusters))]
                draw_values.append(float(np.concatenate(sampled).mean()))
            result.append({"metric": metric, "model": model, "paired_rows": len(paired), "delta_log_loss_vs_baseline": paired.delta.mean(), "bootstrap_ci_low": float(np.quantile(draw_values, .025)), "bootstrap_ci_high": float(np.quantile(draw_values, .975))})
    return pd.DataFrame(result)


def stable_hash(frame: pd.DataFrame) -> str:
    return hashlib.sha256(frame.to_csv(index=False, float_format="%.12g", lineterminator="\n").encode("utf-8")).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/phase_3_artifacts")
    args = parser.parse_args()
    frames, provenance = load_frames(args.container)
    matrices: dict[str, tuple[np.ndarray, list[str], pd.DataFrame]] = {metric: build_point_in_time_features(frame) for metric, frame in frames.items()}
    all_metrics, all_predictions = [], []
    for metric in METRICS:
        feature, names, diagnostics = matrices[metric]
        scores, predictions = evaluate_metric(metric, frames[metric], feature, names, diagnostics, frames["SHOTS_FT"] if metric == "SOT_FT" else None, matrices["SHOTS_FT"][0] if metric == "SOT_FT" else None)
        all_metrics.append(scores); all_predictions.append(predictions)
    metrics, predictions = pd.concat(all_metrics, ignore_index=True), pd.concat(all_predictions, ignore_index=True)
    output = Path(args.output); output.mkdir(parents=True, exist_ok=True)
    summary = metrics.groupby(["metric", "model", "kind"], as_index=False).agg(folds=("fold", "nunique"), test_rows=("test_rows", "sum"), count_log_loss=("count_log_loss", "mean"), mae=("mae", "mean"), zero_brier=("zero_brier", "mean"), interval80_coverage=("interval80_coverage", "mean"))
    metrics.to_csv(output / "walk_forward_metrics.csv", index=False)
    predictions.to_csv(output / "walk_forward_predictions.csv", index=False)
    summary.to_csv(output / "summary.csv", index=False)
    calibration_table(predictions).to_csv(output / "calibration.csv", index=False)
    stability_table(predictions).to_csv(output / "league_season_stability.csv", index=False)
    slice_table(predictions).to_csv(output / "history_slices.csv", index=False)
    paired_cluster_bootstrap(predictions).to_csv(output / "paired_cluster_bootstrap.csv", index=False)
    metadata = {"research_only": True, "generated_at": datetime.now(timezone.utc).isoformat(), "provenance": provenance, "sources": ["compare_v2.research_statistics_dataset_rows", "compare_v2.research_statistics_dataset_runs", "compare_v2.research_statistics_imports"], "forbidden_sources": list(FORBIDDEN_SOURCE_TOKENS), "folds": [{"train_end": start.isoformat(), "test_end": end.isoformat()} for start, end in FOLDS], "feature_names": matrices["SHOTS_FT"][1], "feature_hashes": {metric: hashlib.sha256(matrix[0].tobytes()).hexdigest() for metric, matrix in matrices.items()}, "prediction_hash": stable_hash(predictions)}
    (output / "run_metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(summary.to_string(index=False, float_format=lambda value: f"{value:.6f}"))
    print(f"artifacts={output.resolve()}")


if __name__ == "__main__":
    main()
