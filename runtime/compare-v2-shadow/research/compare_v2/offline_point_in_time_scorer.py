"""Compact-package sports-time scorer; never reads OOF prediction artifacts."""
from __future__ import annotations

import json, math
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from offline_scorer import BOUNDARY, PACKAGE_DIR, GOAL_1H_FEATURE_NAMES, feature_schema, future, package_hash
from run_goal_1x2_research import build_point_in_time_features as goal_features
from run_goal_1x2_phase_2_2 import simplified_feature_matrix
from run_goal_1h_research import baseline as half_baseline, features as half_features
from run_goal_1h_low_history import blend, n_eff
from run_statistics_research import build_point_in_time_features as stat_features, league_baseline
from run_phase_4_research import share_baseline
from parametric_joint_temporal import couple as temporal_maxent_couple
from unified_engine.engine import EXCLUDED_LEAGUES, nb_pmf, poisson_pmf_with_tail, score_matrix, score_summary, canonical_json, sha256_json


class InsufficientDataError(ValueError):
    """Expected PIT cold-start condition, never an unclassified batch error."""
    def __init__(self, family: str, reason_code: str, provenance: dict[str, Any] | None = None) -> None:
        self.family = family
        self.reason_code = reason_code
        self.provenance = provenance or {}
        super().__init__(f"INSUFFICIENT_DATA: {family}: {reason_code}")


def load_packages() -> dict[str, dict[str, Any]]:
    packages = {}
    for path in sorted(PACKAGE_DIR.glob("*.json")):
        value = json.loads(path.read_text(encoding="utf-8"))
        expected_package_hash = package_hash({key: item for key, item in value.items() if key != "package_hash"})
        if value.get("package_hash") != expected_package_hash:
            raise ValueError(f"PACKAGE_HASH_MISMATCH: {path.name}")
        expected_schema = feature_schema(value, eligibility_version=value["feature_schema"]["eligibility_version"])
        if value.get("feature_schema") != expected_schema or value.get("feature_schema_hash") != package_hash(expected_schema):
            raise ValueError(f"FEATURE_SCHEMA_MISMATCH: {path.name}")
        packages[value["deployment_package_id"]] = value
    return packages


def assert_feature_schema(package: dict[str, Any], names: list[str] | tuple[str, ...]) -> None:
    if list(names) != package["feature_schema"]["ordered_feature_names"]:
        raise ValueError(f"FEATURE_SCHEMA_MISMATCH: {package['deployment_package_id']}")


def poisson_predict(package: dict[str, Any], features: np.ndarray, key: str) -> float:
    model=package[key]; x=(features-np.asarray(model["mean"]))/np.asarray(model["scale"]); beta=np.asarray(model["coefficient"])
    return float(np.exp(np.clip(np.r_[1.,x]@beta,-5.,5.)))


def softmax_predict(package: dict[str, Any], features: np.ndarray, key: str="model") -> dict[str,float]:
    model=package[key]; x=(features-np.asarray(model["mean"]))/np.asarray(model["scale"]); values=np.r_[1.,x]@np.asarray(model["coefficient"]); values-=values.max(); p=np.exp(values); p/=p.sum()
    return {"home":float(p[0]),"draw":float(p[1]),"away":float(p[2])}


def append_target(history: pd.DataFrame, target: dict[str, Any], target_home: float=0.0, target_away: float=0.0, family: str="UNKNOWN") -> pd.DataFrame:
    if history.empty:
        raise InsufficientDataError(family, "NO_LEGAL_RAW_HISTORY", {"target_fixture_id": int(target["fixture_id"]), "source_count": 0})
    row=history.iloc[0].copy()
    for key,value in target.items(): row[key]=value
    row["target_home"],row["target_away"]=target_home,target_away
    return pd.concat([history, pd.DataFrame([row])],ignore_index=True).sort_values(["kickoff","fixture_id"],kind="stable").reset_index(drop=True)


def apply_tackles_quality_policy(history: pd.DataFrame) -> pd.DataFrame:
    """Enforce the frozen Phase 5.10 high-confidence eligibility at runtime.

    A caller can supply an immutable prior classification, or the independent
    raw signals needed to reproduce it.  Missing evidence is explicit rather
    than silently treating every 0-0 row as reliable or unreliable.
    """
    if "tackles_quality_state" in history:
        return history[history["tackles_quality_state"].ne("TACKLES_MISSING_OR_UNRELIABLE")].copy()
    evidence = {"fouls_home", "fouls_away", "sot_home", "sot_away", "saves_home", "saves_away"}
    if not evidence.issubset(history.columns):
        raise ValueError("INSUFFICIENT_DATA: TACKLES_QUALITY_CONTEXT_REQUIRED")
    zero_zero = history.target_home.eq(0) & history.target_away.eq(0)
    other_signal = history[list(sorted(evidence))].fillna(0).sum(axis=1).gt(0)
    return history.loc[~(zero_zero & other_signal)].copy()


class SportsTimeScorer:
    """Caller supplies only rows strictly before target kickoff; no OOF lookup."""
    def __init__(self, packages: dict[str,dict[str,Any]]|None=None, audit_provenance: bool=False):
        self.packages=packages or load_packages()
        # Audit-only expansion: normal inference retains compact provenance.
        self.audit_provenance=bool(audit_provenance)
        self.audit_sources: list[dict[str, Any]]=[]

    def _package(self, package_id: str) -> dict[str, Any]:
        package = self.packages.get(package_id)
        if package is None:
            raise ValueError(f"MISSING_DEPLOYMENT_PACKAGE: {package_id}")
        return package

    @staticmethod
    def _assert_target(target: dict[str,Any]) -> None:
        if int(target["league_id"]) in EXCLUDED_LEAGUES: raise ValueError("UNSUPPORTED_PRODUCT_UNIVERSE")
        if pd.Timestamp(target["kickoff"],tz="UTC") < BOUNDARY: pass

    def score_goal_ft(self, history: pd.DataFrame, target: dict[str,Any]) -> dict[str,Any]:
        self._assert_target(target); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        rows=append_target(history,target,family="GOAL_FT"); x,names=simplified_feature_matrix(rows); package=self._package("goal_ft_shared_generative_poisson_core_v1"); assert_feature_schema(package,names)
        home=poisson_predict(package,x[-1],"home_model"); away=poisson_predict(package,x[-1],"away_model"); summary=score_summary(score_matrix(poisson_pmf_with_tail(home,12),poisson_pmf_with_tail(away,12)))
        return {"lambda_home":home,"lambda_away":away,"summary":summary,"policy_status":"GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED","provenance":self._provenance(history,target,package,"feature:goal_ft")}

    def score_goal_ft_direct(self, history: pd.DataFrame, target: dict[str, Any]) -> dict[str, Any]:
        self._assert_target(target); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        rows=append_target(history,target,family="GOAL_FT"); x,names=simplified_feature_matrix(rows); package=self._package("goal_ft_direct_1x2_candidate_v1"); assert_feature_schema(package,names)
        return {"one_x_two":softmax_predict(package,x[-1]),"policy_status":"GOAL_FT_1X2_POSTPROCESS_POLICY=UNRESOLVED","provenance":self._provenance(history,target,package,"feature:goal_ft_direct")}

    def score_goal_1h(self, history: pd.DataFrame, target: dict[str,Any]) -> dict[str,Any]:
        self._assert_target(target); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        rows=append_target(history,target,family="GOAL_1H"); x,hist=half_features(rows); package=self._package("goal_1h_blended_generative_v1"); assert_feature_schema(package,GOAL_1H_FEATURE_NAMES)
        generative_h=poisson_predict(package,x[-1],"home_model"); generative_a=poisson_predict(package,x[-1],"away_model")
        train=rows.iloc[:-1]; test=rows.iloc[-1:]; base_h,base_a=half_baseline(train,test); evidence=float(n_eff(hist[-1:])[0]); weight=evidence/(evidence+float(package["tau"])); home=float(blend(np.asarray([generative_h]),base_h,np.asarray([weight]))[0]); away=float(blend(np.asarray([generative_a]),base_a,np.asarray([weight]))[0])
        summary=score_summary(score_matrix(poisson_pmf_with_tail(home,12),poisson_pmf_with_tail(away,12)))
        return {"lambda_home":home,"lambda_away":away,"n_eff":evidence,"blend_weight":weight,"summary":summary,"policy_status":"GOAL_1H_1X2_PRODUCT_POLICY=UNRESOLVED","provenance":self._provenance(history,target,package,"feature:goal_1h")}

    def score_goal_1h_direct(self, history: pd.DataFrame, target: dict[str, Any]) -> dict[str, Any]:
        self._assert_target(target); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        rows=append_target(history,target,family="GOAL_1H"); x,_hist=half_features(rows); package=self._package("goal_1h_direct_1x2_v1"); assert_feature_schema(package,GOAL_1H_FEATURE_NAMES)
        return {"one_x_two":softmax_predict(package,x[-1]),"policy_status":"GOAL_1H_1X2_PRODUCT_POLICY=UNRESOLVED","provenance":self._provenance(history,target,package,"feature:goal_1h_direct")}

    def score_count(self, package_id: str, history: pd.DataFrame, target: dict[str,Any]) -> dict[str,Any]:
        self._assert_target(target); package=self._package(package_id); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        if package["family"] == "TACKLES_FT":
            history = apply_tackles_quality_policy(history)
        rows=append_target(history,target,family=str(package["family"])); x,names,diag=stat_features(rows); selected=np.asarray(package["feature_indices"]); assert_feature_schema(package,[names[index] for index in selected]); train=rows.iloc[:-1]; test=rows.iloc[-1:]; base_h,base_a=league_baseline(train,test); evidence=float(diag.iloc[-1][["home_history","away_history"]].min()); strength=float(package["history_blend_strength"]); weight=evidence/(evidence+strength) if strength>0 else float(evidence>0)
        raw_h=poisson_predict(package,x[-1,selected],"home_model"); raw_a=poisson_predict(package,x[-1,selected],"away_model"); home=weight*raw_h+(1-weight)*float(base_h[0]); away=weight*raw_a+(1-weight)*float(base_a[0]); maximum=80 if package["family"]=="TACKLES_FT" else 60
        summary=score_summary(score_matrix(nb_pmf(home,float(package["alpha_home"]),maximum),nb_pmf(away,float(package["alpha_away"]),maximum)))
        return {"expected_home":home,"expected_away":away,"summary":summary,"history_evidence":evidence,"provenance":self._provenance(history,target,package,f"feature:{package['family'].lower()}")}

    def score_possession(self, history: pd.DataFrame, target: dict[str,Any]) -> dict[str,Any]:
        self._assert_target(target); package=self._package("possession_ft_logit_share_no_interactions_v1"); history=history[pd.to_datetime(history.kickoff,utc=True)<pd.Timestamp(target["kickoff"],tz="UTC")]
        rows=append_target(history,target,family="POSSESSION_FT"); x,names,diag=stat_features(rows); selected=np.asarray(package["feature_indices"]); assert_feature_schema(package,[names[index] for index in selected]); z=(x[-1,selected]-np.asarray(package["centre"]))/np.asarray(package["scale"]); raw=1/(1+np.exp(-np.clip(np.r_[1.,z]@np.asarray(package["coefficient"]),-30,30)))
        train=rows.iloc[:-1]; base=float(share_baseline(train,rows.iloc[-1:])[0]); evidence=float(diag.iloc[-1][["home_history","away_history"]].min()); w=evidence/(evidence+float(package["history_blend_strength"])); home=100*(w*raw+(1-w)*base)
        return {"home":float(home),"away":float(100-home),"history_evidence":evidence,"provenance":self._provenance(history,target,package,"feature:possession_ft")}

    def score_joint_temporal(self, goal_history: pd.DataFrame, half_history: pd.DataFrame, target: dict[str, Any]) -> dict[str, Any]:
        """Couple runtime H1/FT frozen cores without modifying either marginal."""
        first_half = self.score_goal_1h(half_history, target)
        full_time = self.score_goal_ft(goal_history, target)
        result = temporal_maxent_couple(first_half, full_time)
        result["provenance"] = {
            "goal_1h": first_half["provenance"],
            "goal_ft": full_time["provenance"],
            "joint_model": "TEMPORAL_MAXENT_COUPLING",
        }
        return result

    def _provenance(self,history: pd.DataFrame,target:dict[str,Any],package:dict[str,Any],purpose:str) -> dict[str,Any]:
        ids=sorted(int(x) for x in history.fixture_id)
        result={"target_fixture_id":int(target["fixture_id"]),"source_fixture_set_hash":sha256_json(ids),"source_count":len(ids),"max_source_kickoff":str(pd.to_datetime(history.kickoff,utc=True).max()),"target_kickoff":str(target["kickoff"]),"package_hash":package["package_hash"]}
        if self.audit_provenance:
            self.record_audit_sources(history,target,purpose)
        return result

    def record_audit_sources(self, history: pd.DataFrame, target: dict[str, Any], purpose: str) -> None:
        """Keep a compact validation sidecar from the actual filtered frame.

        The summary is sufficient to prove temporal legality for every source;
        representative fixture rows make the evidence inspectable without
        duplicating whole histories for every one of 59 selectors.
        """
        if not self.audit_provenance:
            return
        rows=history[["fixture_id","kickoff"]].copy()
        times=pd.to_datetime(rows["kickoff"],utc=True)
        cutoff=pd.Timestamp(target["kickoff"],tz="UTC")
        ordered=rows.assign(_kickoff=times).sort_values(["_kickoff","fixture_id"],kind="stable")
        examples=[{"source_fixture_id":int(row["fixture_id"]),"source_kickoff":row["_kickoff"].isoformat(),"purpose":purpose} for _, row in ordered.head(3).iterrows()]
        self.audit_sources.append({
            "target_fixture_id":int(target["fixture_id"]),"target_kickoff":str(target["kickoff"]),"purpose":purpose,
            "source_rows":len(rows),"future_source_violations":int((times>=cutoff).sum()),
            "same_kickoff_source_violations":int((times==cutoff).sum()),
            "self_reference_violations":int((rows.fixture_id==int(target["fixture_id"])).sum()),
            "max_source_kickoff":None if rows.empty else times.max().isoformat(),"source_examples":examples,
        })
