"""Local 59-selector Compare V2 runtime backed only by compact packages.

This deliberately keeps research outputs visible with their product policy
status.  It does not read frozen OOF predictions or invoke legacy formulas.
"""
from __future__ import annotations

import hashlib
import json
import math
from typing import Any

import numpy as np
import pandas as pd

from offline_point_in_time_scorer import InsufficientDataError, SportsTimeScorer, apply_tackles_quality_policy
from parametric_joint_temporal import couple as temporal_maxent_couple


EXCLUDED_LEAGUES = frozenset({609, 27, 390, 486})
STAT_SELECTORS = {
    "shotsTotal": "SHOTS_FT", "shotsOnTarget": "SOT_FT", "fouls": "FOULS_FT", "tackles": "TACKLES_FT",
    "offsides": "OFFSIDES_FT", "corners": "CORNERS_FT", "yellowCards": "YELLOW_CARDS_FT",
    "redCards": "RED_CARDS_FT", "saves": "SAVES_FT", "possession": "POSSESSION_FT",
}
CLASSIC_SELECTORS = ("one_x_two", "double_chance", "dnb", "btts", "uo_match", "uo_team", "multigol_match", "multigol_team")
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


def _json_default(value: Any) -> Any:
    if isinstance(value, np.ndarray): return value.tolist()
    if isinstance(value, np.generic): return value.item()
    raise TypeError(type(value).__name__)


def canonical_hash(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":"), default=_json_default).encode()).hexdigest()


def ou(pmf: np.ndarray, line: float) -> dict[str, float]:
    over = float(np.asarray(pmf)[int(math.floor(line)) + 1 :].sum())
    return {"over": over, "under": 1.0 - over}


def multigol(pmf: np.ndarray, value: str) -> float:
    lower, upper = (int(item) for item in value.split("-"))
    return float(np.asarray(pmf)[lower : upper + 1].sum())


def _status_for_stat(metric: str) -> tuple[str, list[str]]:
    if metric == "TACKLES_FT": return "READY", ["TACKLES_LEAGUE_SEASON_DRIFT_MONITOR"]
    if metric in {"YELLOW_CARDS_FT", "RED_CARDS_FT"}: return "POLICY_BLOCKED", ["MULTIPLE_FINALISTS"]
    if metric == "POSSESSION_FT": return "READY", []
    return "LINE_HOLDOUT_REQUIRED", ["DYNAMIC_LINE_FUTURE_HOLDOUT"]


def registry() -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for selector, family in STAT_SELECTORS.items():
        state, dependencies = _status_for_stat(family)
        result[selector] = {"family":family,"period":"FT","scope":"match","engine_id":"multiple_finalists" if family in {"YELLOW_CARDS_FT","RED_CARDS_FT"} else ("team_logit_share_without_interactions" if family == "POSSESSION_FT" else "team_negative_binomial"),"derivation_id":f"v2/{selector}","line_contract_id":None if family == "POSSESSION_FT" else f"{family.removesuffix('_FT').lower()}_ft_dynamic_half_line_v1","benchmark_contract_id":f"league_{family.removesuffix('_FT').lower()}_pit_v1","runtime_state":state,"dependencies":dependencies}
    for selector in CLASSIC_SELECTORS:
        blocked = selector in {"one_x_two","double_chance","dnb"}
        result[selector] = {"family":"GOALS","period":"FT","scope":"match","engine_id":"goal_ft_base_score_distribution_shared_poisson_core","derivation_id":f"v2/{selector}","line_contract_id":None,"benchmark_contract_id":None,"runtime_state":"POLICY_BLOCKED" if blocked else "READY","dependencies":["GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED"] if blocked else []}
    policy_blocked = {"c01_1x2_uo","c02_1x2_segna_goal","c03_1x2_gng","c04_1x2_multigol","c08_dc_uo","c09_dc_gng","c10_dc_multigol","c11_dc_in_uo","c12_dc_inout_uo","c13_dc_out_uo","c14_1x2_uo_gng","c15_partial_final_uo","c17_1x2_1t_dc_ft","c18_dc_1t_1x2_ft","c19_dc_1t_dc_ft","c20_1t_1x2_gng","c21_1t_1x2_uo","cc_1_or_goal","cc_1_or_nogoal","cc_1_or_over","cc_1_or_under","cc_x_or_goal","cc_x_or_nogoal","cc_x_or_over","cc_x_or_under","cc_2_or_goal","cc_2_or_nogoal","cc_2_or_over","cc_2_or_under","cc_1_1t_or_1_ft","cc_x_1t_or_x_ft","cc_2_1t_or_2_ft"}
    for selector in COMBO_SELECTORS + CHANCE_SELECTORS:
        blocked = selector in policy_blocked
        result[selector] = {"family":"GOAL_COMBO","period":"TEMPORAL" if selector in {"c05_uo1t_uo2t","c07_gng1t_2t","c22_2t_1x2_uo"} else "FT","scope":"match","engine_id":"temporal_maxent_coupling" if selector in {"c05_uo1t_uo2t","c07_gng1t_2t","c22_2t_1x2_uo"} else "frozen_goal_score_core_derivation","derivation_id":f"v2/{selector}","line_contract_id":None,"benchmark_contract_id":None,"runtime_state":"POLICY_BLOCKED" if blocked else "READY","dependencies":["GOAL_1H_1X2_PRODUCT_POLICY=UNRESOLVED","GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED"] if blocked else []}
    assert set(result) == set(ALL_SELECTORS)
    return result


PACKAGE_IDS = {
    "SHOTS_FT":["shots_ft_nb_deployment_v1"], "SOT_FT":["sot_ft_nb_deployment_v1"], "CORNERS_FT":["corners_ft_nb_deployment_v1"],
    "FOULS_FT":["fouls_ft_nb_deployment_v1"], "SAVES_FT":["saves_ft_nb_deployment_v1"], "TACKLES_FT":["tackles_ft_nb_deployment_v1"],
    "OFFSIDES_FT":["offsides_ft_nb_deployment_v1"], "YELLOW_CARDS_FT":["yellow_cards_ft_poisson_deployment_v1","yellow_cards_ft_nb_deployment_v1"],
    "RED_CARDS_FT":["red_cards_ft_poisson_deployment_v1","red_cards_ft_nb_deployment_v1"],
}


class ParametricCompareV2:
    """Runtime flow: raw PIT history -> packages -> derivations -> 59 selectors."""
    def __init__(self, scorer: SportsTimeScorer | None = None, audit_provenance: bool = False) -> None:
        self.scorer = scorer or SportsTimeScorer(audit_provenance=audit_provenance)
        self.audit_provenance = bool(audit_provenance or self.scorer.audit_provenance)
        self.registry = registry()

    @staticmethod
    def _benchmark(metric: str, history: pd.DataFrame, target: dict[str, Any], audit_provenance: bool = False, audit_sink: SportsTimeScorer | None = None) -> dict[str, Any]:
        rows = history[(pd.to_datetime(history.kickoff, utc=True) < pd.Timestamp(target["kickoff"], tz="UTC")) & ~history.league_id.isin(EXCLUDED_LEAGUES)].copy()
        if metric == "TACKLES_FT":
            rows = apply_tackles_quality_policy(rows)
        if rows.empty: return {"status":"INSUFFICIENT_DATA","provenance":{"source_fixture_ids":[]}}
        current = rows[(rows.league_id == target["league_id"]) & (rows.season_id == target["season_id"])]
        same_league = rows[rows.league_id == target["league_id"]]
        previous_season = target.get("previous_season_id")
        if previous_season is None and not same_league.empty:
            seasons = same_league.groupby("season_id").kickoff.max().sort_values(ascending=False)
            if len(seasons): previous_season = int(seasons.index[0])
        previous = same_league[same_league.season_id.eq(previous_season)] if previous_season is not None else same_league.iloc[0:0]
        historical = same_league[~same_league.season_id.eq(previous_season)] if previous_season is not None else same_league
        if not current.empty:
            source_level, source, weights = "current_league_season", current, None
        elif not previous.empty:
            source_level, source, weights = "previous_same_league_season", previous, None
        elif not historical.empty:
            ordered = historical.groupby("season_id").kickoff.max().sort_values(ascending=False)
            rank = {int(season_id): index + 1.0 for index, season_id in enumerate(ordered.index)}
            source_level, source = "recency_decayed_same_league_history", historical
            weights = source.season_id.map(lambda season_id: 1.0 / rank[int(season_id)]).to_numpy(float)
        else:
            source_level, source, weights = "future_universe_global", rows, None
        if len(source) == 0: return {"status":"INSUFFICIENT_DATA","provenance":{"source_fixture_ids":[]}}
        if audit_provenance and audit_sink is not None:
            audit_sink.record_audit_sources(source, target, "benchmark")
        if metric == "POSSESSION_FT":
            home = float(np.average(source.target_home, weights=weights)) if weights is not None else float(source.target_home.mean()); away = 100.0 - home
        else:
            home = float(np.average(source.target_home, weights=weights)) if weights is not None else float(source.target_home.mean())
            away = float(np.average(source.target_away, weights=weights)) if weights is not None else float(source.target_away.mean())
        ids = sorted(int(item) for item in source.fixture_id)
        provenance={"source_level":source_level,"source_count":len(ids),"source_fixture_set_hash":canonical_hash(ids),"cutoff":target["kickoff"]}
        return {"status":"COMPUTED","value":{"home":home,"away":away,"match_total":home+away},"provenance":provenance}

    @staticmethod
    def _base(target: dict[str, Any], selector: str, entry: dict[str, Any], value: Any, computation: str, product: str) -> dict[str, Any]:
        output = {"fixture_id":int(target["fixture_id"]),"selector_id":selector,"family":entry["family"],"period":entry["period"],"scope":entry["scope"],"value":value,"line":None,"benchmark":None,"engine_id":entry["engine_id"],"engine_version":"deployment_package_v1","derivation_id":entry["derivation_id"],"line_contract_id":entry["line_contract_id"],"benchmark_contract_id":entry["benchmark_contract_id"],"computation_status":computation,"product_status":product,"policy_dependencies":entry["dependencies"],"feature_snapshot_id":target.get("feature_snapshot_id", ""),"universe_version":"future_winalyze_v1","forecast_emitted_at":target.get("forecast_emitted_at", target["kickoff"])}
        output["provenance_hash"] = canonical_hash(output)
        return output

    def _insufficient(self, target: dict[str, Any], selector: str, reason: InsufficientDataError) -> dict[str, Any]:
        output = self._base(target, selector, self.registry[selector], None, "INSUFFICIENT_DATA", "INSUFFICIENT_DATA")
        output["failure"] = {"family": reason.family, "reason_code": reason.reason_code, "provenance": reason.provenance}
        output["provenance_hash"] = canonical_hash({key:value for key,value in output.items() if key != "provenance_hash"})
        return output

    @staticmethod
    def _capture(callback):
        try:
            return callback(), None
        except InsufficientDataError as error:
            return None, error

    def infer(self, target: dict[str, Any], histories: dict[str, pd.DataFrame]) -> dict[str, Any]:
        if int(target["league_id"]) in EXCLUDED_LEAGUES:
            selectors = [self._base(target, selector, self.registry[selector], None, "UNSUPPORTED_PRODUCT_UNIVERSE", "UNSUPPORTED_PRODUCT_UNIVERSE") for selector in ALL_SELECTORS]
            return {"fixture_id":target["fixture_id"],"engine_kind":"parametric_sports_time_research_only","selectors":selectors,"provenance_hash":canonical_hash(selectors)}
        if not target.get("feature_snapshot_id"):
            selectors = [self._base(target, selector, self.registry[selector], None, "INSUFFICIENT_DATA", "INSUFFICIENT_DATA") for selector in ALL_SELECTORS]
            return {"fixture_id":target["fixture_id"],"engine_kind":"parametric_sports_time_research_only","input_status":"FEATURE_SNAPSHOT_REQUIRED","selectors":selectors,"provenance_hash":canonical_hash(selectors)}
        required_histories = set(PACKAGE_IDS) | {"POSSESSION_FT", "GOAL_FT", "GOAL_1H"}
        missing_histories = sorted(required_histories - set(histories))
        if missing_histories:
            selectors = [self._base(target, selector, self.registry[selector], None, "INSUFFICIENT_DATA", "INSUFFICIENT_DATA") for selector in ALL_SELECTORS]
            return {"fixture_id":target["fixture_id"],"engine_kind":"parametric_sports_time_research_only","input_status":"MISSING_FEATURE_HISTORY","missing_histories":missing_histories,"selectors":selectors,"provenance_hash":canonical_hash(selectors)}
        goal_ft, goal_ft_error = self._capture(lambda: self.scorer.score_goal_ft(histories["GOAL_FT"], target))
        goal_ft_direct, goal_ft_direct_error = self._capture(lambda: self.scorer.score_goal_ft_direct(histories["GOAL_FT"], target))
        goal_1h, goal_1h_error = self._capture(lambda: self.scorer.score_goal_1h(histories["GOAL_1H"], target))
        goal_1h_direct, goal_1h_direct_error = self._capture(lambda: self.scorer.score_goal_1h_direct(histories["GOAL_1H"], target))
        joint = temporal_maxent_couple(goal_1h, goal_ft) if goal_1h is not None and goal_ft is not None else {"status":"INSUFFICIENT_DATA"}
        stats: dict[str, Any] = {}
        stat_errors: dict[str, InsufficientDataError] = {}
        for family, packages in PACKAGE_IDS.items():
            values=[]
            for package in packages:
                value, error=self._capture(lambda package=package: self.scorer.score_count(package, histories[family], target))
                if error is not None: stat_errors[family]=error
                else: values.append(value)
            stats[family]=values
        possession, possession_error=self._capture(lambda: self.scorer.score_possession(histories["POSSESSION_FT"], target))
        if possession_error is not None: stat_errors["POSSESSION_FT"]=possession_error
        stats["POSSESSION_FT"] = [] if possession is None else [possession]
        selectors = [self._selector(target, selector, goal_ft, goal_ft_direct, goal_1h, goal_1h_direct, joint, stats, histories, stat_errors, goal_ft_error or goal_ft_direct_error, goal_1h_error or goal_1h_direct_error) for selector in ALL_SELECTORS]
        payload = {"fixture_id":int(target["fixture_id"]),"engine_kind":"parametric_sports_time_research_only","selectors":selectors,"joint_status":joint["status"]}
        payload["provenance_hash"] = canonical_hash(payload)
        return payload

    def _selector(self, target: dict[str, Any], selector: str, ft: dict[str, Any] | None, ft_direct: dict[str, Any] | None, h1: dict[str, Any] | None, h1_direct: dict[str, Any] | None, joint: dict[str, Any], stats: dict[str, list[dict[str, Any]]], histories: dict[str, pd.DataFrame], stat_errors: dict[str, InsufficientDataError], goal_ft_error: InsufficientDataError | None, goal_1h_error: InsufficientDataError | None) -> dict[str, Any]:
        entry = self.registry[selector]
        if selector in STAT_SELECTORS:
            family = STAT_SELECTORS[selector]; candidates = stats[family]
            if family in stat_errors:
                return self._insufficient(target, selector, stat_errors[family])
            if family == "POSSESSION_FT": value = {"home":candidates[0]["home"],"away":candidates[0]["away"]}; line = None
            else:
                values=[]
                for package_id, candidate in zip(PACKAGE_IDS[family], candidates):
                    total = candidate["expected_home"] + candidate["expected_away"]
                    values.append({"engine_id":package_id,"expected":{"home":candidate["expected_home"],"away":candidate["expected_away"],"total":total},"distribution":candidate["summary"],"dynamic_line":max(.5,math.floor(total)+.5)})
                value, line = values, values[0]["dynamic_line"]
            output = self._base(target, selector, entry, value, "COMPUTED", entry["runtime_state"])
            output["line"] = line; output["benchmark"] = self._benchmark(family, histories[family], target, self.audit_provenance, self.scorer)
            if family in {"YELLOW_CARDS_FT","RED_CARDS_FT"}: output["status"] = "MULTIPLE_FINALISTS"
            output["provenance_hash"] = canonical_hash({key:value for key,value in output.items() if key != "provenance_hash"})
            return output
        if ft is None:
            return self._insufficient(target, selector, goal_ft_error or InsufficientDataError("GOAL_FT", "NO_LEGAL_RAW_HISTORY"))
        ft_summary = ft["summary"]
        if selector in CLASSIC_SELECTORS:
            if selector == "one_x_two":
                value = {"status":"MULTIPLE_FINALISTS","candidates":[{"engine_id":"goal_ft_shared_generative_poisson_core","probability":ft_summary["one_x_two"]},{"engine_id":"goal_ft_direct_1x2_candidate","probability":ft_direct["one_x_two"]}]}
            elif selector == "double_chance":
                p=ft_summary["one_x_two"]; value={"1X":p["home"]+p["draw"],"12":p["home"]+p["away"],"X2":p["draw"]+p["away"]}
            elif selector == "dnb": value = {"home_win":ft_summary["one_x_two"]["home"],"draw_push":ft_summary["one_x_two"]["draw"],"away_win":ft_summary["one_x_two"]["away"]}
            elif selector == "btts": value = ft_summary["btts"]
            elif selector == "uo_match": value={str(line):ou(ft_summary["total_pmf"],line) for line in (.5,1.5,2.5,3.5,4.5)}
            elif selector == "uo_team": value={"home":{str(line):ou(ft_summary["home_pmf"],line) for line in (.5,1.5,2.5,3.5,4.5)},"away":{str(line):ou(ft_summary["away_pmf"],line) for line in (.5,1.5,2.5,3.5,4.5)}}
            else:
                ranges=("1-2","1-3","1-4","1-5","1-6","2-3","2-4","2-5","2-6","3-4","3-5","3-6","4-6","5-6")
                value={item:multigol(ft_summary["total_pmf"],item) for item in ranges} if selector == "multigol_match" else {"home":{item:multigol(ft_summary["home_pmf"],item) for item in ranges},"away":{item:multigol(ft_summary["away_pmf"],item) for item in ranges}}
            output=self._base(target,selector,entry,value,"COMPUTED",entry["runtime_state"])
            return output
        if selector in {"c05_uo1t_uo2t","c07_gng1t_2t","c22_2t_1x2_uo"}:
            if h1 is None:
                return self._insufficient(target, selector, goal_1h_error or InsufficientDataError("GOAL_1H", "NO_LEGAL_RAW_HISTORY"))
            if joint["status"] != "COMPUTED": return self._base(target,selector,entry,None,"MARGINAL_COUPLING_INFEASIBLE","COUPLING_INFEASIBLE")
            h2=joint["h2"]
            value={"h1":h1["summary"],"h2":h2,"ft":ft_summary,"joint_model":"TEMPORAL_MAXENT_COUPLING"}
            output=self._base(target,selector,entry,value,"COMPUTED",entry["runtime_state"])
            return output
        # Policy-blocked combinations retain their raw score-core evidence but
        # cannot be silently presented as a product-final market probability.
        if h1 is None:
            return self._insufficient(target, selector, goal_1h_error or InsufficientDataError("GOAL_1H", "NO_LEGAL_RAW_HISTORY"))
        value={"ft_raw_generative":ft_summary["one_x_two"],"ft_direct_finalist":ft_direct["one_x_two"],"h1_raw_generative":h1["summary"]["one_x_two"],"h1_direct_finalist":h1_direct["one_x_two"],"ft_goal_ou_2_5":ou(ft_summary["total_pmf"],2.5),"joint_status":joint["status"]}
        output=self._base(target,selector,entry,value,"COMPUTED",entry["runtime_state"])
        return output
