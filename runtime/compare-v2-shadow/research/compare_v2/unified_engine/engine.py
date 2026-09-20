"""Artifact-backed unified Compare V2 inference.

This package deliberately accepts only frozen OOF artifacts.  It is *not* a
trainer, an online model scorer, a Supabase client, or a legacy fallback.  A
fixture with no frozen artifact produces an explicit INSUFFICIENT_DATA result.
That preserves Phase 7's local/research-only scope while making the final
online-artifact/export requirement visible instead of silently fabricating it.
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Iterable

import numpy as np


ROOT = Path(__file__).resolve().parents[3]
ARTIFACTS = ROOT / "research" / "compare_v2"
CONTRACTS = ARTIFACTS / "phase_6_4_artifacts"
EXCLUDED_LEAGUES = frozenset({609, 27, 390, 486})
UNIVERSE_VERSION = "future_winalyze_v1"
FREEZE_BOUNDARY = "2026-09-08"
EPSILON = 1e-12

STAT_SELECTORS = {
    "shotsTotal": "SHOTS_FT",
    "shotsOnTarget": "SOT_FT",
    "fouls": "FOULS_FT",
    "tackles": "TACKLES_FT",
    "offsides": "OFFSIDES_FT",
    "corners": "CORNERS_FT",
    "yellowCards": "YELLOW_CARDS_FT",
    "redCards": "RED_CARDS_FT",
    "saves": "SAVES_FT",
    "possession": "POSSESSION_FT",
}

CLASSIC_SELECTORS = (
    "one_x_two", "double_chance", "dnb", "btts", "uo_match", "uo_team", "multigol_match", "multigol_team"
)
COMBO_SELECTORS = (
    "c01_1x2_uo", "c02_1x2_segna_goal", "c03_1x2_gng", "c04_1x2_multigol", "c05_uo1t_uo2t",
    "c06_gng_uo", "c07_gng1t_2t", "c08_dc_uo", "c09_dc_gng", "c10_dc_multigol", "c11_dc_in_uo",
    "c12_dc_inout_uo", "c13_dc_out_uo", "c14_1x2_uo_gng", "c15_partial_final_uo", "c16_uo_home_away",
    "c17_1x2_1t_dc_ft", "c18_dc_1t_1x2_ft", "c19_dc_1t_dc_ft", "c20_1t_1x2_gng", "c21_1t_1x2_uo", "c22_2t_1x2_uo",
)
CHANCE_SELECTORS = (
    "cc_goal_or_over", "cc_goal_or_under", "cc_nogoal_or_over", "cc_nogoal_or_under", "cc_1_or_goal",
    "cc_1_or_nogoal", "cc_1_or_over", "cc_1_or_under", "cc_x_or_goal", "cc_x_or_nogoal", "cc_x_or_over",
    "cc_x_or_under", "cc_2_or_goal", "cc_2_or_nogoal", "cc_2_or_over", "cc_2_or_under", "cc_1_1t_or_1_ft",
    "cc_x_1t_or_x_ft", "cc_2_1t_or_2_ft",
)
ALL_SELECTORS = tuple(STAT_SELECTORS) + CLASSIC_SELECTORS + COMBO_SELECTORS + CHANCE_SELECTORS
assert len(ALL_SELECTORS) == 59 and len(set(ALL_SELECTORS)) == 59


@dataclass(frozen=True)
class InferenceInput:
    fixture_id: int
    kickoff: str
    league_id: int
    season_id: int
    home_team_id: int
    away_team_id: int
    forecast_emitted_at: str
    feature_snapshot_id: str
    universe_version: str = UNIVERSE_VERSION


def _json_default(value: Any) -> Any:
    if isinstance(value, np.ndarray):
        return value.tolist()
    if isinstance(value, np.generic):
        return value.item()
    raise TypeError(f"not canonical-json serializable: {type(value)!r}")


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, allow_nan=False, default=_json_default)


def sha256_json(value: Any) -> str:
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", newline="", encoding="utf-8") as source:
        return list(csv.DictReader(source))


def select_csv_rows(path: Path, metric: str, model: str) -> list[dict[str, str]]:
    """Stream a large frozen OOF CSV instead of retaining unrelated models."""
    with path.open("r", newline="", encoding="utf-8") as source:
        return [row for row in csv.DictReader(source) if row.get("metric") == metric and row.get("model") == model]


def as_float(row: dict[str, str], key: str, default: float = 0.0) -> float:
    value = row.get(key)
    return default if value in (None, "") else float(value)


def normalize(values: np.ndarray) -> np.ndarray:
    values = np.maximum(np.asarray(values, dtype=float), 0.0)
    total = float(values.sum())
    if total <= 0:
        raise ValueError("distribution has no probability mass")
    return values / total


def poisson_pmf(mean: float, maximum: int) -> np.ndarray:
    mean = max(0.0, float(mean))
    terms = np.empty(maximum + 1, dtype=float)
    terms[0] = math.exp(-mean)
    for index in range(1, maximum + 1):
        terms[index] = terms[index - 1] * mean / index
    return normalize(terms)


def poisson_pmf_with_tail(mean: float, maximum: int) -> np.ndarray:
    """Frozen goal-run representation: bucket `maximum` includes its tail."""
    mean = max(0.0, float(mean))
    values = np.empty(maximum + 1, dtype=float)
    values[0] = math.exp(-mean)
    for index in range(1, maximum + 1):
        values[index] = values[index - 1] * mean / index
    values[-1] += max(0.0, 1.0 - float(values.sum()))
    return normalize(values)


def nb_pmf(mean: float, alpha: float, maximum: int) -> np.ndarray:
    """NB2 parameterisation used by the frozen count runners: Var=mu+alpha*mu²."""
    mean, alpha = max(0.0, float(mean)), max(0.0, float(alpha))
    if alpha <= EPSILON:
        return poisson_pmf(mean, maximum)
    size = 1.0 / alpha
    probability = size / (size + mean)
    values = np.empty(maximum + 1, dtype=float)
    values[0] = probability**size
    for count in range(1, maximum + 1):
        values[count] = values[count - 1] * ((count - 1 + size) / count) * (1 - probability)
    return normalize(values)


def convolve(left: np.ndarray, right: np.ndarray, maximum: int) -> np.ndarray:
    return normalize(np.convolve(left, right)[: maximum + 1])


def score_matrix(home: np.ndarray, away: np.ndarray) -> np.ndarray:
    return normalize(np.outer(home, away))


def score_summary(matrix: np.ndarray) -> dict[str, Any]:
    home = normalize(matrix.sum(axis=1))
    away = normalize(matrix.sum(axis=0))
    total = convolve(home, away, len(home) + len(away) - 2)
    home_win = float(np.tril(matrix, -1).sum())
    draw = float(np.trace(matrix))
    away_win = float(np.triu(matrix, 1).sum())
    btts_yes = float(matrix[1:, 1:].sum())
    return {
        "score_matrix": matrix,
        "home_pmf": home,
        "away_pmf": away,
        "total_pmf": total,
        "one_x_two": {"home": home_win, "draw": draw, "away": away_win},
        "btts": {"yes": btts_yes, "no": 1.0 - btts_yes},
    }


def ou(pmf: np.ndarray, line: float) -> dict[str, float]:
    over = float(pmf[int(math.floor(line)) + 1 :].sum())
    return {"over": over, "under": 1.0 - over}


def multigol(pmf: np.ndarray, range_id: str) -> float:
    lower, upper = (int(part) for part in range_id.split("-"))
    return float(pmf[lower : upper + 1].sum())


class FrozenArtifacts:
    """Read-only index of frozen OOF rows and Phase 6 contracts."""

    def __init__(self) -> None:
        self.line_contracts = json.loads((CONTRACTS / "line_contract_registry.json").read_text(encoding="utf-8"))
        self.benchmark_contracts = json.loads((CONTRACTS / "league_benchmark_contract_registry.json").read_text(encoding="utf-8"))
        self.combo_contracts = json.loads((CONTRACTS / "combo_dependency_registry.json").read_text(encoding="utf-8"))
        self.manifest = json.loads((CONTRACTS / "contract_manifest.json").read_text(encoding="utf-8"))
        self.ft = self._index(read_csv(ARTIFACTS / "phase_6_2_1r_artifacts" / "goal_ft_base_score_distribution_oof.csv"))
        ft_npz = np.load(ARTIFACTS / "phase_6_2_1r_artifacts" / "goal_ft_base_score_distribution_oof.npz")
        self._ft_score_matrices = ft_npz["score_matrix"]
        self._ft_index = {int(fixture_id): index for index, fixture_id in enumerate(ft_npz["fixture_id"])}
        one_h_rows = [row for row in read_csv(ARTIFACTS / "phase_6_1_1_artifacts" / "oof_predictions.csv") if row["model"] == "blend"]
        self.one_h = self._index(one_h_rows)
        self.stats = self._load_stat_rows()
        self.joint = self._load_joint_score_core_rows()
        incompatible = read_csv(ARTIFACTS / "phase_6_2r_artifacts" / "marginal_incompatible_fixtures.csv")
        self.incompatible_joint = {int(row["fixture_id"]) for row in incompatible}
        h2 = np.load(ARTIFACTS / "phase_6_2r_artifacts" / "h2_induced_distributions.npz")
        self._h2_score_matrices = h2["score_matrix"]
        self._h2_index = {int(fixture_id): index for index, fixture_id in enumerate(h2["fixture_id"])}

    def h2_summary(self, fixture_id: int) -> dict[str, Any] | None:
        index = self._h2_index.get(fixture_id)
        return None if index is None else score_summary(self._h2_score_matrices[index])

    def ft_summary(self, fixture_id: int) -> dict[str, Any] | None:
        index = self._ft_index.get(fixture_id)
        return None if index is None else score_summary(self._ft_score_matrices[index])

    @staticmethod
    def _index(rows: Iterable[dict[str, str]]) -> dict[int, dict[str, str]]:
        indexed: dict[int, dict[str, str]] = {}
        for row in rows:
            fixture_id = int(row["fixture_id"])
            if fixture_id in indexed:
                raise ValueError(f"duplicate frozen row for fixture {fixture_id}")
            indexed[fixture_id] = row
        return indexed

    @staticmethod
    def _load_joint_score_core_rows() -> dict[int, dict[str, str]]:
        """Keep only validated score-core temporal probabilities.

        The full Phase 6.2R CSV has several hundred research-only columns per
        fixture. Loading policy-blocked outcome surfaces into every local
        inference process would turn an artifact adapter into a multi-GB cache.
        The blocked selectors are still computed from their frozen raw score
        cores, while only c05/c07/c22 consume the certified joint fields.
        """
        path = ARTIFACTS / "phase_6_2r_artifacts" / "temporal_maxent_combo_oof.csv"
        with path.open("r", newline="", encoding="utf-8") as source:
            reader = csv.DictReader(source)
            columns = [name for name in (reader.fieldnames or []) if name == "fixture_id" or name.startswith(("pdep_c05_", "pdep_c07_", "pdep_c22_"))]
            rows = ({name: row[name] for name in columns} for row in reader)
            return FrozenArtifacts._index(rows)

    def _select(self, file: Path, metric: str, models: set[str]) -> dict[int, dict[str, str]]:
        rows = [row for row in read_csv(file) if row["metric"] == metric and row["model"] in models]
        # Multiple finalists intentionally remain multiple records under one fixture.
        return self._index(rows) if len(models) == 1 else {}

    def _load_stat_rows(self) -> dict[str, dict[str, dict[int, dict[str, str]]]]:
        result: dict[str, dict[str, dict[int, dict[str, str]]]] = {}
        sources = [
            (ARTIFACTS / "phase_3_artifacts" / "walk_forward_predictions.csv", {
                "SHOTS_FT": ["team_negative_binomial"], "SOT_FT": ["team_negative_binomial"], "CORNERS_FT": ["team_negative_binomial"],
            }),
            (ARTIFACTS / "phase_4_artifacts" / "walk_forward_predictions.csv", {
                "FOULS_FT": ["team_negative_binomial"], "YELLOW_CARDS_FT": ["team_poisson", "team_negative_binomial"], "POSSESSION_FT": ["ablation_no_interactions"],
            }),
            (ARTIFACTS / "phase_5_artifacts" / "walk_forward_predictions.csv", {
                "SAVES_FT": ["team_negative_binomial"], "OFFSIDES_FT": ["team_negative_binomial"], "RED_CARDS_FT": ["team_poisson", "team_negative_binomial"],
            }),
            # Phase 5.10 is the frozen future-universe high-confidence OOF
            # artifact with the per-side NB parameters. Phase 5.12 audited a
            # gated alternative but did not supersede the final Team NB choice.
            (ARTIFACTS / "phase_5_10_artifacts" / "high_confidence_exclude_unreliable_zero_zero_predictions.csv", {"TACKLES_FT": ["team_negative_binomial"]}),
        ]
        for path, selected in sources:
            for metric, models in selected.items():
                model_rows: dict[str, dict[int, dict[str, str]]] = {}
                for model in models:
                    rows = select_csv_rows(path, metric, model)
                    model_rows[model] = self._index(rows)
                result[metric] = model_rows
        return result


class BenchmarkEngine:
    """Pure sports-time descriptive benchmark; caller supplies raw eligible observations."""

    @staticmethod
    def derive(family: str, target: InferenceInput, observations: Iterable[dict[str, Any]]) -> dict[str, Any]:
        chronological = [
            item for item in observations
            if item["league_id"] not in EXCLUDED_LEAGUES and item["kickoff"] < target.kickoff
        ]
        valid = [
            item for item in chronological if item.get("eligible", True)
        ]
        same_league_season = [x for x in valid if x["league_id"] == target.league_id and x["season_id"] == target.season_id]
        all_historical_by_season: dict[int, list[dict[str, Any]]] = {}
        for item in chronological:
            if item["league_id"] == target.league_id and item["season_id"] != target.season_id:
                all_historical_by_season.setdefault(int(item["season_id"]), []).append(item)

        # Season identifiers are provider keys, not a chronological contract.  The
        # immediately preceding season is therefore identified by its latest
        # eligible kickoff, never by max(season_id).  This implements the Phase
        # 6.4 fallback order without admitting same-kickoff observations.
        chronological_historical_seasons = sorted(
            all_historical_by_season.items(),
            key=lambda pair: max(x["kickoff"] for x in pair[1]),
            reverse=True,
        )
        previous_season_id = chronological_historical_seasons[0][0] if chronological_historical_seasons else None
        previous_same_league = [
            item for item in valid
            if item["league_id"] == target.league_id and previous_season_id is not None and int(item["season_id"]) == previous_season_id
        ]

        # This third tier is only reached if a prior season is unavailable.  It
        # remains explicit for a deterministic, auditable contract and gives more
        # recent seasons greater weight without changing any predictive engine.
        eligible_historical_by_season: dict[int, list[dict[str, Any]]] = {}
        for item in valid:
            if item["league_id"] == target.league_id and item["season_id"] != target.season_id and int(item["season_id"]) != previous_season_id:
                eligible_historical_by_season.setdefault(int(item["season_id"]), []).append(item)
        historical_seasons = sorted(
            eligible_historical_by_season.items(),
            key=lambda pair: max(x["kickoff"] for x in pair[1]),
            reverse=True,
        )
        recency_weighted_history = [
            (item, 1.0 / (rank + 1.0))
            for rank, (_season_id, season_rows) in enumerate(historical_seasons)
            for item in season_rows
        ]
        global_values = valid
        source_level, source = (
            ("current_league_season", same_league_season) if same_league_season else
            ("previous_same_league_season", previous_same_league) if previous_same_league else
            ("recency_decayed_same_league_history", recency_weighted_history) if recency_weighted_history else
            ("future_universe_global", global_values)
        )
        if not source:
            return {"status": "INSUFFICIENT_DATA", "family": family, "source_level": None, "provenance": {"source_fixture_ids": []}}
        weighted = source_level == "recency_decayed_same_league_history"
        if weighted:
            total_weight = sum(weight for _item, weight in source)
            home = sum(float(item["home"]) * weight for item, weight in source) / total_weight
            away = sum(float(item["away"]) * weight for item, weight in source) / total_weight
            source_rows = [item for item, _weight in source]
        else:
            home = sum(float(x["home"]) for x in source) / len(source)
            away = sum(float(x["away"]) for x in source) / len(source)
            source_rows = source
        if family == "POSSESSION_FT":
            home, away = home, 100.0 - home
        values = {"home": home, "away": away, "match_total": home + away}
        source_fixture_ids = sorted(int(x["fixture_id"]) for x in source_rows)
        provenance = {"source_fixture_set_hash": sha256_json(source_fixture_ids), "source_level": source_level, "source_count": len(source_rows), "cutoff": target.kickoff}
        return {"status": "COMPUTED", "family": family, "value": values, "provenance": provenance}


class CompareV2Engine:
    def __init__(self) -> None:
        self.artifacts = FrozenArtifacts()

    def registry(self) -> dict[str, dict[str, Any]]:
        registry: dict[str, dict[str, Any]] = {}
        for selector, metric in STAT_SELECTORS.items():
            if metric == "TACKLES_FT":
                state, dependencies = "READY", ["TACKLES_LEAGUE_SEASON_DRIFT_MONITOR"]
            elif metric in {"YELLOW_CARDS_FT", "RED_CARDS_FT"}:
                state, dependencies = "POLICY_BLOCKED", ["MULTIPLE_FINALISTS"]
            elif metric == "POSSESSION_FT":
                state, dependencies = "READY", []
            else:
                state, dependencies = "LINE_HOLDOUT_REQUIRED", ["DYNAMIC_LINE_FUTURE_HOLDOUT"]
            family_id = metric.removesuffix("_FT").lower()
            engine_id = "team_logit_share_without_interactions" if metric == "POSSESSION_FT" else (
                "multiple_finalists" if metric in {"YELLOW_CARDS_FT", "RED_CARDS_FT"} else "team_negative_binomial"
            )
            registry[selector] = {
                "family": metric,
                "period": "FT",
                "scope": "match",
                "engine_id": engine_id,
                "derivation_id": f"v2/{selector}",
                "line_contract_id": "possession_ou_none_v1" if metric == "POSSESSION_FT" else f"{family_id}_ft_dynamic_half_line_v1",
                "benchmark_contract_id": f"league_{family_id}_pit_v1",
                "runtime_state": state,
                "dependencies": dependencies,
            }
        for selector in CLASSIC_SELECTORS:
            blocked = selector in {"one_x_two", "double_chance", "dnb"}
            line_contract = {
                "uo_match": "goal_ft_match_static_v1",
                "uo_team": "goal_ft_team_static_v1",
                "multigol_match": "multigol_score_range_v1",
                "multigol_team": "multigol_score_range_v1",
            }.get(selector)
            registry[selector] = {
                "family": "GOALS",
                "period": "FT",
                "scope": "match",
                "engine_id": "goal_ft_base_score_distribution_shared_poisson_core",
                "derivation_id": f"v2/{selector}",
                "line_contract_id": line_contract,
                "benchmark_contract_id": None,
                "runtime_state": "POLICY_BLOCKED" if blocked else "READY",
                "dependencies": ["GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED"] if blocked else [],
            }
        blocked_combo = set(self.artifacts.combo_contracts["RESEARCH_VALIDATED_BUT_1X2_POLICY_BLOCKED"])
        for selector in COMBO_SELECTORS + CHANCE_SELECTORS:
            blocked = selector in blocked_combo
            joint = selector in {"c05_uo1t_uo2t", "c07_gng1t_2t", "c22_2t_1x2_uo"} or selector.startswith("cc_") and selector.endswith("_ft")
            registry[selector] = {
                "family": "GOAL_COMBO",
                "period": "TEMPORAL" if joint else "FT",
                "scope": "match",
                "engine_id": "temporal_maxent_coupling" if joint else "frozen_goal_score_core_derivation",
                "derivation_id": f"v2/{selector}",
                "line_contract_id": "goal_2h_combo_static_v1" if selector in {"c05_uo1t_uo2t", "c22_2t_1x2_uo"} else None,
                "benchmark_contract_id": None,
                "runtime_state": "POLICY_BLOCKED" if blocked else "READY",
                "dependencies": ["GOAL_1H_1X2_PRODUCT_POLICY=UNRESOLVED", "GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED"] if blocked else [],
            }
        assert set(registry) == set(ALL_SELECTORS)
        return registry

    def _goal_ft(self, fixture_id: int) -> dict[str, Any] | None:
        row = self.artifacts.ft.get(fixture_id)
        if not row:
            return None
        return self.artifacts.ft_summary(fixture_id)

    def _goal_1h(self, fixture_id: int) -> dict[str, Any] | None:
        row = self.artifacts.one_h.get(fixture_id)
        if not row:
            return None
        matrix = score_matrix(poisson_pmf_with_tail(as_float(row, "mean_h"), 12), poisson_pmf_with_tail(as_float(row, "mean_a"), 12))
        return score_summary(matrix)

    @staticmethod
    def _public_score(summary: dict[str, Any], lines: Iterable[float]) -> dict[str, Any]:
        return {
            "one_x_two_raw_generative": summary["one_x_two"],
            "btts": summary["btts"],
            "goal_ou": {str(line): ou(summary["total_pmf"], line) for line in lines},
            "home_team_goal_ou": {str(line): ou(summary["home_pmf"], line) for line in lines},
            "away_team_goal_ou": {str(line): ou(summary["away_pmf"], line) for line in lines},
        }

    def _stat_output(self, metric: str, fixture_id: int) -> dict[str, Any]:
        models = self.artifacts.stats.get(metric, {})
        if not models:
            return {"computation_status": "INSUFFICIENT_DATA", "value": None, "candidates": []}
        candidates = []
        for model, rows in models.items():
            row = rows.get(fixture_id)
            if not row:
                continue
            if metric == "POSSESSION_FT":
                home = as_float(row, "predicted_home")
                candidates.append({"engine_id": "team_logit_share_without_interactions", "model_version": "phase_4_frozen", "value": {"home": home, "away": 100.0 - home}})
                continue
            maximum = 80 if metric == "TACKLES_FT" else 60
            home = nb_pmf(as_float(row, "predicted_home"), as_float(row, "alpha_home"), maximum)
            away = nb_pmf(as_float(row, "predicted_away"), as_float(row, "alpha_away"), maximum)
            summary = score_summary(score_matrix(home, away))
            expected = float(np.dot(np.arange(len(summary["total_pmf"])), summary["total_pmf"]))
            line = max(0.5, math.floor(expected) + 0.5)
            candidates.append({"engine_id": model, "model_version": "frozen_oof", "expected": {"home": as_float(row, "predicted_home"), "away": as_float(row, "predicted_away"), "total": expected}, "distribution": {"home_pmf": summary["home_pmf"], "away_pmf": summary["away_pmf"], "total_pmf": summary["total_pmf"]}, "dynamic_line": line, "over_under": ou(summary["total_pmf"], line)})
        if not candidates:
            return {"computation_status": "INSUFFICIENT_DATA", "value": None, "candidates": []}
        return {"computation_status": "COMPUTED", "value": candidates[0]["value"] if metric == "POSSESSION_FT" else candidates[0]["expected"], "candidates": candidates}

    @staticmethod
    def _research_combo_surface(selector: str, ft: dict[str, Any], one_h: dict[str, Any] | None, h2: dict[str, Any] | None, joint_row: dict[str, str] | None) -> dict[str, Any]:
        # A joint OOF row is the authoritative source for Phase 6.2R temporal
        # outcomes. Other score-only selectors are direct sums of frozen PMFs.
        if joint_row:
            prefix = f"pdep_{selector.replace('_uo1t_uo2t', '')}"  # only a hint; generic extraction below
            values = {key[5:]: float(value) for key, value in joint_row.items() if key.startswith("pdep_") and value not in ("", None) and (key.startswith(f"pdep_{selector.split('_')[0]}") or key.startswith("pdep_cc_") and selector.startswith("cc_"))}
            if values:
                return {"joint_artifact": True, "outcome_probabilities": values}
        if selector in {"c06_gng_uo", "cc_goal_or_over", "cc_goal_or_under", "cc_nogoal_or_over", "cc_nogoal_or_under"}:
            return {"joint_artifact": False, "btts": ft["btts"], "goal_ou": {"2.5": ou(ft["total_pmf"], 2.5)}}
        if selector == "c16_uo_home_away":
            return {"joint_artifact": False, "home_goal_ou": {"0.5": ou(ft["home_pmf"], .5), "1.5": ou(ft["home_pmf"], 1.5)}, "away_goal_ou": {"0.5": ou(ft["away_pmf"], .5), "1.5": ou(ft["away_pmf"], 1.5)}}
        if selector in {"c20_1t_1x2_gng", "c21_1t_1x2_uo"} and one_h:
            return {"joint_artifact": False, "one_x_two_raw_generative": one_h["one_x_two"], "btts": one_h["btts"], "goal_ou": {"0.5": ou(one_h["total_pmf"], .5), "1.5": ou(one_h["total_pmf"], 1.5), "2.5": ou(one_h["total_pmf"], 2.5)}}
        if selector == "c22_2t_1x2_uo" and h2:
            return {"joint_artifact": False, "one_x_two_h2": h2["one_x_two"], "goal_ou_h2": {str(x): ou(h2["total_pmf"], x) for x in (.5, 1.5, 2.5)}}
        return {"joint_artifact": False, "one_x_two_raw_generative_ft": ft["one_x_two"], "btts_ft": ft["btts"], "goal_ou_ft": {"2.5": ou(ft["total_pmf"], 2.5)}}

    def infer(self, input_value: InferenceInput, benchmark_observations: dict[str, list[dict[str, Any]]] | None = None) -> dict[str, Any]:
        if input_value.universe_version != UNIVERSE_VERSION:
            raise ValueError(f"unsupported universe version: {input_value.universe_version}")
        if not isinstance(input_value.feature_snapshot_id, str) or not input_value.feature_snapshot_id.strip():
            return self._input_insufficient(input_value, "FEATURE_SNAPSHOT_REQUIRED")
        if input_value.league_id in EXCLUDED_LEAGUES:
            return self._unsupported(input_value)
        ft, one_h = self._goal_ft(input_value.fixture_id), self._goal_1h(input_value.fixture_id)
        h2, joint_row = self.artifacts.h2_summary(input_value.fixture_id), self.artifacts.joint.get(input_value.fixture_id)
        coupling_infeasible = input_value.fixture_id in self.artifacts.incompatible_joint
        registry = self.registry()
        results: list[dict[str, Any]] = []
        for selector in ALL_SELECTORS:
            entry = registry[selector]
            result = self._selector(input_value, selector, entry, ft, one_h, h2, joint_row, coupling_infeasible, benchmark_observations or {})
            results.append(result)
        payload = {
            "fixture_id": input_value.fixture_id, "universe_version": UNIVERSE_VERSION, "forecast_emitted_at": input_value.forecast_emitted_at,
            "feature_snapshot_id": input_value.feature_snapshot_id, "freeze_boundary": FREEZE_BOUNDARY,
            "engine_kind": "artifact_backed_research_only", "selectors": results,
            "provenance": {"contract_manifest_hash": sha256_json(self.artifacts.manifest), "input_hash": sha256_json(asdict(input_value))},
        }
        payload["provenance_hash"] = sha256_json(payload)
        return payload

    def _input_insufficient(self, input_value: InferenceInput, reason: str) -> dict[str, Any]:
        """Classify an incomplete inference request without synthesising a score.

        The artifact-backed engine cannot inspect a snapshot itself, but an empty
        reference is an invalid point-in-time contract and must never silently
        become a calculation from a different feature state.
        """
        outputs = [
            self._base_output(input_value, selector, self.registry()[selector], None, "INSUFFICIENT_DATA", "INSUFFICIENT_DATA")
            for selector in ALL_SELECTORS
        ]
        payload = {
            "fixture_id": input_value.fixture_id,
            "universe_version": input_value.universe_version,
            "engine_kind": "artifact_backed_research_only",
            "input_status": reason,
            "selectors": outputs,
        }
        payload["provenance_hash"] = sha256_json(payload)
        return payload

    def _unsupported(self, input_value: InferenceInput) -> dict[str, Any]:
        outputs = [self._base_output(input_value, selector, {"family": "UNSUPPORTED", "period": None, "scope": None, "runtime_state": "UNSUPPORTED_UNIVERSE", "dependencies": []}, None, "UNSUPPORTED_PRODUCT_UNIVERSE", "UNSUPPORTED_PRODUCT_UNIVERSE") for selector in ALL_SELECTORS]
        payload = {"fixture_id": input_value.fixture_id, "universe_version": UNIVERSE_VERSION, "engine_kind": "artifact_backed_research_only", "selectors": outputs}
        payload["provenance_hash"] = sha256_json(payload)
        return payload

    def _base_output(self, input_value: InferenceInput, selector: str, entry: dict[str, Any], value: Any, computation: str, product: str) -> dict[str, Any]:
        output = {
            "fixture_id": input_value.fixture_id, "selector_id": selector, "family": entry["family"], "period": entry["period"], "scope": entry["scope"],
            "value": value, "line": None, "benchmark": None, "engine_id": entry.get("engine_id"), "engine_version": "frozen_artifact", "derivation_id": entry.get("derivation_id", f"v2/{selector}"),
            "line_contract_id": entry.get("line_contract_id"), "benchmark_contract_id": entry.get("benchmark_contract_id"), "computation_status": computation, "product_status": product,
            "policy_dependencies": entry["dependencies"], "feature_snapshot_id": input_value.feature_snapshot_id, "universe_version": UNIVERSE_VERSION,
            "forecast_emitted_at": input_value.forecast_emitted_at,
        }
        output["provenance_hash"] = sha256_json(output)
        return output

    def _selector(self, input_value: InferenceInput, selector: str, entry: dict[str, Any], ft: dict[str, Any] | None, one_h: dict[str, Any] | None, h2: dict[str, Any] | None, joint_row: dict[str, str] | None, coupling_infeasible: bool, benchmark_observations: dict[str, list[dict[str, Any]]]) -> dict[str, Any]:
        if selector in STAT_SELECTORS:
            metric = STAT_SELECTORS[selector]
            computed = self._stat_output(metric, input_value.fixture_id)
            product = entry["runtime_state"]
            if computed["computation_status"] != "COMPUTED":
                product = "INSUFFICIENT_DATA"
            output = self._base_output(input_value, selector, entry, computed["value"], computed["computation_status"], product)
            output["candidates"] = computed["candidates"]
            output["engine_id"] = [candidate["engine_id"] for candidate in computed["candidates"]]
            output["line"] = computed["candidates"][0].get("dynamic_line") if computed["candidates"] else None
            output["benchmark"] = BenchmarkEngine.derive(metric, input_value, benchmark_observations.get(metric, []))
            output["benchmark_contract_id"] = f"league_{metric.removesuffix('_FT').lower()}_pit_v1"
            output["line_contract_id"] = f"{metric.removesuffix('_FT').lower()}_ft_dynamic_half_line_v1" if metric != "POSSESSION_FT" else "possession_ou_none_v1"
            if metric in {"YELLOW_CARDS_FT", "RED_CARDS_FT"}:
                output["status"] = "MULTIPLE_FINALISTS"
            output["provenance_hash"] = sha256_json({k: v for k, v in output.items() if k != "provenance_hash"})
            return output
        if not ft:
            return self._base_output(input_value, selector, entry, None, "INSUFFICIENT_DATA", "INSUFFICIENT_DATA")
        if selector in CLASSIC_SELECTORS:
            return self._classic(input_value, selector, entry, ft, one_h)
        if coupling_infeasible and selector in {"c05_uo1t_uo2t", "c07_gng1t_2t", "c11_dc_in_uo", "c12_dc_inout_uo", "c13_dc_out_uo", "c15_partial_final_uo", "c17_1x2_1t_dc_ft", "c18_dc_1t_1x2_ft", "c19_dc_1t_dc_ft", "c22_2t_1x2_uo", "cc_1_1t_or_1_ft", "cc_x_1t_or_x_ft", "cc_2_1t_or_2_ft"}:
            return self._base_output(input_value, selector, entry, None, "MARGINAL_COUPLING_INFEASIBLE", "COUPLING_INFEASIBLE")
        value = self._research_combo_surface(selector, ft, one_h, h2, joint_row)
        return self._base_output(input_value, selector, entry, value, "COMPUTED", entry["runtime_state"])

    def _classic(self, input_value: InferenceInput, selector: str, entry: dict[str, Any], ft: dict[str, Any], one_h: dict[str, Any] | None) -> dict[str, Any]:
        if selector == "one_x_two":
            return self._base_output(input_value, selector, entry, ft["one_x_two"], "COMPUTED", "POLICY_BLOCKED")
        if selector == "double_chance":
            h, d, a = ft["one_x_two"].values()
            return self._base_output(input_value, selector, entry, {"1X": h + d, "12": h + a, "X2": d + a}, "COMPUTED", "POLICY_BLOCKED")
        if selector == "dnb":
            h, d, a = ft["one_x_two"].values()
            return self._base_output(input_value, selector, entry, {"home_win": h, "draw_push": d, "away_win": a}, "COMPUTED", "POLICY_BLOCKED")
        if selector == "btts":
            return self._base_output(input_value, selector, entry, ft["btts"], "COMPUTED", "READY")
        if selector == "uo_match":
            return self._base_output(input_value, selector, entry, {str(x): ou(ft["total_pmf"], x) for x in (.5, 1.5, 2.5, 3.5, 4.5)}, "COMPUTED", "READY")
        if selector == "uo_team":
            return self._base_output(input_value, selector, entry, {"home": {str(x): ou(ft["home_pmf"], x) for x in (.5, 1.5, 2.5, 3.5, 4.5)}, "away": {str(x): ou(ft["away_pmf"], x) for x in (.5, 1.5, 2.5, 3.5, 4.5)}}, "COMPUTED", "READY")
        ranges = ("1-2", "1-3", "1-4", "1-5", "1-6", "2-3", "2-4", "2-5", "2-6", "3-4", "3-5", "3-6", "4-6", "5-6")
        if selector == "multigol_match":
            return self._base_output(input_value, selector, entry, {name: multigol(ft["total_pmf"], name) for name in ranges}, "COMPUTED", "READY")
        return self._base_output(input_value, selector, entry, {"home": {name: multigol(ft["home_pmf"], name) for name in ranges}, "away": {name: multigol(ft["away_pmf"], name) for name in ranges}}, "COMPUTED", "READY")
