"""Phase 4 local, sports-time, research-only evaluation.

It reads only Phase 4 immutable snapshots.  No remote, shadow, inference,
legacy prediction, odds, xG, UI, or production relation is referenced.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import itertools
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import pandas as pd

from run_statistics_research import (
    build_point_in_time_features, estimate_nb_alpha, feature_indices,
    fit_poisson_ridge, history_blend, league_baseline, log_probability,
)


METRICS = ("FOULS_FT", "YELLOW_CARDS_FT", "POSSESSION_FT")
FOLDS = (
    (pd.Timestamp("2024-04-01T00:00:00Z"), pd.Timestamp("2024-10-01T00:00:00Z")),
    (pd.Timestamp("2024-10-01T00:00:00Z"), pd.Timestamp("2025-04-01T00:00:00Z")),
    (pd.Timestamp("2025-04-01T00:00:00Z"), pd.Timestamp("2025-10-01T00:00:00Z")),
    (pd.Timestamp("2025-10-01T00:00:00Z"), pd.Timestamp("2026-04-01T00:00:00Z")),
    (pd.Timestamp("2026-04-01T00:00:00Z"), pd.Timestamp("2026-09-08T00:00:00Z")),
)
FORBIDDEN = ("prediction", "odds", "legacy", "shadow", "inference", "xg")
DATA_QUERY = """
with selected as (
  select imported.import_id
  from compare_v2.research_phase4_imports imported
  join compare_v2.research_phase4_dataset_runs run using(import_id)
  where imported.classification='research_only'
  group by imported.import_id, imported.imported_at
  having count(distinct run.metric_key)=3
  order by imported.imported_at desc limit 1
)
select imported.import_id,imported.source_revision_set_hash,run.metric_key,run.run_id,run.dataset_hash,
       row.fixture_id,row.kickoff,row.league_id,row.league_name,row.season_id,row.home_team_id,row.away_team_id,
       row.target_home,row.target_away,row.raw_fixture_hash,row.raw_statistic_hash,row.raw_league_hash
from selected join compare_v2.research_phase4_imports imported using(import_id)
join compare_v2.research_phase4_dataset_runs run using(import_id)
join compare_v2.research_phase4_dataset_rows row on row.run_id=run.run_id
where row.eligible order by run.metric_key,row.kickoff,row.fixture_id
"""


def load(container: str) -> tuple[dict[str, pd.DataFrame], dict[str, object]]:
    lowered = DATA_QUERY.lower()
    if "research_phase4_dataset_rows" not in lowered or any(token in lowered for token in FORBIDDEN):
        raise RuntimeError("Phase 4 query violates research-only source contract")
    result = subprocess.run(
        ["docker", "exec", container, "psql", "-X", "-A", "-t", "-F", "\t", "-U", "research_owner", "-d", "research", "-c", DATA_QUERY],
        check=True, text=True, capture_output=True,
    )
    columns = ["import_id","source_revision_set_hash","metric","run_id","dataset_hash","fixture_id","kickoff","league_id","league_name","season_id","home_team_id","away_team_id","target_home","target_away","raw_fixture_hash","raw_statistic_hash","raw_league_hash"]
    frame = pd.read_csv(io.StringIO(result.stdout), sep="\t", names=columns, header=None)
    if frame.empty or set(frame.metric.unique()) != set(METRICS) or frame.import_id.nunique() != 1:
        raise RuntimeError("expected one complete immutable Phase 4 snapshot set")
    frame.kickoff = pd.to_datetime(frame.kickoff, utc=True)
    for column in ("fixture_id","league_id","season_id","home_team_id","away_team_id","target_home","target_away"):
        frame[column] = pd.to_numeric(frame[column], errors="raise").astype(int)
    frames = {metric: part.sort_values(["kickoff","fixture_id"], kind="stable").reset_index(drop=True) for metric, part in frame.groupby("metric", sort=False)}
    metadata = {"import_id": str(frame.import_id.iloc[0]), "source_revision_set_hash": str(frame.source_revision_set_hash.iloc[0]), "runs": {metric: {"run_id": str(part.run_id.iloc[0]), "dataset_hash": str(part.dataset_hash.iloc[0]), "rows": len(part)} for metric, part in frames.items()}}
    return frames, metadata


def mean_score(actual_h: np.ndarray, actual_a: np.ndarray, mean_h: np.ndarray, mean_a: np.ndarray, alpha_h: float, alpha_a: float) -> np.ndarray:
    return -(log_probability(actual_h, mean_h, alpha_h) + log_probability(actual_a, mean_a, alpha_a)) / 2


def history_blend(candidate: np.ndarray, baseline: np.ndarray, history: np.ndarray, strength: float) -> np.ndarray:
    """A zero-strength fit still falls back for a genuinely unseen team."""
    if strength <= 0:
        return np.where(history <= 0, baseline, candidate)
    weight = history / (history + strength)
    return weight * candidate + (1 - weight) * baseline


def tune_shrinkage(rows: pd.DataFrame, features: np.ndarray, diagnostics: pd.DataFrame, subset: np.ndarray) -> float:
    """Choose history shrinkage exclusively inside the outer training period."""
    if len(rows) < 50:
        return 0.0
    cutoff = rows.kickoff.iloc[max(1, int(len(rows) * .8) - 1)]
    train = (rows.kickoff < cutoff).to_numpy(); validation = ~train
    if not train.any() or not validation.any():
        return 0.0
    base_h, base_a = league_baseline(rows.loc[train], rows.loc[validation])
    home = fit_poisson_ridge(features[train][:, subset], rows.loc[train, "target_home"].to_numpy(float)).predict_mean(features[validation][:, subset])
    away = fit_poisson_ridge(features[train][:, subset], rows.loc[train, "target_away"].to_numpy(float)).predict_mean(features[validation][:, subset])
    history = diagnostics.loc[validation, ["home_history", "away_history"]].min(axis=1).to_numpy(float)
    actual_h, actual_a = rows.loc[validation, "target_home"].to_numpy(float), rows.loc[validation, "target_away"].to_numpy(float)
    choices = {}
    for strength in (0.0, 1.0, 3.0, 8.0, 20.0):
        choices[strength] = mean_score(actual_h, actual_a, history_blend(home, base_h, history, strength), history_blend(away, base_a, history, strength), 0.0, 0.0).mean()
    return min(choices, key=choices.get)


def cluster_pairs(predictions: pd.DataFrame) -> pd.DataFrame:
    rng = np.random.default_rng(20260908); records = []
    for metric, metric_rows in predictions.groupby("metric"):
        for left, right in itertools.combinations(sorted(metric_rows.model.unique()), 2):
            a = metric_rows[metric_rows.model == left][["fixture_id","fold","league_id","season_id","log_score"]]
            b = metric_rows[metric_rows.model == right][["fixture_id","fold","log_score"]]
            paired = a.merge(b, on=["fixture_id","fold"], suffixes=("_left","_right"), validate="one_to_one")
            if paired.empty: continue
            delta = paired.log_score_left - paired.log_score_right
            blocks = [part.to_numpy() for _, part in pd.DataFrame({"delta": delta, "league": paired.league_id, "season": paired.season_id}).groupby(["league","season"]).delta]
            draws = [np.concatenate([blocks[i] for i in rng.integers(0, len(blocks), len(blocks))]).mean() for _ in range(1000)]
            records.append({"metric":metric,"left_model":left,"right_model":right,"paired_rows":len(paired),"clusters":len(blocks),"delta_log_loss_left_minus_right":delta.mean(),"ci_low":np.quantile(draws,.025),"ci_high":np.quantile(draws,.975),"left_supported":np.quantile(draws,.975)<0,"indistinguishable":np.quantile(draws,.025)<=0<=np.quantile(draws,.975)})
    return pd.DataFrame(records)


def count_predictions(metric: str, rows: pd.DataFrame, features: np.ndarray, names: list[str], diag: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    predictions, policies = [], []
    for fold, (train_end, test_end) in enumerate(FOLDS, 1):
        train = (rows.kickoff < train_end).to_numpy(); test = ((rows.kickoff >= train_end) & (rows.kickoff < test_end)).to_numpy()
        if not train.any() or not test.any(): continue
        base_h, base_a = league_baseline(rows.loc[train], rows.loc[test])
        cases: dict[str, tuple[np.ndarray,np.ndarray,float,float]] = {"league_poisson_baseline": (base_h,base_a,0.0,0.0)}
        cases["league_negative_binomial"] = (base_h,base_a,estimate_nb_alpha(rows.loc[train,"target_home"].to_numpy(float), np.repeat(rows.loc[train,"target_home"].mean(),train.sum())),estimate_nb_alpha(rows.loc[train,"target_away"].to_numpy(float),np.repeat(rows.loc[train,"target_away"].mean(),train.sum())))
        history = diag.loc[test,["home_history","away_history"]].min(axis=1).to_numpy(float)
        threshold = float(np.quantile(diag.loc[train,["home_history","away_history"]].min(axis=1), .2))
        early_threshold = float(np.quantile(diag.loc[train,"league_season_history"], .2))
        for ablation in ("full","no_team","no_form","no_venue","no_interactions"):
            subset = feature_indices(names, ablation); strength = tune_shrinkage(rows.loc[train].reset_index(drop=True), features[train], diag.loc[train].reset_index(drop=True), subset)
            home_model = fit_poisson_ridge(features[train][:,subset],rows.loc[train,"target_home"].to_numpy(float)); away_model = fit_poisson_ridge(features[train][:,subset],rows.loc[train,"target_away"].to_numpy(float))
            mean_h = history_blend(home_model.predict_mean(features[test][:,subset]),base_h,history,strength); mean_a = history_blend(away_model.predict_mean(features[test][:,subset]),base_a,history,strength)
            label = "team_poisson" if ablation == "full" else f"ablation_{ablation}"
            cases[label] = (mean_h,mean_a,0.0,0.0)
            if ablation == "full":
                cases["team_negative_binomial"] = (mean_h,mean_a,estimate_nb_alpha(rows.loc[train,"target_home"].to_numpy(float),home_model.predict_mean(features[train][:,subset])),estimate_nb_alpha(rows.loc[train,"target_away"].to_numpy(float),away_model.predict_mean(features[train][:,subset])))
            policies.append({"metric":metric,"fold":fold,"ablation":ablation,"shrinkage_strength":strength,"low_history_training_q20":threshold,"early_season_training_q20":early_threshold})
        for model,(mean_h,mean_a,alpha_h,alpha_a) in cases.items():
            actual_h,actual_a=rows.loc[test,"target_home"].to_numpy(float),rows.loc[test,"target_away"].to_numpy(float)
            score=mean_score(actual_h,actual_a,mean_h,mean_a,alpha_h,alpha_a)
            for i,row in enumerate(rows.loc[test].itertuples(index=False)):
                predictions.append({"metric":metric,"fold":fold,"model":model,"fixture_id":row.fixture_id,"kickoff":row.kickoff,"league_id":row.league_id,"league_name":row.league_name,"season_id":row.season_id,"actual_home":actual_h[i],"actual_away":actual_a[i],"predicted_home":mean_h[i],"predicted_away":mean_a[i],"alpha_home":alpha_h,"alpha_away":alpha_a,"log_score":score[i],"early_season":diag.loc[test,"league_season_history"].iloc[i] <= early_threshold,"low_history":history[i] <= threshold,"data_insufficient":history[i] == 0})
    return pd.DataFrame(predictions),pd.DataFrame(policies)


def structural_yellow(yellow: pd.DataFrame, foul: pd.DataFrame, foul_features: np.ndarray) -> pd.DataFrame:
    joined = yellow.merge(foul[["fixture_id","kickoff","league_id","season_id","home_team_id","away_team_id","target_home","target_away"]], on=["fixture_id","kickoff","league_id","season_id","home_team_id","away_team_id"], suffixes=("","_foul"), validate="one_to_one")
    rows=[]
    for fold,(train_end,test_end) in enumerate(FOLDS,1):
        train=(joined.kickoff<train_end).to_numpy(); test=((joined.kickoff>=train_end)&(joined.kickoff<test_end)).to_numpy()
        if not train.any() or not test.any(): continue
        # A deliberately simple structural challenger: prior yellow-per-foul rate
        # plus a Foul forecast. Direct Yellow models remain equally eligible.
        rate_h=(joined.loc[train,"target_home"].sum()+12*.18)/(joined.loc[train,"target_home_foul"].sum()+12)
        rate_a=(joined.loc[train,"target_away"].sum()+12*.18)/(joined.loc[train,"target_away_foul"].sum()+12)
        xtrain=foul_features[np.isin(foul.fixture_id,joined.loc[train,"fixture_id"])]; xtest=foul_features[np.isin(foul.fixture_id,joined.loc[test,"fixture_id"]) ]
        fh=fit_poisson_ridge(xtrain,joined.loc[train,"target_home_foul"].to_numpy(float)).predict_mean(xtest); fa=fit_poisson_ridge(xtrain,joined.loc[train,"target_away_foul"].to_numpy(float)).predict_mean(xtest)
        actual_h,actual_a=joined.loc[test,"target_home"].to_numpy(float),joined.loc[test,"target_away"].to_numpy(float)
        score=mean_score(actual_h,actual_a,fh*rate_h,fa*rate_a,0.0,0.0)
        for i,row in enumerate(joined.loc[test].itertuples(index=False)):
            rows.append({"metric":"YELLOW_CARDS_FT","fold":fold,"model":"structural_fouls_to_yellow_poisson","fixture_id":row.fixture_id,"kickoff":row.kickoff,"league_id":row.league_id,"league_name":row.league_name,"season_id":row.season_id,"actual_home":actual_h[i],"actual_away":actual_a[i],"predicted_home":fh[i]*rate_h,"predicted_away":fa[i]*rate_a,"alpha_home":0.0,"alpha_away":0.0,"log_score":score[i],"early_season":False,"low_history":False,"data_insufficient":False})
    return pd.DataFrame(rows)


def sigmoid(values: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-np.clip(values, -30, 30)))


def beta_concentration(training_share: np.ndarray) -> float:
    """Method-of-moments dispersion, fitted only from the outer training fold."""
    mean = float(np.mean(training_share)); variance = max(float(np.var(training_share)), 1e-8)
    return max(1e-3, mean * (1 - mean) / variance - 1)


def beta_negative_log_density(actual_share: np.ndarray, predicted_share: np.ndarray, concentration: float) -> np.ndarray:
    actual = np.clip(actual_share, 1e-4, 1 - 1e-4); predicted = np.clip(predicted_share, 1e-4, 1 - 1e-4)
    alpha = predicted * concentration; beta = (1 - predicted) * concentration
    log_beta = np.vectorize(math.lgamma)(alpha) + np.vectorize(math.lgamma)(beta) - math.lgamma(concentration)
    return -(alpha - 1) * np.log(actual) - (beta - 1) * np.log(1 - actual) + log_beta


def share_baseline(train: pd.DataFrame, test: pd.DataFrame) -> np.ndarray:
    global_share=(train.target_home.sum()+5000)/(train.target_home.sum()+train.target_away.sum()+10000)
    grouped=train.assign(share=train.target_home/(train.target_home+train.target_away)).groupby(["league_id","season_id"]).share.agg(["sum","count"])
    return np.asarray([(grouped.loc[(r.league_id,r.season_id),"sum"]+10*global_share)/(grouped.loc[(r.league_id,r.season_id),"count"]+10) if (r.league_id,r.season_id) in grouped.index else global_share for r in test.itertuples(index=False)])


def possession_predictions(rows: pd.DataFrame, features: np.ndarray, names: list[str], diag: pd.DataFrame) -> tuple[pd.DataFrame,pd.DataFrame]:
    out=[]; policies=[]
    for fold,(train_end,test_end) in enumerate(FOLDS,1):
        train=(rows.kickoff<train_end).to_numpy(); test=((rows.kickoff>=train_end)&(rows.kickoff<test_end)).to_numpy()
        if not train.any() or not test.any(): continue
        actual=rows.target_home.to_numpy(float)/100; base=share_baseline(rows.loc[train],rows.loc[test]); concentration=beta_concentration(actual[train])
        history=diag.loc[test,["home_history","away_history"]].min(axis=1).to_numpy(float); threshold=float(np.quantile(diag.loc[train,["home_history","away_history"]].min(axis=1),.2)); early_threshold=float(np.quantile(diag.loc[train,"league_season_history"],.2))
        cases={"league_share_baseline":base}
        for ablation in ("full","no_team","no_form","no_venue","no_interactions"):
            subset=feature_indices(names,ablation); xtr=features[train][:,subset]; xte=features[test][:,subset]
            centre=xtr.mean(axis=0); scale=np.maximum(xtr.std(axis=0),1e-6); xtr=(xtr-centre)/scale; xte=(xte-centre)/scale
            target=np.log(np.clip(actual[train],.001,.999)/(1-np.clip(actual[train],.001,.999)))
            design=np.column_stack([np.ones(len(xtr)),xtr]); ridge=np.diag(np.r_[0.,np.repeat(2.,design.shape[1]-1)]); coef=np.linalg.solve(design.T@design+ridge,design.T@target)
            candidate=sigmoid(np.column_stack([np.ones(len(xte)),xte])@coef); strength=0.0 if len(rows.loc[train])<50 else 3.0
            cases["team_logit_ridge" if ablation=="full" else f"ablation_{ablation}"]=history_blend(candidate,base,history,strength)
            policies.append({"metric":"POSSESSION_FT","fold":fold,"ablation":ablation,"shrinkage_strength":strength,"low_history_training_q20":threshold,"early_season_training_q20":early_threshold})
        for model,home in cases.items():
            score=beta_negative_log_density(actual[test],home,concentration); test_rows=rows.loc[test]
            for i,row in enumerate(test_rows.itertuples(index=False)):
                out.append({"metric":"POSSESSION_FT","fold":fold,"model":model,"fixture_id":row.fixture_id,"kickoff":row.kickoff,"league_id":row.league_id,"league_name":row.league_name,"season_id":row.season_id,"actual_home":row.target_home,"actual_away":row.target_away,"predicted_home":100*home[i],"predicted_away":100*(1-home[i]),"alpha_home":concentration,"alpha_away":concentration,"log_score":score[i],"early_season":diag.loc[test,"league_season_history"].iloc[i]<=early_threshold,"low_history":history[i]<=threshold,"data_insufficient":history[i]==0})
    return pd.DataFrame(out),pd.DataFrame(policies)


def calibration(predictions: pd.DataFrame) -> pd.DataFrame:
    records=[]
    for (metric,model),group in predictions.groupby(["metric","model"]):
        sides=pd.concat([group[["predicted_home","actual_home"]].rename(columns={"predicted_home":"prediction","actual_home":"actual"}),group[["predicted_away","actual_away"]].rename(columns={"predicted_away":"prediction","actual_away":"actual"})])
        for scope,mask in {"global":np.ones(len(group),bool),"early_season":group.early_season.to_numpy(),"low_history":group.low_history.to_numpy()}.items():
            scoped=group.loc[mask]
            if scoped.empty: continue
            values=pd.concat([scoped[["predicted_home","actual_home"]].rename(columns={"predicted_home":"prediction","actual_home":"actual"}),scoped[["predicted_away","actual_away"]].rename(columns={"predicted_away":"prediction","actual_away":"actual"})])
            records.append({"metric":metric,"model":model,"scope":scope,"n":len(values),"predicted_mean":values.prediction.mean(),"observed_mean":values.actual.mean(),"mean_gap":values.prediction.mean()-values.actual.mean(),"brier_or_scaled_mse":np.square(values.prediction-values.actual).mean()})
        sides["bucket"]=pd.qcut(sides.prediction,q=min(10,sides.prediction.nunique()),duplicates="drop")
        for bucket,part in sides.groupby("bucket",observed=True): records.append({"metric":metric,"model":model,"scope":"reliability_bucket","bucket":str(bucket),"n":len(part),"predicted_mean":part.prediction.mean(),"observed_mean":part.actual.mean(),"mean_gap":part.prediction.mean()-part.actual.mean(),"brier_or_scaled_mse":np.square(part.prediction-part.actual).mean()})
    return pd.DataFrame(records)


def stability(predictions: pd.DataFrame) -> pd.DataFrame:
    return predictions.groupby(["metric","model","league_id","league_name","season_id"],as_index=False).agg(fixtures=("fixture_id","size"),mean_log_score=("log_score","mean"),early_season=("early_season","sum"),low_history=("low_history","sum"),data_insufficient=("data_insufficient","sum"))


def main() -> None:
    parser=argparse.ArgumentParser(); parser.add_argument("--container",default="winalyze-research-only-pg"); parser.add_argument("--output",default="research/compare_v2/phase_4_artifacts"); args=parser.parse_args()
    frames,metadata=load(args.container); matrices={metric:build_point_in_time_features(frame) for metric,frame in frames.items()}
    foul_pred,foul_policy=count_predictions("FOULS_FT",frames["FOULS_FT"],*matrices["FOULS_FT"])
    yellow_pred,yellow_policy=count_predictions("YELLOW_CARDS_FT",frames["YELLOW_CARDS_FT"],*matrices["YELLOW_CARDS_FT"])
    structural=structural_yellow(frames["YELLOW_CARDS_FT"],frames["FOULS_FT"],matrices["FOULS_FT"][0])
    structural=structural.drop(columns=["early_season","low_history","data_insufficient"]).merge(yellow_pred[yellow_pred.model=="team_poisson"][["fixture_id","fold","early_season","low_history","data_insufficient"]],on=["fixture_id","fold"],how="left",validate="one_to_one")
    possession_pred,possession_policy=possession_predictions(frames["POSSESSION_FT"],*matrices["POSSESSION_FT"])
    predictions=pd.concat([foul_pred,yellow_pred,structural,possession_pred],ignore_index=True)
    output=Path(args.output); output.mkdir(parents=True,exist_ok=True)
    pairs=cluster_pairs(predictions); cal=calibration(predictions); stable=stability(predictions); policy=pd.concat([foul_policy,yellow_policy,possession_policy],ignore_index=True)
    summary=predictions.groupby(["metric","model"],as_index=False).agg(folds=("fold","nunique"),fixtures=("fixture_id","size"),mean_log_score=("log_score","mean"),data_insufficient=("data_insufficient","sum"))
    predictions.to_csv(output/"walk_forward_predictions.csv",index=False); summary.to_csv(output/"summary.csv",index=False); pairs.to_csv(output/"paired_cluster_bootstrap.csv",index=False); cal.to_csv(output/"calibration.csv",index=False); stable.to_csv(output/"league_season_stability.csv",index=False); policy.to_csv(output/"history_policy.csv",index=False)
    (output/"run_metadata.json").write_text(json.dumps({"research_only":True,"provenance":metadata,"folds":[{"train_end":a.isoformat(),"test_end":b.isoformat()} for a,b in FOLDS],"prediction_hash":hashlib.sha256(predictions.to_csv(index=False).encode()).hexdigest(),"notes":{"possession":"home share is modeled directly; away prediction is exactly 100-home","yellow_structural":"evaluated only where the independent FOULS snapshot is eligible"}},indent=2),encoding="utf-8")
    print(summary.to_string(index=False,float_format=lambda x:f"{x:.6f}")); print(f"artifacts={output.resolve()}")


if __name__=="__main__": main()
