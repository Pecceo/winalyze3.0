"""Phase 5.3: in-memory sensitivity for the 27 documented-suspect TACKLES rows.

This script is research-only.  It does not alter an import, snapshot, raw row, or
eligibility flag.  Condition B excludes the rows only from the in-memory input
to the already-selected ZINB candidate, then rebuilds every point-in-time state
from that condition's own eligible history.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd

from run_phase_5_research import load, zinb_candidate
from run_phase_4_research import cluster_pairs
from run_statistics_research import build_point_in_time_features, log_probability, probability_zero


METRIC = "TACKLES_FT"
SUSPECTED_LEAGUE_ID = 609


def side_distribution(predictions: pd.DataFrame) -> pd.DataFrame:
    """Expand ZINB fixture predictions to the two independently scored sides."""
    columns = [
        "fold", "fixture_id", "league_id", "league_name", "season_id",
        "early_season", "low_history", "actual", "component_mean", "alpha", "pi",
    ]
    home = predictions[[
        "fold", "fixture_id", "league_id", "league_name", "season_id", "early_season",
        "low_history", "actual_home", "predicted_home", "alpha_home", "zero_inflation_home",
    ]].copy()
    home.columns = columns
    away = predictions[[
        "fold", "fixture_id", "league_id", "league_name", "season_id", "early_season",
        "low_history", "actual_away", "predicted_away", "alpha_away", "zero_inflation_away",
    ]].copy()
    away.columns = columns
    value = pd.concat([home, away], ignore_index=True)
    value["effective_mean"] = (1 - value.pi) * value.component_mean
    base_variance = value.component_mean + value.alpha * value.component_mean**2
    value["predicted_variance"] = (
        (1 - value.pi) * (base_variance + value.component_mean**2) - value.effective_mean**2
    )
    value["predicted_zero"] = value.pi + (1 - value.pi) * probability_zero(
        value.component_mean.to_numpy(float), value.alpha.to_numpy(float)
    )
    return value


def calibration(condition: str, predictions: pd.DataFrame) -> pd.DataFrame:
    sides = side_distribution(predictions)
    records: list[dict[str, object]] = []
    for scope, part in (
        ("global", sides),
        ("early_season", sides[sides.early_season]),
        ("low_history", sides[sides.low_history]),
    ):
        if part.empty:
            continue
        records.append({
            "condition": condition,
            "scope": scope,
            "sides": len(part),
            "fixtures": part.fixture_id.nunique(),
            "mean_log_score": predictions.loc[
                predictions.fixture_id.isin(part.fixture_id.unique()), "log_score"
            ].mean(),
            "observed_mean": part.actual.mean(),
            "predicted_mean": part.effective_mean.mean(),
            "mean_gap": part.effective_mean.mean() - part.actual.mean(),
            "observed_variance": part.actual.var(ddof=0),
            "predicted_variance": part.predicted_variance.mean(),
            "observed_zero_rate": (part.actual == 0).mean(),
            "predicted_zero_rate": part.predicted_zero.mean(),
        })
    return pd.DataFrame(records)


def run_condition(rows: pd.DataFrame) -> pd.DataFrame:
    features, names, diagnostics = build_point_in_time_features(rows)
    result = zinb_candidate(METRIC, rows, features, names, diagnostics)
    if result.empty:
        raise RuntimeError("ZINB candidate produced no OOF rows")
    return result


def current_baseline_slices(path: Path) -> pd.DataFrame:
    """Read, but never refit or tune, the already-frozen simple baseline."""
    use = [
        "metric", "model", "fixture_id", "log_score", "early_season", "low_history",
    ]
    prior = pd.read_csv(path, usecols=use, low_memory=False)
    prior = prior[(prior.metric == METRIC) & (prior.model == "league_negative_binomial")]
    records: list[dict[str, object]] = []
    for scope, part in (
        ("global", prior),
        ("early_season", prior[prior.early_season]),
        ("low_history", prior[prior.low_history]),
    ):
        records.append({"model": "league_negative_binomial", "scope": scope, "fixtures": len(part), "mean_log_score": part.log_score.mean()})
    return pd.DataFrame(records)


def primary_product_line(expected_total: float) -> float:
    """The current Compare contract: max(0.5, floor(expected total) + 0.5)."""
    return max(0.5, float(np.floor(max(0.0, expected_total)) + 0.5))


def nb_pmf(maximum: int, mean: float, alpha: float) -> np.ndarray:
    outcomes = np.arange(maximum + 1, dtype=float)
    return np.exp(log_probability(outcomes, np.full(len(outcomes), mean), alpha))


def zinb_pmf(maximum: int, mean: float, alpha: float, pi: float) -> np.ndarray:
    value = (1 - pi) * nb_pmf(maximum, mean, alpha)
    value[0] += pi
    return value


def hurdle_component_mean(effective_mean: float, zero_probability: float, alpha: float) -> float:
    """Invert the stored hurdle mean: (1-q)*mu/(1-NB_p0(mu)) = effective mean."""
    target = effective_mean / max(1 - zero_probability, 1e-12)
    lo, hi = 1e-9, max(2.0, target * 2)
    for _ in range(64):
        middle = (lo + hi) / 2
        p0 = float(probability_zero(np.array([middle]), alpha)[0])
        truncated_mean = middle / max(1 - p0, 1e-12)
        if truncated_mean < target:
            lo = middle
        else:
            hi = middle
    return (lo + hi) / 2


def hurdle_pmf(maximum: int, effective_mean: float, alpha: float, zero_probability: float) -> np.ndarray:
    component_mean = hurdle_component_mean(effective_mean, zero_probability, alpha)
    component = nb_pmf(maximum, component_mean, alpha)
    component_zero = component[0]
    value = (1 - zero_probability) * component / max(1 - component_zero, 1e-12)
    value[0] = zero_probability
    return value


def total_over_probability(home: np.ndarray, away: np.ndarray, line: float) -> float:
    maximum = int(np.floor(line))
    # Exact finite convolution for P(home + away <= maximum); all omitted tail
    # mass belongs to Over because the line is a half-integer.
    under = sum(home[k] * away[: maximum - k + 1].sum() for k in range(maximum + 1))
    return float(np.clip(1 - under, 0, 1))


def product_line_reliability(
    zinb: pd.DataFrame,
    baseline_path: Path,
    hurdle_path: Path,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Score each frozen candidate on the same dynamic current-Compare line.

    Current production has no static TACKLES line catalogue.  Its actual line
    contract is dynamic.  To avoid reading a legacy prediction, the reference
    expected total below comes from the already frozen league-NB OOF baseline,
    ensuring the line is point-in-time and identical for both challengers.
    """
    baseline = pd.read_csv(
        baseline_path,
        usecols=[
            "metric", "model", "fold", "fixture_id", "predicted_home", "predicted_away",
            "alpha_home", "alpha_away",
        ],
        low_memory=False,
    )
    baseline = baseline[(baseline.metric == METRIC) & (baseline.model == "league_negative_binomial")]
    baseline = baseline.rename(columns={
        "predicted_home": "line_ref_home", "predicted_away": "line_ref_away",
        "alpha_home": "line_ref_alpha_home", "alpha_away": "line_ref_alpha_away",
    })
    hurdle = pd.read_csv(
        hurdle_path,
        usecols=["fold", "fixture_id", "side", "mean", "zero_probability", "alpha"],
    )
    hurdle = hurdle.pivot(index=["fold", "fixture_id"], columns="side", values=["mean", "zero_probability", "alpha"])
    hurdle.columns = [f"{measure}_{side}" for measure, side in hurdle.columns]
    hurdle = hurdle.reset_index()
    hurdle = hurdle.rename(columns={
        "mean_home": "hurdle_mean_home", "mean_away": "hurdle_mean_away",
        "zero_probability_home": "hurdle_zero_probability_home", "zero_probability_away": "hurdle_zero_probability_away",
        "alpha_home": "hurdle_alpha_home", "alpha_away": "hurdle_alpha_away",
    })
    common = zinb.merge(baseline[[
        "fold", "fixture_id", "line_ref_home", "line_ref_away", "line_ref_alpha_home", "line_ref_alpha_away",
    ]], on=["fold", "fixture_id"], validate="one_to_one")
    common = common.merge(hurdle, on=["fold", "fixture_id"], validate="one_to_one")
    if common.empty:
        raise RuntimeError("no common OOF rows for dynamic-line reliability")

    records: list[dict[str, object]] = []
    for row in common.itertuples(index=False):
        line = primary_product_line(float(row.line_ref_home + row.line_ref_away))
        actual_over = float(row.actual_home + row.actual_away > line)
        maximum = int(np.floor(line))
        zinb_over = total_over_probability(
            zinb_pmf(maximum, float(row.predicted_home), float(row.alpha_home), float(row.zero_inflation_home)),
            zinb_pmf(maximum, float(row.predicted_away), float(row.alpha_away), float(row.zero_inflation_away)),
            line,
        )
        hurdle_over = total_over_probability(
            hurdle_pmf(maximum, float(row.hurdle_mean_home), float(row.hurdle_alpha_home), float(row.hurdle_zero_probability_home)),
            hurdle_pmf(maximum, float(row.hurdle_mean_away), float(row.hurdle_alpha_away), float(row.hurdle_zero_probability_away)),
            line,
        )
        baseline_over = total_over_probability(
            nb_pmf(maximum, float(row.line_ref_home), float(row.line_ref_alpha_home)),
            nb_pmf(maximum, float(row.line_ref_away), float(row.line_ref_alpha_away)),
            line,
        )
        for model, probability in (
            ("league_negative_binomial_baseline", baseline_over),
            ("zero_inflated_team_nb", zinb_over),
            ("hurdle_negative_binomial", hurdle_over),
        ):
            records.append({
                "metric": "TACKLES_FT_MATCH_OU_DYNAMIC",
                "model": model,
                "fold": row.fold,
                "fixture_id": row.fixture_id,
                "league_id": row.league_id,
                "league_name": row.league_name,
                "season_id": row.season_id,
                "line": line,
                "actual_over": actual_over,
                "predicted_over": probability,
                "predicted_under": 1 - probability,
                "brier": (actual_over - probability) ** 2,
                "early_season": row.early_season,
                "low_history": row.low_history,
                # cluster_pairs works on this conventional name; it is explicitly Brier here.
                "log_score": (actual_over - probability) ** 2,
            })
    predictions = pd.DataFrame(records)
    summary: list[dict[str, object]] = []
    buckets: list[dict[str, object]] = []
    for model, group in predictions.groupby("model"):
        for scope, part in (
            ("global", group),
            ("early_season", group[group.early_season]),
            ("low_history", group[group.low_history]),
        ):
            if part.empty:
                continue
            summary.append({
                "model": model,
                "scope": scope,
                "fixtures": len(part),
                "brier": part.brier.mean(),
                "predicted_over": part.predicted_over.mean(),
                "observed_over": part.actual_over.mean(),
                "over_calibration_gap": part.predicted_over.mean() - part.actual_over.mean(),
            })
        q = min(10, int(group.predicted_over.nunique()))
        if q > 1:
            staged = group.copy()
            staged["bucket"] = pd.qcut(staged.predicted_over, q=q, duplicates="drop")
            for bucket, part in staged.groupby("bucket", observed=True):
                buckets.append({
                    "model": model,
                    "probability_bucket": str(bucket),
                    "fixtures": len(part),
                    "brier": part.brier.mean(),
                    "predicted_over": part.predicted_over.mean(),
                    "observed_over": part.actual_over.mean(),
                    "over_calibration_gap": part.predicted_over.mean() - part.actual_over.mean(),
                })
    league_season = predictions.groupby(["model", "league_id", "league_name", "season_id"], as_index=False).agg(
        fixtures=("fixture_id", "size"), brier=("brier", "mean"), predicted_over=("predicted_over", "mean"), observed_over=("actual_over", "mean")
    )
    league_season["over_calibration_gap"] = league_season.predicted_over - league_season.observed_over
    return predictions, pd.DataFrame(summary), pd.DataFrame(buckets), league_season


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/phase_5_3_artifacts")
    parser.add_argument(
        "--prior-predictions",
        default="research/compare_v2/phase_5_artifacts/walk_forward_predictions.csv",
    )
    parser.add_argument(
        "--hurdle-side-predictions",
        default="research/compare_v2/phase_5_2_artifacts/hurdle_nb_side_predictions.csv",
    )
    args = parser.parse_args()

    frames, metadata = load(args.container)
    current = frames[METRIC].copy()
    suspected = current[
        (current.league_id == SUSPECTED_LEAGUE_ID)
        & (current.target_home == 0)
        & (current.target_away == 0)
    ].copy()
    # This is the audit's explicit classification, not an inferred eligibility change.
    if len(suspected) != 27:
        raise RuntimeError(f"expected 27 suspected league-609 zero-zero rows, found {len(suspected)}")

    condition_a = run_condition(current)
    condition_b_rows = current[~current.fixture_id.isin(suspected.fixture_id)].reset_index(drop=True)
    condition_b = run_condition(condition_b_rows)
    condition_a["model"] = "zinb_current_eligibility"
    condition_b["model"] = "zinb_excluding_27_suspected"

    paired = cluster_pairs(pd.concat([condition_a, condition_b], ignore_index=True))
    cal = pd.concat([
        calibration("A_current_eligibility", condition_a),
        calibration("B_exclude_27_suspected_in_memory", condition_b),
    ], ignore_index=True)
    baseline = current_baseline_slices(Path(args.prior_predictions))
    line_predictions, line_summary, line_buckets, line_league_season = product_line_reliability(
        condition_a, Path(args.prior_predictions), Path(args.hurdle_side_predictions)
    )

    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    suspected[["fixture_id", "kickoff", "league_id", "league_name", "season_id"]].sort_values(
        ["kickoff", "fixture_id"]
    ).to_csv(output / "suspected_missing_default_27.csv", index=False)
    condition_a.to_csv(output / "zinb_condition_a_oof.csv", index=False)
    condition_b.to_csv(output / "zinb_condition_b_oof.csv", index=False)
    paired.to_csv(output / "paired_condition_a_vs_b.csv", index=False)
    cal.to_csv(output / "distribution_calibration_a_vs_b.csv", index=False)
    baseline.to_csv(output / "frozen_baseline_count_score_slices.csv", index=False)
    line_predictions.to_csv(output / "product_dynamic_line_predictions.csv", index=False)
    line_summary.to_csv(output / "product_dynamic_line_reliability.csv", index=False)
    line_buckets.to_csv(output / "product_dynamic_line_reliability_buckets.csv", index=False)
    line_league_season.to_csv(output / "product_dynamic_line_league_season.csv", index=False)
    cluster_pairs(line_predictions).to_csv(output / "product_dynamic_line_paired_brier.csv", index=False)
    slice_pairs = []
    for scope in ("early_season", "low_history"):
        scoped = line_predictions[line_predictions[scope]]
        slice_pairs.append(cluster_pairs(scoped).assign(scope=scope))
    pd.concat(slice_pairs, ignore_index=True).to_csv(
        output / "product_dynamic_line_slice_paired_brier.csv", index=False
    )
    run_metadata = {
        "research_only": True,
        "metric": METRIC,
        "condition_a": "canonical immutable TACKLES eligibility",
        "condition_b": "same immutable snapshot, 27 audit-classified suspected league-609 zero-zero fixtures excluded in memory only",
        "unresolved_zero_zero_rows_retained": 105,
        "suspected_fixture_count": int(len(suspected)),
        "source_import_id": metadata["import_id"],
        "source_revision_set_hash": metadata["source_revision_set_hash"],
        "source_dataset_hash": metadata["runs"][METRIC]["dataset_hash"],
        "condition_a_hash": hashlib.sha256(condition_a.to_csv(index=False).encode()).hexdigest(),
        "condition_b_hash": hashlib.sha256(condition_b.to_csv(index=False).encode()).hexdigest(),
        "line_contract": "match-total only; max(0.5, floor(expected_total) + 0.5), from src/modules/match/upcoming/compare/utils/statMarkets.ts",
        "line_reference": "frozen OOF league_negative_binomial expected total, to evaluate the real dynamic contract without reading a legacy prediction",
    }
    (output / "run_metadata.json").write_text(json.dumps(run_metadata, indent=2), encoding="utf-8")
    print(cal.to_string(index=False, float_format=lambda value: f"{value:.6f}"))
    print(paired.to_string(index=False, float_format=lambda value: f"{value:.6f}"))
    print(baseline.to_string(index=False, float_format=lambda value: f"{value:.6f}"))


if __name__ == "__main__":
    main()
