"""Local deployment-fit builder and sports-time scorer for Compare V2.

This module intentionally reuses frozen research functions and selection rules.
It contains no OOF prediction lookup, UI/API integration, remote connection or
database mutation.  Its input history is supplied by immutable local research
snapshots during build/replay and by a caller-owned raw sports-time history at
runtime.
"""
from __future__ import annotations

import hashlib, json, math
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from run_goal_1x2_research import build_point_in_time_features as goal_features, fit_poisson_ridge as fit_goal_poisson, fit_softmax_ridge, load_rows
from run_goal_1x2_phase_2_2 import simplified_feature_matrix
from run_goal_1h_research import baseline as half_baseline, features as half_features, fit_pois as fit_half_poisson, fit_soft as fit_half_soft, load as load_half, select_alpha
from run_goal_1h_low_history import choose_tau, n_eff, blend
from run_statistics_research import build_point_in_time_features as stat_features, estimate_nb_alpha, feature_indices, fit_poisson_ridge, league_baseline, load_frames
from run_phase_4_research import load as load_phase4, share_baseline, tune_shrinkage
from run_phase_5_research import load as load_phase5
from run_phase_5_10_tackles_clean_universe import product_universe, read_quality_context
from unified_engine.engine import EXCLUDED_LEAGUES, FREEZE_BOUNDARY, nb_pmf, poisson_pmf_with_tail, score_matrix, score_summary, canonical_json, sha256_json


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "research" / "compare_v2" / "phase_7_2_artifacts"
PACKAGE_DIR = OUT / "deployment_packages"
BOUNDARY = pd.Timestamp(FREEZE_BOUNDARY, tz="UTC")
GOAL_ALPHA = 20.0  # Phase 2 hardening canonical development mode.
GOAL_1H_FEATURE_NAMES = (
    "log1p_league_history", "log1p_home_team_history", "log1p_away_team_history",
    "league_home_prior", "league_away_prior", "home_attack_prior", "home_defence_prior",
    "away_attack_prior", "away_defence_prior",
)


def jsonable(value: Any) -> Any:
    if isinstance(value, np.ndarray): return value.tolist()
    if isinstance(value, np.generic): return value.item()
    if isinstance(value, pd.Timestamp): return value.isoformat()
    raise TypeError(type(value).__name__)


def package_hash(value: dict[str, Any]) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":"), default=jsonable).encode()).hexdigest()


def feature_schema(package: dict[str, Any], *, eligibility_version: str) -> dict[str, Any]:
    """Versioned inference schema; its hash excludes non-deterministic metadata."""
    names = list(package["feature_names"])
    return {
        "ordered_feature_names": names,
        "dtypes": ["float64"] * len(names),
        "preprocessing": package["feature_contract"],
        "missing_value_semantics": "frozen research feature-builder semantics",
        "temporal_rule": "source kickoff < target kickoff; same-kickoff batch withheld",
        "eligibility_version": eligibility_version,
    }


def attach_schema(package: dict[str, Any], *, eligibility_version: str) -> dict[str, Any]:
    package["feature_schema"] = feature_schema(package, eligibility_version=eligibility_version)
    package["feature_schema_hash"] = package_hash(package["feature_schema"])
    return package


def future(rows: pd.DataFrame) -> pd.DataFrame:
    return rows[(~rows.league_id.isin(EXCLUDED_LEAGUES)) & (rows.kickoff < BOUNDARY)].sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)


def tackles_high_confidence(rows: pd.DataFrame, container: str) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Apply the frozen Phase 5.10 eligibility rule, never a broad 0-0 rule.

    A 0-0 tackle row is excluded only if immutable raw fouls, SOT, or saves
    provide an independently positive football signal.  One-side zero rows
    remain eligible.  This is the exact executable policy from Phase 5.10.
    """
    retained, removed, unreliable = product_universe(rows, read_quality_context(container))
    if not removed.empty:
        raise ValueError("future-universe filtering must precede TACKLES high-confidence eligibility")
    if unreliable.empty:
        raise ValueError("frozen TACKLES quality policy produced no evidence-classified exclusions")
    if (unreliable.target_home.ne(0) | unreliable.target_away.ne(0)).any() or unreliable.single_side_zero.any():
        raise ValueError("TACKLES quality policy attempted to exclude a non-0-0 or one-side-zero fixture")
    selected = retained.loc[~retained.fixture_id.isin(unreliable.fixture_id), rows.columns].copy()
    return selected.reset_index(drop=True), {
        "eligibility_version": "phase_5_10_high_confidence_exclude_unreliable_zero_zero_v1",
        "policy": "exclude only 0-0 with independently positive fouls/SOT/saves",
        "unreliable_zero_zero_excluded": int(len(unreliable)),
        "unreliable_fixture_set_hash": package_hash(sorted(int(value) for value in unreliable.fixture_id)),
        "one_side_zero_excluded": 0,
    }


def model_json(model: Any) -> dict[str, Any]:
    standardizer = model.standardizer if hasattr(model, "standardizer") else model.s
    coefficient = model.beta if hasattr(model, "beta") else (model.b if hasattr(model, "b") else (model.weights if hasattr(model, "weights") else model.w))
    mean = standardizer.mean if hasattr(standardizer, "mean") else standardizer.m
    scale = standardizer.scale if hasattr(standardizer, "scale") else standardizer.s
    return {"mean": np.asarray(mean).tolist(), "scale": np.asarray(scale).tolist(), "coefficient": np.asarray(coefficient).tolist()}


def dataset_hash(rows: pd.DataFrame, columns: list[str]) -> str:
    return hashlib.sha256(rows[columns].to_csv(index=False).encode()).hexdigest()


def count_package(metric: str, rows: pd.DataFrame, family: str, ablation: str, strength: float, model: str) -> dict[str, Any]:
    x, names, diag = stat_features(rows)
    selected = feature_indices(names, ablation)
    home = fit_poisson_ridge(x[:, selected], rows.target_home.to_numpy(float))
    away = fit_poisson_ridge(x[:, selected], rows.target_away.to_numpy(float))
    alpha_h = 0.0 if model == "poisson" else estimate_nb_alpha(rows.target_home.to_numpy(float), home.predict_mean(x[:, selected]))
    alpha_a = 0.0 if model == "poisson" else estimate_nb_alpha(rows.target_away.to_numpy(float), away.predict_mean(x[:, selected]))
    return {
        "deployment_package_id": f"{metric.lower()}_{model}_deployment_v1", "family": metric, "candidate": model,
        "model_class": "team_poisson" if model == "poisson" else "team_negative_binomial", "feature_names": [names[i] for i in selected],
        "feature_indices": selected.tolist(), "home_model": model_json(home), "away_model": model_json(away),
        "alpha_home": float(alpha_h), "alpha_away": float(alpha_a), "history_blend_strength": float(strength),
        "freeze_boundary": FREEZE_BOUNDARY, "universe_version": "future_winalyze_v1", "excluded_league_ids": sorted(EXCLUDED_LEAGUES),
        "training_rows": int(len(rows)), "max_training_kickoff": rows.kickoff.max().isoformat(),
        "dataset_hash": dataset_hash(rows, ["fixture_id", "kickoff", "raw_statistic_hash"]),
        "feature_contract": "run_statistics_research.build_point_in_time_features; strict previous kickoff; same-kickoff batch withheld",
        "selection_protocol": "frozen full/no-interactions ablation and frozen shrinkage rule; no new search space",
    }


def possession_package(rows: pd.DataFrame) -> dict[str, Any]:
    x, names, _diag = stat_features(rows); selected = feature_indices(names, "no_interactions"); z=x[:,selected]
    centre=z.mean(0); scale=np.maximum(z.std(0),1e-6); design=np.c_[np.ones(len(z)),(z-centre)/scale]
    target=np.log(np.clip(rows.target_home.to_numpy(float)/100,.001,.999)/(1-np.clip(rows.target_home.to_numpy(float)/100,.001,.999)))
    ridge=np.diag(np.r_[0.,np.repeat(2.,design.shape[1]-1)]); coefficient=np.linalg.solve(design.T@design+ridge,design.T@target)
    return {"deployment_package_id":"possession_ft_logit_share_no_interactions_v1","family":"POSSESSION_FT","candidate":"team_logit_share_without_interactions","model_class":"logit_share","feature_names":[names[i] for i in selected],"feature_indices":selected.tolist(),"centre":centre.tolist(),"scale":scale.tolist(),"coefficient":coefficient.tolist(),"history_blend_strength":3.0,"freeze_boundary":FREEZE_BOUNDARY,"universe_version":"future_winalyze_v1","excluded_league_ids":sorted(EXCLUDED_LEAGUES),"training_rows":int(len(rows)),"max_training_kickoff":rows.kickoff.max().isoformat(),"dataset_hash":dataset_hash(rows,["fixture_id","kickoff","raw_statistic_hash"]),"feature_contract":"run_statistics_research.build_point_in_time_features; strict previous kickoff; same-kickoff batch withheld","selection_protocol":"frozen no-interactions logit-share ridge; fixed ridge=2"}


def frozen_shrinkage_strength(rows: pd.DataFrame, ablation: str="full") -> float:
    """The Phase 4 inner chronological selection, applied once on all legal data."""
    x, names, diagnostics = stat_features(rows)
    return float(tune_shrinkage(rows.reset_index(drop=True), x, diagnostics.reset_index(drop=True), feature_indices(names, ablation)))


def goal_ft_packages(rows: pd.DataFrame) -> list[dict[str, Any]]:
    x,names=simplified_feature_matrix(rows); home=fit_goal_poisson(x,rows.goal_ft_90_home.to_numpy(float),GOAL_ALPHA); away=fit_goal_poisson(x,rows.goal_ft_90_away.to_numpy(float),GOAL_ALPHA)
    labels=rows.one_x_two_ft_90.map({"H":0,"D":1,"A":2}).to_numpy(); direct=fit_softmax_ridge(x,labels,.03)
    base={"family":"GOAL_FT","feature_names":names,"freeze_boundary":FREEZE_BOUNDARY,"universe_version":"future_winalyze_v1","excluded_league_ids":sorted(EXCLUDED_LEAGUES),"training_rows":int(len(rows)),"max_training_kickoff":rows.kickoff.max().isoformat(),"dataset_hash":dataset_hash(rows,["fixture_id","kickoff","raw_fixture_hash"]),"feature_contract":"Phase 2.2 simplified goal feature contract; removed venue/interactions"}
    return [dict(base,deployment_package_id="goal_ft_shared_generative_poisson_core_v1",candidate="shared_generative_poisson_core",model_class="independent_poisson_home_away",home_model=model_json(home),away_model=model_json(away),poisson_alpha=GOAL_ALPHA,score_matrix_max_goals_bucket=12,selection_protocol="Phase 2 hardening canonical poisson alpha mode from development=20; post-process 1X2 excluded"),dict(base,deployment_package_id="goal_ft_direct_1x2_candidate_v1",candidate="direct_1x2_ft",model_class="softmax_ridge",model=model_json(direct),softmax_alpha=.03,selection_protocol="Phase 2 hardening canonical softmax alpha mode from development=.03; product policy unresolved")]


def goal_1h_packages(rows: pd.DataFrame) -> list[dict[str, Any]]:
    x,hist=half_features(rows); yh=rows.ht_home_goals.to_numpy(float); ya=rows.ht_away_goals.to_numpy(float); labels=rows.one_x_two_ht.map({"H":0,"D":1,"A":2}).to_numpy()
    ah=select_alpha(x,yh,fit_half_poisson,lambda m,z:m.pred(z),lambda z,v: -(v*np.log(np.maximum(z,1e-12))-z).mean())
    aa=select_alpha(x,ya,fit_half_poisson,lambda m,z:m.pred(z),lambda z,v: -(v*np.log(np.maximum(z,1e-12))-z).mean())
    ad=select_alpha(x,labels,fit_half_soft,lambda m,z:m.pred(z),lambda z,v: -np.log(np.maximum(z[np.arange(len(v)),v],1e-12)).mean())
    tau=choose_tau(x,hist,yh,ya,np.ones(len(rows),bool),rows)
    base={"freeze_boundary":FREEZE_BOUNDARY,"universe_version":"future_winalyze_v1","excluded_league_ids":sorted(EXCLUDED_LEAGUES),"training_rows":int(len(rows)),"max_training_kickoff":rows.kickoff.max().isoformat(),"dataset_hash":dataset_hash(rows,["fixture_id","kickoff","raw_fixture_hash"]),"feature_names":list(GOAL_1H_FEATURE_NAMES),"feature_contract":"Phase 6.1 first-half strict previous kickoff; same-kickoff batch withheld","selection_protocol":"frozen chronological inner selection on pre-boundary data"}
    return [dict(base, deployment_package_id="goal_1h_blended_generative_v1",family="GOAL_1H",candidate="blended_generative",model_class="independent_poisson_home_away_log_blend",home_model=model_json(fit_half_poisson(x,yh,ah)),away_model=model_json(fit_half_poisson(x,ya,aa)),poisson_alpha_home=float(ah),poisson_alpha_away=float(aa),tau=float(tau),n_eff="harmonic(home_venue_history,away_venue_history)",fallback="league_shrunk_baseline; w=n_eff/(n_eff+tau)"),dict(base,deployment_package_id="goal_1h_direct_1x2_v1",family="GOAL_1H",candidate="direct_1x2_ht",model_class="softmax_ridge",model=model_json(fit_half_soft(x,labels,ad)),softmax_alpha=float(ad))]


def build(container: str="winalyze-research-only-pg", output_dir: Path | None = None) -> dict[str, Any]:
    output = output_dir or OUT
    package_dir = output / "deployment_packages"
    output.mkdir(parents=True,exist_ok=True); package_dir.mkdir(parents=True,exist_ok=True)
    phase3,_=load_frames(container); phase4,_=load_phase4(container); phase5,_=load_phase5(container)
    packages=[]
    for metric,frame in phase3.items(): packages.append(attach_schema(count_package(metric,future(frame),"phase3","full",5.0,"nb"), eligibility_version="phase_3_frozen_v1"))
    for metric,frame in phase4.items():
        frame=future(frame)
        if metric=="POSSESSION_FT": packages.append(attach_schema(possession_package(frame), eligibility_version="phase_4_possession_frozen_v1"))
        elif metric=="YELLOW_CARDS_FT":
            packages += [attach_schema(count_package(metric,frame,"phase4","full",frozen_shrinkage_strength(frame),kind), eligibility_version="phase_4_yellow_frozen_v1") for kind in ("poisson","nb")]
        else: packages.append(attach_schema(count_package(metric,frame,"phase4","full",frozen_shrinkage_strength(frame),"nb"), eligibility_version="phase_4_frozen_v1"))
    for metric,frame in phase5.items():
        frame=future(frame)
        tackles_policy = None
        if metric=="TACKLES_FT":
            frame, tackles_policy = tackles_high_confidence(frame, container)
        strength=frozen_shrinkage_strength(frame)
        if metric=="RED_CARDS_FT": packages += [attach_schema(count_package(metric,frame,"phase5","full",strength,kind), eligibility_version="phase_5_red_frozen_v1") for kind in ("poisson","nb")]
        else:
            package = attach_schema(count_package(metric,frame,"phase5","full",strength,"nb"), eligibility_version=(tackles_policy or {"eligibility_version":"phase_5_frozen_v1"})["eligibility_version"])
            if tackles_policy is not None:
                package["eligibility_policy"] = tackles_policy
            packages.append(package)
    goals=future(load_rows(container,before=BOUNDARY)); packages.extend(attach_schema(package, eligibility_version="phase_2_goal_ft_frozen_v1") for package in goal_ft_packages(goals))
    halves=future(load_half(container)); packages.extend(attach_schema(package, eligibility_version="phase_6_1_goal_1h_frozen_v1") for package in goal_1h_packages(halves))
    for package in packages:
        package["code_hash"]=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(); package["package_hash"]=package_hash(package)
        (package_dir/f"{package['deployment_package_id']}.json").write_text(json.dumps(package,sort_keys=True,default=jsonable),encoding="utf-8")
    manifest={"status":"DEPLOYMENT_PACKAGES_BUILT_RESEARCH_ONLY","freeze_boundary":FREEZE_BOUNDARY,"packages":[{key:item[key] for key in ("deployment_package_id","family","candidate","package_hash","dataset_hash","max_training_kickoff","training_rows")} for item in packages]}
    manifest["manifest_hash"]=package_hash(manifest); (output/"deployment_manifest.json").write_text(json.dumps(manifest,sort_keys=True),encoding="utf-8"); return manifest


if __name__=="__main__": print(json.dumps(build(),indent=2))
