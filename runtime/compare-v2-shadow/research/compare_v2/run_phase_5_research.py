"""Phase 5 local research-only walk-forward for SAVES/TACKLES/OFFSIDES/REDS."""
from __future__ import annotations
import argparse, hashlib, io, json, math, subprocess
from pathlib import Path
import numpy as np
import pandas as pd

from run_statistics_research import build_point_in_time_features, estimate_nb_alpha, feature_indices, fit_poisson_ridge, league_baseline, log_probability, probability_zero
from run_phase_4_research import FOLDS, calibration, cluster_pairs, count_predictions, stability

METRICS=("SAVES_FT","TACKLES_FT","OFFSIDES_FT","RED_CARDS_FT")
FORBIDDEN=("prediction","odds","legacy","shadow","inference","xg")
QUERY="""
with selected as (
 select i.import_id from compare_v2.research_phase5_imports i join compare_v2.research_phase5_dataset_runs r using(import_id)
 where i.classification='research_only' group by i.import_id,i.imported_at having count(distinct r.metric_key)=4 order by i.imported_at desc limit 1
)
select i.import_id,i.source_revision_set_hash,r.metric_key,r.run_id,r.dataset_hash,d.fixture_id,d.kickoff,d.league_id,d.league_name,d.season_id,d.home_team_id,d.away_team_id,d.target_home,d.target_away,d.raw_fixture_hash,d.raw_statistic_hash,d.raw_league_hash,s.shots_on_target_home,s.shots_on_target_away
from selected join compare_v2.research_phase5_imports i using(import_id) join compare_v2.research_phase5_dataset_runs r using(import_id) join compare_v2.research_phase5_dataset_rows d on d.run_id=r.run_id join compare_v2.research_phase5_raw_statistics s on s.import_id=i.import_id and s.fixture_id=d.fixture_id where d.eligible order by r.metric_key,d.kickoff,d.fixture_id
"""

def load(container):
 if any(x in QUERY.lower() for x in FORBIDDEN): raise RuntimeError('forbidden source in Phase 5 query')
 result=subprocess.run(['docker','exec',container,'psql','-X','-A','-t','-F','\t','-U','research_owner','-d','research','-c',QUERY],capture_output=True,text=True,check=True)
 cols=['import_id','source_revision_set_hash','metric','run_id','dataset_hash','fixture_id','kickoff','league_id','league_name','season_id','home_team_id','away_team_id','target_home','target_away','raw_fixture_hash','raw_statistic_hash','raw_league_hash','sot_home','sot_away']
 data=pd.read_csv(io.StringIO(result.stdout),sep='\t',names=cols,header=None)
 if data.empty or set(data.metric.unique())!=set(METRICS) or data.import_id.nunique()!=1: raise RuntimeError('incomplete immutable Phase 5 snapshot set')
 data.kickoff=pd.to_datetime(data.kickoff,utc=True)
 for c in ['fixture_id','league_id','season_id','home_team_id','away_team_id','target_home','target_away','sot_home','sot_away']: data[c]=pd.to_numeric(data[c],errors='raise').astype(int)
 frames={m:g.sort_values(['kickoff','fixture_id'],kind='stable').reset_index(drop=True) for m,g in data.groupby('metric',sort=False)}
 return frames,{'import_id':str(data.import_id.iloc[0]),'source_revision_set_hash':str(data.source_revision_set_hash.iloc[0]),'runs':{m:{'run_id':str(g.run_id.iloc[0]),'dataset_hash':str(g.dataset_hash.iloc[0]),'rows':len(g)} for m,g in frames.items()}}

def blend(candidate,base,h,strength):
 w=h/(h+strength) if strength>0 else (h>0).astype(float); return w*candidate+(1-w)*base

def structural_saves(rows,features,diagnostics,sot_features):
 """Forecast opponent SOT then apply a shrinked empirical save/SOT rate; no identity is imposed."""
 out=[]
 for fold,(train_end,test_end) in enumerate(FOLDS,1):
  train=(rows.kickoff<train_end).to_numpy(); test=((rows.kickoff>=train_end)&(rows.kickoff<test_end)).to_numpy()
  if not train.any() or not test.any(): continue
  base_h,base_a=league_baseline(rows.loc[train],rows.loc[test]); h=diagnostics.loc[test,['home_history','away_history']].min(axis=1).to_numpy(float)
  # SOT model uses its own point-in-time target history, not the SAVE target history.
  sot_h=fit_poisson_ridge(sot_features[train],rows.loc[train,'sot_home'].to_numpy(float)).predict_mean(sot_features[test])
  sot_a=fit_poisson_ridge(sot_features[train],rows.loc[train,'sot_away'].to_numpy(float)).predict_mean(sot_features[test])
  global_h=(rows.loc[train,'target_home'].sum()+8*base_h.mean())/(rows.loc[train,'sot_away'].sum()+8)
  global_a=(rows.loc[train,'target_away'].sum()+8*base_a.mean())/(rows.loc[train,'sot_home'].sum()+8)
  home_rates=rows.loc[train].groupby('home_team_id')[['target_home','sot_away']].sum(); away_rates=rows.loc[train].groupby('away_team_id')[['target_away','sot_home']].sum()
  rate_h=[]; rate_a=[]
  for row in rows.loc[test].itertuples(index=False):
   a=home_rates.loc[row.home_team_id] if row.home_team_id in home_rates.index else None; b=away_rates.loc[row.away_team_id] if row.away_team_id in away_rates.index else None
   rate_h.append(((a.target_home if a is not None else 0)+12*global_h)/((a.sot_away if a is not None else 0)+12))
   rate_a.append(((b.target_away if b is not None else 0)+12*global_a)/((b.sot_home if b is not None else 0)+12))
  mh=blend(sot_a*np.asarray(rate_h),base_h,h,3.0); ma=blend(sot_h*np.asarray(rate_a),base_a,h,3.0)
  ah,aa=rows.loc[test,'target_home'].to_numpy(float),rows.loc[test,'target_away'].to_numpy(float)
  early_cut=float(np.quantile(diagnostics.loc[train,'league_season_history'],.2)); low_cut=float(np.quantile(diagnostics.loc[train,['home_history','away_history']].min(axis=1),.2))
  for i,row in enumerate(rows.loc[test].itertuples(index=False)):
   out.append({'metric':'SAVES_FT','fold':fold,'model':'structural_opponent_sot_poisson','fixture_id':row.fixture_id,'kickoff':row.kickoff,'league_id':row.league_id,'league_name':row.league_name,'season_id':row.season_id,'actual_home':ah[i],'actual_away':aa[i],'predicted_home':mh[i],'predicted_away':ma[i],'alpha_home':0.,'alpha_away':0.,'log_score':float(-(log_probability(np.array([ah[i]]),np.array([mh[i]]),0)[0]+log_probability(np.array([aa[i]]),np.array([ma[i]]),0)[0])/2),'early_season':diagnostics.loc[test,'league_season_history'].iloc[i]<=early_cut,'low_history':h[i]<=low_cut,'data_insufficient':h[i]==0,'saves_sot_mismatch':bool(ah[i]>row.sot_away or aa[i]>row.sot_home)})
 return pd.DataFrame(out)

def zinb_candidate(metric,rows,features,names,diag):
 """Candidate only when training-fold excess individual zero remains after eligibility."""
 out=[]
 for fold,(train_end,test_end) in enumerate(FOLDS,1):
  train=(rows.kickoff<train_end).to_numpy(); test=((rows.kickoff>=train_end)&(rows.kickoff<test_end)).to_numpy()
  if not train.any() or not test.any(): continue
  base_h,base_a=league_baseline(rows.loc[train],rows.loc[test]); h=diag.loc[test,['home_history','away_history']].min(axis=1).to_numpy(float); subset=feature_indices(names,'full')
  hm=fit_poisson_ridge(features[train][:,subset],rows.loc[train,'target_home'].to_numpy(float)); am=fit_poisson_ridge(features[train][:,subset],rows.loc[train,'target_away'].to_numpy(float))
  mh=blend(hm.predict_mean(features[test][:,subset]),base_h,h,3.0); ma=blend(am.predict_mean(features[test][:,subset]),base_a,h,3.0)
  ah,aa=rows.loc[train,'target_home'].to_numpy(float),rows.loc[train,'target_away'].to_numpy(float); alh=estimate_nb_alpha(ah,hm.predict_mean(features[train][:,subset])); ala=estimate_nb_alpha(aa,am.predict_mean(features[train][:,subset]))
  zero_h=probability_zero(hm.predict_mean(features[train][:,subset]),alh).mean(); zero_a=probability_zero(am.predict_mean(features[train][:,subset]),ala).mean()
  pi_h=max(0.,(np.mean(ah==0)-zero_h)/max(1-zero_h,1e-9)); pi_a=max(0.,(np.mean(aa==0)-zero_a)/max(1-zero_a,1e-9))
  if max(pi_h,pi_a)<.001: continue
  early=float(np.quantile(diag.loc[train,'league_season_history'],.2)); low=float(np.quantile(diag.loc[train,['home_history','away_history']].min(axis=1),.2)); actual_h,actual_a=rows.loc[test,'target_home'].to_numpy(float),rows.loc[test,'target_away'].to_numpy(float)
  def zl(y,mean,alpha,pi):
   raw=log_probability(y,mean,alpha); return np.where(y==0,np.log(pi+(1-pi)*np.exp(raw)),np.log(1-pi)+raw)
  for i,row in enumerate(rows.loc[test].itertuples(index=False)):
   out.append({'metric':metric,'fold':fold,'model':'zero_inflated_team_nb','fixture_id':row.fixture_id,'kickoff':row.kickoff,'league_id':row.league_id,'league_name':row.league_name,'season_id':row.season_id,'actual_home':actual_h[i],'actual_away':actual_a[i],'predicted_home':mh[i],'predicted_away':ma[i],'alpha_home':alh,'alpha_away':ala,'zero_inflation_home':pi_h,'zero_inflation_away':pi_a,'log_score':float(-(zl(np.array([actual_h[i]]),np.array([mh[i]]),alh,pi_h)[0]+zl(np.array([actual_a[i]]),np.array([ma[i]]),ala,pi_a)[0])/2),'early_season':diag.loc[test,'league_season_history'].iloc[i]<=early,'low_history':h[i]<=low,'data_insufficient':h[i]==0})
 return pd.DataFrame(out)

def event_reliability(pred):
 records=[]
 for (metric,model),g in pred.groupby(['metric','model']):
  p=1-probability_zero(g.predicted_home.to_numpy(float),g.alpha_home.to_numpy(float))*probability_zero(g.predicted_away.to_numpy(float),g.alpha_away.to_numpy(float)); y=((g.actual_home+g.actual_away)>0).astype(float).to_numpy(); buckets=pd.qcut(p,q=min(10,len(np.unique(p))),duplicates='drop')
  records.append({'metric':metric,'model':model,'scope':'global','n':len(g),'predicted_any':p.mean(),'observed_any':y.mean(),'brier':np.square(p-y).mean()})
  for bucket,idx in pd.Series(buckets).groupby(buckets,observed=True).groups.items():
   ix=np.asarray(list(idx)); records.append({'metric':metric,'model':model,'scope':'reliability_bucket','bucket':str(bucket),'n':len(ix),'predicted_any':p[ix].mean(),'observed_any':y[ix].mean(),'brier':np.square(p[ix]-y[ix]).mean()})
 return pd.DataFrame(records)

def red_any_bernoulli_baseline(rows, diagnostics):
 """Separate, shrinked Bernoulli baseline for the rare-event any-red target."""
 out=[]
 for fold,(train_end,test_end) in enumerate(FOLDS,1):
  train=(rows.kickoff<train_end).to_numpy(); test=((rows.kickoff>=train_end)&(rows.kickoff<test_end)).to_numpy()
  if not train.any() or not test.any(): continue
  train_rows,test_rows=rows.loc[train],rows.loc[test]; ytrain=((train_rows.target_home+train_rows.target_away)>0).astype(float)
  global_rate=(ytrain.sum()+10*.15)/(len(ytrain)+10); grouped=train_rows.assign(any_red=ytrain.to_numpy()).groupby(['league_id','season_id']).any_red.agg(['sum','count'])
  early=float(np.quantile(diagnostics.loc[train,'league_season_history'],.2)); low=float(np.quantile(diagnostics.loc[train,['home_history','away_history']].min(axis=1),.2))
  for i,row in enumerate(test_rows.itertuples(index=False)):
   key=(row.league_id,row.season_id); total=float(grouped.loc[key,'sum']) if key in grouped.index else 0.; n=float(grouped.loc[key,'count']) if key in grouped.index else 0.; prob=(total+12*global_rate)/(n+12); actual=float(row.target_home+row.target_away>0)
   out.append({'fold':fold,'fixture_id':row.fixture_id,'league_id':row.league_id,'league_name':row.league_name,'season_id':row.season_id,'actual_any_red':actual,'predicted_any_red':prob,'log_loss':-(actual*math.log(max(prob,1e-12))+(1-actual)*math.log(max(1-prob,1e-12))),'brier':(actual-prob)**2,'early_season':diagnostics.loc[test,'league_season_history'].iloc[i]<=early,'low_history':diagnostics.loc[test,['home_history','away_history']].min(axis=1).iloc[i]<=low})
 return pd.DataFrame(out)

def main():
 p=argparse.ArgumentParser(); p.add_argument('--container',default='winalyze-research-only-pg'); p.add_argument('--output',default='research/compare_v2/phase_5_artifacts'); a=p.parse_args(); frames,meta=load(a.container); matrices={m:build_point_in_time_features(x) for m,x in frames.items()}
 preds=[]; policies=[]
 for metric in METRICS:
  pred,policy=count_predictions(metric,frames[metric],*matrices[metric]); preds.append(pred); policies.append(policy)
  if metric in ('TACKLES_FT','OFFSIDES_FT','RED_CARDS_FT'):
   z=zinb_candidate(metric,frames[metric],*matrices[metric]);
   if not z.empty: preds.append(z)
 saves_sot=frames['SAVES_FT'].copy(); saves_sot[['target_home','target_away']]=saves_sot[['sot_home','sot_away']]; sot_features,_,_=build_point_in_time_features(saves_sot)
 structural=structural_saves(frames['SAVES_FT'],matrices['SAVES_FT'][0],matrices['SAVES_FT'][2],sot_features); preds.append(structural)
 pred=pd.concat(preds,ignore_index=True); out=Path(a.output); out.mkdir(parents=True,exist_ok=True)
 # Explicit evidence artifact for the exact exclusions, derived from the immutable TACKLES snapshot.
 q="select d.fixture_id,d.kickoff,d.league_id,d.league_name,d.season_id,d.exclusion_reason from compare_v2.research_phase5_dataset_rows d where d.run_id='%s' and d.exclusion_reason='documented_tackles_default_period' order by d.kickoff,d.fixture_id" % meta['runs']['TACKLES_FT']['run_id']
 raw=subprocess.run(['docker','exec',a.container,'psql','-X','-A','-t','-F','\t','-U','research_owner','-d','research','-c',q],capture_output=True,text=True,check=True).stdout
 pd.read_csv(io.StringIO(raw),sep='\t',names=['fixture_id','kickoff','league_id','league_name','season_id','reason'],header=None).to_csv(out/'tackles_excluded_fixtures.csv',index=False)
 # Bootstrap is reserved for the decision candidates and baseline.  Ablations
 # are evaluated separately below; pairing every ablation against every other
 # ablation would not add a selection decision and is computationally wasteful.
 paired_models={'league_poisson_baseline','league_negative_binomial','team_poisson','team_negative_binomial','structural_opponent_sot_poisson','zero_inflated_team_nb'}
 paired=pred[pred.model.isin(paired_models)]
 pred.to_csv(out/'walk_forward_predictions.csv',index=False); calibration(pred).to_csv(out/'calibration_mean.csv',index=False); event=event_reliability(pred); event.to_csv(out/'event_reliability.csv',index=False); cluster_pairs(paired).to_csv(out/'paired_cluster_bootstrap.csv',index=False); stability(pred).to_csv(out/'league_season_stability.csv',index=False); pd.concat(policies,ignore_index=True).to_csv(out/'history_policy.csv',index=False)
 red_base=red_any_bernoulli_baseline(frames['RED_CARDS_FT'],matrices['RED_CARDS_FT'][2]); red_base.to_csv(out/'red_any_bernoulli_baseline.csv',index=False)
 red_summary=pd.concat([pd.DataFrame([{'model':'league_any_red_bernoulli_baseline','fixtures':len(red_base),'log_loss':red_base.log_loss.mean(),'brier':red_base.brier.mean()}]),event[(event.metric=='RED_CARDS_FT')&(event.scope=='global')][['model','n','brier']].rename(columns={'n':'fixtures'})],ignore_index=True); red_summary.to_csv(out/'red_any_event_summary.csv',index=False)
 summary=pred.groupby(['metric','model'],as_index=False).agg(folds=('fold','nunique'),fixtures=('fixture_id','size'),mean_log_score=('log_score','mean'),data_insufficient=('data_insufficient','sum')); summary.to_csv(out/'summary.csv',index=False)
 slice_records=[]
 for (metric,model),g in pred.groupby(['metric','model']):
  for name,mask in {'all':np.ones(len(g),bool),'early_season':g.early_season.to_numpy(),'low_history':g.low_history.to_numpy()}.items():
   if mask.any(): slice_records.append({'metric':metric,'model':model,'slice':name,'fixtures':int(mask.sum()),'mean_log_score':g.loc[mask,'log_score'].mean()})
 pd.DataFrame(slice_records).to_csv(out/'history_slices.csv',index=False)
 sensitivity=structural.groupby('saves_sot_mismatch',as_index=False).agg(fixtures=('fixture_id','size'),structural_log_score=('log_score','mean')); direct=pred[(pred.metric=='SAVES_FT')&(pred.model=='team_negative_binomial')][['fixture_id','fold','log_score']].merge(structural[['fixture_id','fold','saves_sot_mismatch']],on=['fixture_id','fold']); direct.groupby('saves_sot_mismatch',as_index=False).agg(fixtures=('fixture_id','size'),direct_nb_log_score=('log_score','mean')).merge(sensitivity,on='saves_sot_mismatch').to_csv(out/'saves_sot_sensitivity.csv',index=False)
 meta.update({'research_only':True,'sources':['compare_v2.research_phase5_*'],'folds':[{'train_end':x.isoformat(),'test_end':y.isoformat()} for x,y in FOLDS],'prediction_hash':hashlib.sha256(pred.to_csv(index=False).encode()).hexdigest(),'notes':{'saves':'direct candidate retains SOT mismatches; structural candidate forecasts SOT and does not impose equality','tackles':'only pre-specified evidence-led 0-0 source periods excluded','red_cards':'any-red reliability computed from the joint home/away count distribution'}}); (out/'run_metadata.json').write_text(json.dumps(meta,indent=2),encoding='utf-8'); print(summary.to_string(index=False,float_format=lambda x:f'{x:.6f}'))
if __name__=='__main__': main()
