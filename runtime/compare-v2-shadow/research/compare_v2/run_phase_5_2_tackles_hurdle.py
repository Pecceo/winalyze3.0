"""Targeted Phase 5.2 TACKLES comparison: existing ZINB versus hurdle-NB."""
from __future__ import annotations
import argparse, math
from pathlib import Path
import numpy as np
import pandas as pd
from run_phase_5_research import load, FOLDS
from run_statistics_research import build_point_in_time_features, fit_poisson_ridge, estimate_nb_alpha, feature_indices, log_probability, probability_zero
from run_phase_4_research import cluster_pairs

def logistic_fit(x,y,penalty=2.):
    scale=np.maximum(x.std(0),1e-6); mean=x.mean(0); design=np.c_[np.ones(len(x)),(x-mean)/scale]; beta=np.zeros(design.shape[1])
    for _ in range(60):
        p=1/(1+np.exp(-np.clip(design@beta,-30,30))); w=np.maximum(p*(1-p),1e-6); ridge=np.diag(np.r_[0.,np.repeat(penalty,design.shape[1]-1)])
        step=np.linalg.solve(design.T@(design*w[:,None])+ridge,design.T@(y-p)-ridge@beta); beta+=step
        if np.max(abs(step))<1e-7: break
    return mean,scale,beta
def logistic_predict(x,fit):
    mean,scale,beta=fit; return 1/(1+np.exp(-np.clip(np.c_[np.ones(len(x)),(x-mean)/scale]@beta,-30,30)))
def pmf(y,mu,a): return np.exp(log_probability(y,mu,a))
def hnb_rows(rows,features,names,diag):
    out=[]; subset=feature_indices(names,'full')
    for fold,(end,testend) in enumerate(FOLDS,1):
        tr=(rows.kickoff<end).to_numpy(); te=((rows.kickoff>=end)&(rows.kickoff<testend)).to_numpy(); xtr=features[tr][:,subset]; xte=features[te][:,subset]
        if not tr.any() or not te.any(): continue
        for side in ('home','away'):
            y=rows.loc[tr,f'target_{side}'].to_numpy(float); zero=(y==0).astype(float); zfit=logistic_fit(xtr,zero); q=logistic_predict(xte,zfit)
            pos=y>0; model=fit_poisson_ridge(xtr[pos],y[pos]); mu=model.predict_mean(xte); alpha=estimate_nb_alpha(y[pos],model.predict_mean(xtr[pos])); ytest=rows.loc[te,f'target_{side}'].to_numpy(float); p0=probability_zero(mu,alpha)
            logp=np.where(ytest==0,np.log(np.maximum(q,1e-12)),np.log(np.maximum(1-q,1e-12))+log_probability(ytest,mu,alpha)-np.log(np.maximum(1-p0,1e-12)))
            expected=(1-q)*mu/np.maximum(1-p0,1e-12)
            for i,row in enumerate(rows.loc[te].itertuples(index=False)):
                out.append({'fold':fold,'fixture_id':row.fixture_id,'side':side,'league_id':row.league_id,'league_name':row.league_name,'season_id':row.season_id,'actual':ytest[i],'mean':expected[i],'zero_probability':q[i],'alpha':alpha,'logp':logp[i],'early_season':diag.loc[te,'league_season_history'].iloc[i]<=np.quantile(diag.loc[tr,'league_season_history'],.2),'low_history':diag.loc[te,['home_history','away_history']].min(axis=1).iloc[i]<=np.quantile(diag.loc[tr,['home_history','away_history']].min(axis=1),.2)})
    return pd.DataFrame(out)
def main():
 p=argparse.ArgumentParser();p.add_argument('--container',default='winalyze-research-only-pg');p.add_argument('--output',default='research/compare_v2/phase_5_2_artifacts');a=p.parse_args(); frames,_=load(a.container); rows=frames['TACKLES_FT']; features,names,diag=build_point_in_time_features(rows); h=hnb_rows(rows,features,names,diag);out=Path(a.output);out.mkdir(parents=True,exist_ok=True);h.to_csv(out/'hurdle_nb_side_predictions.csv',index=False)
 # Same OOF fixture score form as the other models.
 fixture=h.groupby(['fold','fixture_id','league_id','league_name','season_id','early_season','low_history'],as_index=False).agg(log_score=('logp',lambda x:-x.mean()),actual_home=('actual','first'),predicted_home=('mean','first'),alpha_home=('alpha','first'))
 fixture['metric']='TACKLES_FT';fixture['model']='hurdle_negative_binomial';fixture['actual_away']=0;fixture['predicted_away']=0.;fixture['alpha_away']=0.;fixture['data_insufficient']=False
 raw=pd.read_csv('research/compare_v2/phase_5_artifacts/walk_forward_predictions.csv',low_memory=False);z=raw[(raw.metric=='TACKLES_FT')&(raw.model=='zero_inflated_team_nb')].copy();pair=pd.concat([z,fixture],ignore_index=True,sort=False);cluster_pairs(pair).to_csv(out/'paired_zinb_vs_hurdle.csv',index=False)
 records=[]
 for name,x in [('zinb',z),('hurdle_nb',fixture)]:
  if name=='zinb':
   actual=np.r_[x.actual_home,x.actual_away]; mean=np.r_[(1-x.zero_inflation_home)*x.predicted_home,(1-x.zero_inflation_away)*x.predicted_away]; zp=np.r_[x.zero_inflation_home+(1-x.zero_inflation_home)*probability_zero(x.predicted_home,x.alpha_home),x.zero_inflation_away+(1-x.zero_inflation_away)*probability_zero(x.predicted_away,x.alpha_away)]
  else: actual=h.actual.to_numpy();mean=h['mean'].to_numpy();zp=h.zero_probability.to_numpy()
  for scope,mask in [('global',np.ones(len(actual),bool)),('early_season',np.r_[x.early_season,x.early_season] if name=='zinb' else h.early_season.to_numpy()),('low_history',np.r_[x.low_history,x.low_history] if name=='zinb' else h.low_history.to_numpy())]: records.append({'model':name,'scope':scope,'n':mask.sum(),'observed_mean':actual[mask].mean(),'predicted_mean':mean[mask].mean(),'mean_gap':mean[mask].mean()-actual[mask].mean(),'observed_zero':(actual[mask]==0).mean(),'predicted_zero':zp[mask].mean(),'mean_log_score':x.log_score.mean() if name=='zinb' else fixture.log_score.mean()})
 pd.DataFrame(records).to_csv(out/'comparison_calibration.csv',index=False);print(pd.DataFrame(records).to_string(index=False))
if __name__=='__main__':main()
