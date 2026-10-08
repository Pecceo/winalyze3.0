"""Derive immutable Wave 2 line-holdout gates from pre-holdout OOF artifacts.

This utility accepts only the Phase 3/4/5 walk-forward prediction artifacts.
It has no database access and refuses any row at or after the holdout boundary.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd


HOLDOUT_START = pd.Timestamp("2026-09-09T00:00:00Z")
SELECTED_MODEL = "team_negative_binomial"
OOF_FILES = {
    "phase_3": Path("phase_3_artifacts/walk_forward_predictions.csv"),
    "phase_4": Path("phase_4_artifacts/walk_forward_predictions.csv"),
    "phase_5": Path("phase_5_artifacts/walk_forward_predictions.csv"),
}
MARKET_PHASE = {
    "SHOTS_FT": "phase_3",
    "SOT_FT": "phase_3",
    "CORNERS_FT": "phase_3",
    "FOULS_FT": "phase_4",
    "SAVES_FT": "phase_5",
    "OFFSIDES_FT": "phase_5",
}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def count_pmf_matrix(mean: np.ndarray, alpha: np.ndarray, maximum: int) -> np.ndarray:
    """NB2 PMF used by the frozen count runner, evaluated through maximum."""
    mean = np.maximum(np.asarray(mean, dtype=float), 0.0)
    alpha = np.maximum(np.asarray(alpha, dtype=float), 0.0)
    output = np.empty((len(mean), maximum + 1), dtype=float)
    poisson = alpha <= 1e-9
    safe_alpha = np.maximum(alpha, 1e-9)
    shape = 1.0 / safe_alpha
    probability = shape / (shape + mean)
    output[:, 0] = np.where(poisson, np.exp(-mean), np.power(probability, shape))
    for value in range(1, maximum + 1):
        poisson_next = output[:, value - 1] * mean / value
        nb_next = output[:, value - 1] * ((value - 1 + shape) / value) * (1.0 - probability)
        output[:, value] = np.where(poisson, poisson_next, nb_next)
    return output


def dynamic_over_probability(frame: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    expected = frame.predicted_home.to_numpy(float) + frame.predicted_away.to_numpy(float)
    lines = np.maximum(0.5, np.floor(expected) + 0.5)
    cutoffs = np.floor(lines).astype(int)
    maximum = int(cutoffs.max())
    home = count_pmf_matrix(
        frame.predicted_home.to_numpy(float), frame.alpha_home.to_numpy(float), maximum
    )
    away_cdf = np.cumsum(
        count_pmf_matrix(
            frame.predicted_away.to_numpy(float), frame.alpha_away.to_numpy(float), maximum
        ),
        axis=1,
    )
    probability = np.empty(len(frame), dtype=float)
    for cutoff in np.unique(cutoffs):
        mask = cutoffs == cutoff
        probability[mask] = 1.0 - (
            home[mask, : cutoff + 1] * away_cdf[mask, cutoff::-1]
        ).sum(axis=1)
    return lines, np.clip(probability, 1e-12, 1.0 - 1e-12)


def fixed_decile_edges(probability: np.ndarray) -> np.ndarray:
    internal = np.quantile(probability, np.linspace(0.1, 0.9, 9))
    return np.unique(np.concatenate(([0.0], internal, [1.0])))


def ece(probability: np.ndarray, actual: np.ndarray, edges: np.ndarray) -> float:
    buckets = np.searchsorted(edges[1:-1], probability, side="right")
    value = 0.0
    for bucket in np.unique(buckets):
        mask = buckets == bucket
        value += float(mask.mean()) * abs(float(probability[mask].mean() - actual[mask].mean()))
    return value


def metric_rows(frame: pd.DataFrame) -> tuple[list[dict[str, object]], list[float]]:
    lines, probability = dynamic_over_probability(frame)
    actual = (
        frame.actual_home.to_numpy(float) + frame.actual_away.to_numpy(float) > lines
    ).astype(float)
    edges = fixed_decile_edges(probability)
    rows: list[dict[str, object]] = []
    for fold, positions in frame.groupby("fold", sort=True).indices.items():
        index = np.asarray(positions, dtype=int)
        p = probability[index]
        y = actual[index]
        rows.append(
            {
                "fold": int(fold),
                "rows": int(len(index)),
                "brier": float(np.square(p - y).mean()),
                "binary_log_loss": float(-(y * np.log(p) + (1.0 - y) * np.log1p(-p)).mean()),
                "absolute_calibration_gap": abs(float(p.mean() - y.mean())),
                "ece_fixed_pre_holdout_deciles": ece(p, y, edges),
                "dynamic_line_min": float(lines[index].min()),
                "dynamic_line_max": float(lines[index].max()),
            }
        )
    return rows, [float(value) for value in edges]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--artifact-root", type=Path, required=True)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    frames: dict[str, pd.DataFrame] = {}
    sources: dict[str, dict[str, object]] = {}
    required = {
        "metric",
        "fold",
        "model",
        "fixture_id",
        "kickoff",
        "league_id",
        "season_id",
        "actual_home",
        "actual_away",
        "predicted_home",
        "predicted_away",
        "alpha_home",
        "alpha_away",
    }
    for phase, relative in OOF_FILES.items():
        path = args.artifact_root / relative
        frame = pd.read_csv(path, parse_dates=["kickoff"], low_memory=False)
        if not required.issubset(frame.columns):
            raise RuntimeError(f"incomplete OOF artifact: {path}")
        frame = frame[
            frame.model.eq(SELECTED_MODEL) & frame.metric.isin(MARKET_PHASE)
        ].copy()
        if frame.empty or frame.kickoff.max() >= HOLDOUT_START:
            raise RuntimeError(f"OOF boundary violation: {path}")
        frames[phase] = frame
        sources[phase] = {
            "path": (Path("research/compare_v2") / relative).as_posix(),
            "sha256": sha256_file(path),
            "selected_rows": int(len(frame)),
            "maximum_kickoff": frame.kickoff.max().isoformat(),
        }

    markets: dict[str, object] = {}
    for market, phase in MARKET_PHASE.items():
        frame = frames[phase][frames[phase].metric.eq(market)].reset_index(drop=True)
        if sorted(frame.fold.unique().tolist()) != [1, 2, 3, 4, 5]:
            raise RuntimeError(f"five OOF folds required for {market}")
        folds, edges = metric_rows(frame)
        markets[market] = {
            "selected_model": SELECTED_MODEL,
            "oof_rows": int(len(frame)),
            "probability_bin_edges": edges,
            "folds": folds,
            "pass_limits": {
                "brier_max": max(item["brier"] for item in folds),
                "binary_log_loss_max": max(item["binary_log_loss"] for item in folds),
                "absolute_calibration_gap_max": max(
                    item["absolute_calibration_gap"] for item in folds
                ),
                "ece_fixed_pre_holdout_deciles_max": max(
                    item["ece_fixed_pre_holdout_deciles"] for item in folds
                ),
                "dynamic_line_min": min(item["dynamic_line_min"] for item in folds),
                "dynamic_line_max": max(item["dynamic_line_max"] for item in folds),
            },
        }

    payload = {
        "artifact_type": "compare_v2_wave2_pre_holdout_gate_evidence",
        "artifact_version": "v1",
        "holdout_start": HOLDOUT_START.isoformat(),
        "line_rule": "max(0.5, floor(expected_home + expected_away) + 0.5)",
        "selected_model": SELECTED_MODEL,
        "gate_rule": "every market must be no worse than its worst pre-holdout temporal OOF fold on all four metrics; every produced line must remain inside pre-holdout OOF line support",
        "sources": sources,
        "markets": markets,
    }
    rendered = json.dumps(payload, indent=2, sort_keys=True) + "\n"
    if args.output:
        args.output.write_text(rendered, encoding="utf-8", newline="\n")
    else:
        print(rendered, end="")


if __name__ == "__main__":
    main()
