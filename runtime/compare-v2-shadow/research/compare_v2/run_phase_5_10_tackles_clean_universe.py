"""Phase 5.10 — TACKLES, future-product universe, local research only.

The product-decision exclusion is independent of observations and score.  The
two 0-0 policies are evaluated from identical immutable raw facts without
updating canonical rows, raw imports, models, or the product line contract.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import pandas as pd

from run_phase_4_research import cluster_pairs, count_predictions
from run_phase_5_2_tackles_hurdle import hnb_rows
from run_phase_5_3_tackles_sensitivity import (
    hurdle_component_mean, hurdle_pmf, nb_pmf, primary_product_line,
    total_over_probability, zinb_pmf,
)
from run_phase_5_research import load, zinb_candidate
from run_statistics_research import build_point_in_time_features, probability_zero


METRIC = "TACKLES_FT"
EXCLUDED_LEAGUES = {
    609: "Premier League, Ukraine",
    27: "Carabao Cup, England",
    390: "Coppa Italia, Italy",
    486: "Premier League, Russia",
}
DIRECT_MODELS = (
    "league_poisson_baseline", "league_negative_binomial",
    "team_poisson", "team_negative_binomial",
)
FINALISTS = DIRECT_MODELS + ("zero_inflated_team_nb", "hurdle_negative_binomial")


def read_quality_context(container: str) -> pd.DataFrame:
    """Read only raw facts; Phase 4 adds independent football activity facts."""
    query = """
with p5 as (select import_id from compare_v2.research_phase5_imports order by imported_at desc limit 1),
     p4 as (select import_id from compare_v2.research_phase4_imports order by imported_at desc limit 1)
select s.fixture_id, s.saves_home, s.saves_away,
       p.fouls_home, p.fouls_away, p.possession_home, p.possession_away
from compare_v2.research_phase5_raw_statistics s
left join compare_v2.research_phase4_raw_statistics p
  on p.import_id=(select import_id from p4) and p.fixture_id=s.fixture_id
where s.import_id=(select import_id from p5)
order by s.fixture_id
"""
    result = subprocess.run(
        ["docker", "exec", container, "psql", "-X", "-A", "-t", "-F", "\t", "-U", "research_owner", "-d", "research", "-c", query],
        check=True, capture_output=True, text=True,
    )
    columns = ["fixture_id", "saves_home", "saves_away", "fouls_home", "fouls_away", "possession_home", "possession_away"]
    frame = pd.read_csv(io.StringIO(result.stdout), sep="\t", names=columns, header=None)
    if frame.fixture_id.duplicated().any():
        raise RuntimeError("quality context is not one-to-one by fixture")
    for column in columns:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")
    return frame


def product_universe(rows: pd.DataFrame, context: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    removed = rows[rows.league_id.isin(EXCLUDED_LEAGUES)].copy()
    retained = rows[~rows.league_id.isin(EXCLUDED_LEAGUES)].copy()
    retained = retained.merge(context, on="fixture_id", how="left", validate="one_to_one")
    retained["zero_zero"] = retained.target_home.eq(0) & retained.target_away.eq(0)
    retained["single_side_zero"] = retained.target_home.eq(0) ^ retained.target_away.eq(0)
    retained["other_football_signal"] = (
        retained[["fouls_home", "fouls_away", "sot_home", "sot_away", "saves_home", "saves_away"]]
        .fillna(0).sum(axis=1).gt(0)
    )
    # This is an evidence-led rule: a team-level 0-0 together with other
    # positive match facts cannot be accepted as an observed tackle count.
    retained["zero_zero_unreliable"] = retained.zero_zero & retained.other_football_signal
    return retained, removed, retained[retained.zero_zero_unreliable].copy()


def eligibility_hash(rows: pd.DataFrame, policy: str, metadata: dict[str, object]) -> str:
    values = rows[["fixture_id", "kickoff", "league_id", "season_id", "target_home", "target_away", "raw_fixture_hash", "raw_statistic_hash", "raw_league_hash"]].sort_values(["kickoff", "fixture_id"], kind="stable")
    payload = {
        "policy": policy,
        "product_excluded_leagues": sorted(EXCLUDED_LEAGUES),
        "source_revision_set_hash": metadata["source_revision_set_hash"],
        "rows_csv": values.to_csv(index=False),
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def audit(rows: pd.DataFrame) -> pd.DataFrame:
    records: list[dict[str, object]] = []
    for key, group in rows.groupby(["league_id", "league_name", "season_id"], sort=False):
        total = group.target_home + group.target_away
        records.append({
            "league_id": int(key[0]), "league_name": key[1], "season_id": int(key[2]), "fixtures": len(group),
            "total_mean": total.mean(), "total_median": total.median(), "total_variance": total.var(ddof=0),
            "total_min": total.min(), "total_max": total.max(),
            "zero_sides": int((group.target_home.eq(0)).sum() + (group.target_away.eq(0)).sum()),
            "zero_side_rate": float(((group.target_home.eq(0)).sum() + (group.target_away.eq(0)).sum()) / (2 * len(group))),
            "single_side_zero_fixtures": int(group.single_side_zero.sum()),
            "zero_zero_fixtures": int(group.zero_zero.sum()),
            "zero_zero_rate": float(group.zero_zero.mean()),
            "zero_zero_positive_other_stats": int(group.zero_zero_unreliable.sum()),
            "zero_zero_positive_other_rate": float(group.zero_zero_unreliable.mean()),
        })
    return pd.DataFrame(records).sort_values(["league_name", "season_id"], kind="stable")


def hurdle_fixture_rows(rows: pd.DataFrame, features: np.ndarray, names: list[str], diagnostics: pd.DataFrame) -> pd.DataFrame:
    sides = hnb_rows(rows, features, names, diagnostics)
    index = ["fold", "fixture_id", "league_id", "league_name", "season_id", "early_season", "low_history"]
    home = sides[sides.side.eq("home")].set_index(index)
    away = sides[sides.side.eq("away")].set_index(index)
    joined = home[["actual", "mean", "zero_probability", "alpha", "logp"]].join(
        away[["actual", "mean", "zero_probability", "alpha", "logp"]], lsuffix="_home", rsuffix="_away", validate="one_to_one"
    ).reset_index()
    joined["metric"] = METRIC
    joined["model"] = "hurdle_negative_binomial"
    joined["actual_home"] = joined.actual_home
    joined["actual_away"] = joined.actual_away
    joined["predicted_home"] = joined.mean_home
    joined["predicted_away"] = joined.mean_away
    joined["alpha_home"] = joined.alpha_home
    joined["alpha_away"] = joined.alpha_away
    joined["zero_inflation_home"] = joined.zero_probability_home
    joined["zero_inflation_away"] = joined.zero_probability_away
    joined["log_score"] = -(joined.logp_home + joined.logp_away) / 2.0
    joined["data_insufficient"] = False
    return joined[[
        "metric", "fold", "model", "fixture_id", "league_id", "league_name", "season_id", "actual_home", "actual_away",
        "predicted_home", "predicted_away", "alpha_home", "alpha_away", "zero_inflation_home", "zero_inflation_away",
        "log_score", "early_season", "low_history", "data_insufficient",
    ]]


def fit_candidates(rows: pd.DataFrame) -> pd.DataFrame:
    model_rows = rows.drop(columns=[
        "saves_home", "saves_away", "sot_home", "sot_away", "fouls_home", "fouls_away", "possession_home", "possession_away",
        "zero_zero", "single_side_zero", "other_football_signal", "zero_zero_unreliable",
    ], errors="ignore").sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)
    features, names, diagnostics = build_point_in_time_features(model_rows)
    direct, _ = count_predictions(METRIC, model_rows, features, names, diagnostics)
    direct = direct[direct.model.isin(DIRECT_MODELS)].copy()
    zinb = zinb_candidate(METRIC, model_rows, features, names, diagnostics)
    if zinb.empty:
        # With evidence-led 0-0 removal there may be no residual excess zero.
        # A ZINB with pi=0 is exactly its NB special case; retain that explicit
        # candidate rather than silently dropping it from the comparison.
        zinb = direct[direct.model.eq("team_negative_binomial")].copy()
        zinb["model"] = "zero_inflated_team_nb"
        zinb["zero_inflation_home"] = 0.0
        zinb["zero_inflation_away"] = 0.0
    hurdle = hurdle_fixture_rows(model_rows, features, names, diagnostics)
    candidates = pd.concat([direct, zinb, hurdle], ignore_index=True, sort=False)
    expected = set(model_rows[(model_rows.kickoff >= pd.Timestamp("2024-04-01T00:00:00Z")) & (model_rows.kickoff < pd.Timestamp("2026-09-08T00:00:00Z"))].fixture_id)
    for model, group in candidates.groupby("model"):
        if set(group.fixture_id) != expected or group.fixture_id.duplicated().any():
            raise RuntimeError(f"{model} does not cover the same OOF fixture set")
    return candidates


def descriptor(row: object) -> tuple[float, float, float, float, str]:
    if row.model == "zero_inflated_team_nb":
        return float(row.predicted_home), float(row.predicted_away), float(row.zero_inflation_home), float(row.zero_inflation_away), "zinb"
    if row.model == "hurdle_negative_binomial":
        return float(row.predicted_home), float(row.predicted_away), float(row.zero_inflation_home), float(row.zero_inflation_away), "hurdle"
    return float(row.predicted_home), float(row.predicted_away), 0.0, 0.0, "nb"


def effective_mean(mean: float, pi: float, family: str) -> float:
    return (1.0 - pi) * mean if family == "zinb" else mean


def side_variance(mean: float, alpha: float, pi: float, family: str) -> tuple[float, float]:
    if family == "zinb":
        variance = (1 - pi) * (mean + alpha * mean**2 + mean**2) - ((1 - pi) * mean) ** 2
        zero = pi + (1 - pi) * float(probability_zero(np.asarray([mean]), alpha)[0])
        return variance, zero
    if family == "hurdle":
        component = hurdle_component_mean(mean, pi, alpha)
        p0 = float(probability_zero(np.asarray([component]), alpha)[0])
        second = (1 - pi) * (component + alpha * component**2 + component**2) / max(1 - p0, 1e-12)
        return second - mean**2, pi
    return mean + alpha * mean**2, float(probability_zero(np.asarray([mean]), alpha)[0])


def side_distribution(predictions: pd.DataFrame) -> pd.DataFrame:
    records: list[dict[str, object]] = []
    for row in predictions.itertuples(index=False):
        home, away, pi_h, pi_a, family = descriptor(row)
        for side, actual, mean, alpha, pi in (("home", row.actual_home, home, row.alpha_home, pi_h), ("away", row.actual_away, away, row.alpha_away, pi_a)):
            effective = effective_mean(mean, pi, family)
            variance, zero = side_variance(mean, float(alpha), pi, family)
            records.append({"model": row.model, "fixture_id": row.fixture_id, "fold": row.fold, "league_id": row.league_id, "league_name": row.league_name, "season_id": row.season_id, "side": side, "actual": actual, "expected": effective, "predicted_variance": variance, "predicted_zero": zero, "early_season": row.early_season, "low_history": row.low_history})
    return pd.DataFrame(records)


def distribution_report(predictions: pd.DataFrame) -> pd.DataFrame:
    values = side_distribution(predictions)
    records: list[dict[str, object]] = []
    for model, group in values.groupby("model"):
        for scope, part in (("global", group), ("early_season", group[group.early_season]), ("low_history", group[group.low_history])):
            records.append({"model": model, "scope": scope, "sides": len(part), "observed_mean": part.actual.mean(), "predicted_mean": part.expected.mean(), "mean_gap": part.expected.mean() - part.actual.mean(), "observed_variance": part.actual.var(ddof=0), "predicted_variance": part.predicted_variance.mean(), "observed_zero_rate": (part.actual == 0).mean(), "predicted_zero_rate": part.predicted_zero.mean()})
    return pd.DataFrame(records)


def pmfs(maximum: int, row: object) -> tuple[np.ndarray, np.ndarray, float]:
    home, away, pi_h, pi_a, family = descriptor(row)
    expected = effective_mean(home, pi_h, family) + effective_mean(away, pi_a, family)
    if family == "zinb":
        return zinb_pmf(maximum, home, float(row.alpha_home), pi_h), zinb_pmf(maximum, away, float(row.alpha_away), pi_a), expected
    if family == "hurdle":
        return hurdle_pmf(maximum, home, float(row.alpha_home), pi_h), hurdle_pmf(maximum, away, float(row.alpha_away), pi_a), expected
    return nb_pmf(maximum, home, float(row.alpha_home)), nb_pmf(maximum, away, float(row.alpha_away)), expected


def product_predictions(predictions: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    baseline = predictions[predictions.model.eq("league_negative_binomial")].set_index(["fold", "fixture_id"])
    common_records: list[dict[str, object]] = []
    end_records: list[dict[str, object]] = []
    for row in predictions.itertuples(index=False):
        reference = baseline.loc[(row.fold, row.fixture_id)]
        bh, ba, bpi_h, bpi_a, bfamily = descriptor(reference)
        common_expected = effective_mean(bh, bpi_h, bfamily) + effective_mean(ba, bpi_a, bfamily)
        common_line = primary_product_line(common_expected)
        rh, ra, rpi_h, rpi_a, rfamily = descriptor(row)
        own_expected = effective_mean(rh, rpi_h, rfamily) + effective_mean(ra, rpi_a, rfamily)
        own_line = primary_product_line(own_expected)
        home, away, _ = pmfs(int(max(math.floor(common_line), math.floor(own_line))), row)
        for evaluation, line, target in (("common_line", common_line, common_records), ("end_to_end", own_line, end_records)):
            probability = total_over_probability(home, away, line)
            actual = float(row.actual_home + row.actual_away > line)
            target.append({"metric": "TACKLES_FT_MATCH_OU_DYNAMIC", "evaluation": evaluation, "model": row.model, "fold": row.fold, "fixture_id": row.fixture_id, "league_id": row.league_id, "league_name": row.league_name, "season_id": row.season_id, "line": line, "expected_total": own_expected, "actual_over": actual, "predicted_over": probability, "predicted_under": 1 - probability, "brier": (actual - probability) ** 2, "early_season": row.early_season, "low_history": row.low_history, "log_score": (actual - probability) ** 2})
    return pd.DataFrame(common_records), pd.DataFrame(end_records)


def product_report(predictions: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    summary: list[dict[str, object]] = []
    buckets: list[dict[str, object]] = []
    for model, group in predictions.groupby("model"):
        for scope, part in (("global", group), ("early_season", group[group.early_season]), ("low_history", group[group.low_history])):
            summary.append({"model": model, "scope": scope, "fixtures": len(part), "brier": part.brier.mean(), "predicted_over": part.predicted_over.mean(), "observed_over": part.actual_over.mean(), "calibration_gap": part.predicted_over.mean() - part.actual_over.mean()})
        q = min(10, int(group.predicted_over.nunique()))
        if q > 1:
            staged = group.copy(); staged["bucket"] = pd.qcut(staged.predicted_over, q=q, duplicates="drop")
            for bucket, part in staged.groupby("bucket", observed=True):
                buckets.append({"model": model, "bucket": str(bucket), "fixtures": len(part), "brier": part.brier.mean(), "predicted_over": part.predicted_over.mean(), "observed_over": part.actual_over.mean(), "calibration_gap": part.predicted_over.mean() - part.actual_over.mean()})
    league = predictions.groupby(["model", "league_id", "league_name", "season_id"], as_index=False).agg(fixtures=("fixture_id", "size"), brier=("brier", "mean"), predicted_over=("predicted_over", "mean"), observed_over=("actual_over", "mean"))
    league["calibration_gap"] = league.predicted_over - league.observed_over
    return pd.DataFrame(summary), pd.DataFrame(buckets), league


def run_condition(name: str, rows: pd.DataFrame) -> dict[str, pd.DataFrame]:
    predictions = fit_candidates(rows)
    common, end = product_predictions(predictions)
    count_summary = predictions.groupby("model", as_index=False).agg(fixtures=("fixture_id", "size"), folds=("fold", "nunique"), count_log_score=("log_score", "mean"))
    count_slices: list[dict[str, object]] = []
    for model, group in predictions.groupby("model"):
        for scope, part in (("global", group), ("early_season", group[group.early_season]), ("low_history", group[group.low_history])):
            count_slices.append({"model": model, "scope": scope, "fixtures": len(part), "count_log_score": part.log_score.mean()})
    common_summary, common_buckets, common_league = product_report(common)
    end_summary, end_buckets, end_league = product_report(end)
    return {"predictions": predictions.assign(condition=name), "count_summary": count_summary.assign(condition=name), "count_slices": pd.DataFrame(count_slices).assign(condition=name), "distribution": distribution_report(predictions).assign(condition=name), "paired_count": cluster_pairs(predictions).assign(condition=name), "common": common.assign(condition=name), "common_summary": common_summary.assign(condition=name), "common_buckets": common_buckets.assign(condition=name), "common_league": common_league.assign(condition=name), "paired_common": cluster_pairs(common).assign(condition=name), "end": end.assign(condition=name), "end_summary": end_summary.assign(condition=name), "end_buckets": end_buckets.assign(condition=name), "end_league": end_league.assign(condition=name)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", default="winalyze-research-only-pg")
    parser.add_argument("--output", default="research/compare_v2/phase_5_10_artifacts")
    args = parser.parse_args()
    frames, metadata = load(args.container)
    source = frames[METRIC]
    retained, removed, unreliable = product_universe(source, read_quality_context(args.container))
    keep_columns = source.columns.tolist()
    condition_a = retained[keep_columns].copy()
    condition_b = retained[~retained.fixture_id.isin(unreliable.fixture_id)][keep_columns].copy()
    if unreliable.empty or unreliable.single_side_zero.any() or not unreliable.zero_zero.all():
        raise RuntimeError("0-0 quality policy is not restricted to evidence-classified 0-0 rows")
    results = {"retain_zero_zero": run_condition("retain_zero_zero", condition_a), "high_confidence_exclude_unreliable_zero_zero": run_condition("high_confidence_exclude_unreliable_zero_zero", condition_b)}
    output = Path(args.output); output.mkdir(parents=True, exist_ok=True)
    removed.groupby(["league_id", "league_name"], as_index=False).agg(removed_fixtures=("fixture_id", "size"), seasons=("season_id", "nunique"), first_kickoff=("kickoff", "min"), last_kickoff=("kickoff", "max")).assign(product_reason=lambda x: x.league_id.map(EXCLUDED_LEAGUES)).to_csv(output / "product_universe_exclusions.csv", index=False)
    audit(retained).to_csv(output / "remaining_league_season_quality_audit.csv", index=False)
    retained.loc[retained.zero_zero, ["fixture_id", "kickoff", "league_id", "league_name", "season_id", "target_home", "target_away", "single_side_zero", "other_football_signal", "zero_zero_unreliable"]].to_csv(output / "zero_zero_quality_evidence.csv", index=False)
    retained.loc[retained.single_side_zero, ["fixture_id", "kickoff", "league_id", "league_name", "season_id", "target_home", "target_away", "other_football_signal"]].to_csv(output / "single_side_zero_retained_audit.csv", index=False)
    for name, rows in (("retain_zero_zero", condition_a), ("high_confidence_exclude_unreliable_zero_zero", condition_b)):
        rows[["fixture_id", "kickoff", "league_id", "league_name", "season_id", "target_home", "target_away", "raw_fixture_hash", "raw_statistic_hash", "raw_league_hash"]].to_csv(output / f"eligibility_{name}.csv", index=False)
        for artifact, frame in results[name].items():
            frame.to_csv(output / f"{name}_{artifact}.csv", index=False)
    old_path = Path("research/compare_v2/phase_5_8_artifacts/count_summary.csv")
    old = pd.read_csv(old_path) if old_path.is_file() else pd.DataFrame()
    comparison = []
    if not old.empty:
        old_zinb = old[(old.model == "zinb_standard") & (old.scope == "global")].iloc[0]
        for name, result in results.items():
            row = result["count_slices"][(result["count_slices"].model == "zero_inflated_team_nb") & (result["count_slices"].scope == "global")].iloc[0]
            comparison.append({"comparison": "old_universe_to_retain_zero_zero" if name == "retain_zero_zero" else "retain_zero_zero_to_high_confidence", "condition": name, "old_reference_log_score": float(old_zinb.score) if name == "retain_zero_zero" else float(results["retain_zero_zero"]["count_slices"].query("model == 'zero_inflated_team_nb' and scope == 'global'").iloc[0].count_log_score), "zinb_log_score": float(row.count_log_score)})
    pd.DataFrame(comparison).to_csv(output / "universe_and_zero_zero_effect.csv", index=False)
    manifest = {
        "research_only": True, "metric": METRIC, "product_decision_excluded_leagues": EXCLUDED_LEAGUES,
        "source_import_id": metadata["import_id"], "source_revision_set_hash": metadata["source_revision_set_hash"], "source_dataset_hash": metadata["runs"][METRIC]["dataset_hash"],
        "universe_a": {"policy": "retain every canonical eligible remaining 0-0", "rows": len(condition_a), "league_seasons": int(condition_a[["league_id", "season_id"]].drop_duplicates().shape[0]), "min_kickoff": condition_a.kickoff.min().isoformat(), "max_kickoff": condition_a.kickoff.max().isoformat(), "dataset_hash": eligibility_hash(condition_a, "retain_zero_zero", metadata)},
        "universe_b": {"policy": "exclude only 0-0 with independently positive fouls/SOT/saves", "rows": len(condition_b), "league_seasons": int(condition_b[["league_id", "season_id"]].drop_duplicates().shape[0]), "unreliable_zero_zero_excluded": len(unreliable), "dataset_hash": eligibility_hash(condition_b, "high_confidence_exclude_unreliable_zero_zero", metadata)},
        "raw_unchanged": True, "no_model_family_added": True, "line_contract": "max(0.5, floor(expected_total) + 0.5)",
        "prediction_hashes": {name: hashlib.sha256(value["predictions"].to_csv(index=False).encode()).hexdigest() for name, value in results.items()},
    }
    (output / "run_metadata.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(pd.concat([value["count_summary"] for value in results.values()], ignore_index=True).to_string(index=False))


if __name__ == "__main__":
    main()
