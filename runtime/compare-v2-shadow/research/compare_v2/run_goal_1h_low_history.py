#!/usr/bin/env python3
"""Phase 6.1.1: one permitted uncertainty-aware blend for Goal 1H.

It reads the immutable local sports-time snapshot only.  Tau is selected in a
chronological inner split of each outer training fold; outer OOF labels never
select tau.  It changes no DB state and no frozen FT engine.
"""
from __future__ import annotations
import argparse, hashlib, json, math
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import pandas as pd
from run_goal_1h_research import (CLASSES,C2I,LINES_MATCH,LINES_TEAM,baseline,features,cluster_bootstrap_delta,folds,load,fit_pois,fit_soft,one_x_two,tail,logloss,brier,nll_count,rel,ece,select_alpha)

# `features` returns pre-match venue histories: [league, home venue, away venue].
TAU_CANDIDATES=(0.25,0.5,1.0,2.0,4.0,8.0,16.0)

def n_eff(history: np.ndarray) -> np.ndarray:
    """Harmonic evidence from home and away venue histories; zero is decisive."""
    h=history[:,1].astype(float); a=history[:,2].astype(float)
    out=np.zeros(len(h)); np.divide(2*h*a,h+a,out=out,where=(h>0)&(a>0)); return out
def blend(g,b,w): return np.exp(w*np.log(np.maximum(g,1e-12))+(1-w)*np.log(np.maximum(b,1e-12)))
def count_score(h,a,yh,ya):
    return -(yh*np.log(np.maximum(h,1e-12))-h-np.vectorize(math.lgamma)(yh+1)+ya*np.log(np.maximum(a,1e-12))-a-np.vectorize(math.lgamma)(ya+1))
def team_history_details(d):
    """Diagnostic raw-only histories, withheld for every same-kickoff batch."""
    total={}; current={}; league={}; venue_h={}; venue_a={}; out=[]
    def g(x,k): return x.get(k,0)
    for _,batch in d.groupby('kickoff',sort=False):
        for r in batch.itertuples(index=False):
            hk=(r.home_team_id,r.league_id,r.season_id); ak=(r.away_team_id,r.league_id,r.season_id)
            out.append({'fixture_id':int(r.fixture_id),'home_total_prior':g(total,r.home_team_id),'away_total_prior':g(total,r.away_team_id),'home_current_season_prior':g(current,hk),'away_current_season_prior':g(current,ak),'home_same_league_prior':g(league,(r.home_team_id,r.league_id)),'away_same_league_prior':g(league,(r.away_team_id,r.league_id)),'home_venue_prior':g(venue_h,r.home_team_id),'away_venue_prior':g(venue_a,r.away_team_id)})
        for r in batch.itertuples(index=False):
            for team in (r.home_team_id,r.away_team_id):
                total[team]=g(total,team)+1; current[(team,r.league_id,r.season_id)]=g(current,(team,r.league_id,r.season_id))+1; league[(team,r.league_id)]=g(league,(team,r.league_id))+1
            venue_h[r.home_team_id]=g(venue_h,r.home_team_id)+1; venue_a[r.away_team_id]=g(venue_a,r.away_team_id)+1
    return pd.DataFrame(out)
def choose_tau(x,hist,yh,ya,train_mask,rows):
    pos=np.flatnonzero(train_mask); cut=max(100,int(len(pos)*.8)); inner_train=pos[:cut]; inner_val=pos[cut:]
    if len(inner_val)<50: return 2.0
    bh,ba=baseline(rows.iloc[inner_train],rows.iloc[inner_val]); ah=select_alpha(x[inner_train],yh[inner_train],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(z,np.ones(len(z)),v,np.zeros(len(v)))); aa=select_alpha(x[inner_train],ya[inner_train],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(np.ones(len(z)),z,np.zeros(len(v)),v))
    gh=fit_pois(x[inner_train],yh[inner_train],ah).pred(x[inner_val]); ga=fit_pois(x[inner_train],ya[inner_train],aa).pred(x[inner_val]); evidence=n_eff(hist[inner_val])
    def score_tau(tau):
        w=evidence/(evidence+tau)
        return float(np.mean(count_score(blend(gh,bh,w),blend(ga,ba,w),yh[inner_val],ya[inner_val])))
    return min(TAU_CANDIDATES,key=score_tau)
def product_rows(frame, model, masks):
    results=[]
    for label,mask in masks.items():
        if not mask.any(): continue
        for scope,means,actual,lines in [('match',(frame.mean_h+frame.mean_a).to_numpy(),(frame.actual_home+frame.actual_away).to_numpy(),LINES_MATCH),('home',frame.mean_h.to_numpy(),frame.actual_home.to_numpy(),LINES_TEAM),('away',frame.mean_a.to_numpy(),frame.actual_away.to_numpy(),LINES_TEAM)]:
            for line in lines:
                p=tail(means[mask],line); y=actual[mask]>line; results.append({'model':model,'slice':label,'scope':scope,'line':line,'n':int(mask.sum()),'brier':float(np.mean((p-y)**2)),'calibration_gap':float(y.mean()-p.mean()),'ece':ece(p,y)})
    return results
def summarize(frame):
    y=frame.actual.to_numpy(); p=frame[['prob_h','prob_d','prob_a']].to_numpy(); return {'n':len(frame),'log_loss':logloss(p,y),'brier':brier(p,y),'class_reliability':{c:rel(p[:,i],y==i) for i,c in enumerate(CLASSES)}}
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--container',default='winalyze-research-only-pg');ap.add_argument('--output',default='research/compare_v2/phase_6_1_1_artifacts');args=ap.parse_args()
    d=load(args.container); x,h=features(d); detail=team_history_details(d); d=d.merge(detail,on='fixture_id',validate='one_to_one'); y=d.one_x_two_ht.map(C2I).to_numpy(); yh=d.ht_home_goals.to_numpy(float); ya=d.ht_away_goals.to_numpy(float)
    records=[]; decomposition=[]
    for fold,(start,end) in enumerate(folds(),1):
        tr=(d.kickoff<start).to_numpy(); te=((d.kickoff>=start)&(d.kickoff<end)).to_numpy()
        if tr.sum()<100 or not te.any(): continue
        bh,ba=baseline(d.loc[tr],d.loc[te]); ah=select_alpha(x[tr],yh[tr],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(z,np.ones(len(z)),v,np.zeros(len(v)))); aa=select_alpha(x[tr],ya[tr],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(np.ones(len(z)),z,np.zeros(len(v)),v)); ad=select_alpha(x[tr],y[tr],fit_soft,lambda m,z:m.pred(z),logloss)
        hm=fit_pois(x[tr],yh[tr],ah); am=fit_pois(x[tr],ya[tr],aa); gh=hm.pred(x[te]); ga=am.pred(x[te]); dp=fit_soft(x[tr],y[tr],ad).pred(x[te]); tau=choose_tau(x,h,yh,ya,tr,d); ev=n_eff(h[te]); w=ev/(ev+tau); wh=blend(gh,bh,w); wa=blend(ga,ba,w)
        local=np.flatnonzero(te)
        for name,ph,pa,prob in [('baseline',bh,ba,one_x_two(bh,ba)),('generative',gh,ga,one_x_two(gh,ga)),('blend',wh,wa,one_x_two(wh,wa)),('direct',None,None,dp)]:
            for j,i in enumerate(local):
                r=d.iloc[i]; item={'fold':fold,'model':name,'fixture_id':int(r.fixture_id),'kickoff':r.kickoff,'league_id':int(r.league_id),'season_id':int(r.season_id),'actual':int(y[i]),'actual_home':yh[i],'actual_away':ya[i],'prob_h':prob[j,0],'prob_d':prob[j,1],'prob_a':prob[j,2],'mean_h':None if ph is None else ph[j],'mean_a':None if pa is None else pa[j],'tau':tau,'n_eff':ev[j],'blend_weight':w[j],'league_history':int(h[i,0]),'home_venue_history':int(h[i,1]),'away_venue_history':int(h[i,2])}
                item.update({k:r[k] for k in detail.columns if k!='fixture_id'}); records.append(item)
        # Log-scale decomposition for the standard generative only, never used to tune.
        zhome=np.c_[np.ones(te.sum()),hm.s.tr(x[te])]*hm.b; zaway=np.c_[np.ones(te.sum()),am.s.tr(x[te])]*am.b
        for j,i in enumerate(local):
            if h[i,1]==0 or h[i,2]==0: decomposition.append({'fixture_id':int(d.fixture_id.iloc[i]),'fold':fold,'home_intercept':zhome[j,0],'away_intercept':zaway[j,0],'home_league':zhome[j,1]+zhome[j,4]+zhome[j,5],'away_league':zaway[j,1]+zaway[j,4]+zaway[j,5],'home_team_terms':zhome[j,2]+zhome[j,3]+zhome[j,6]+zhome[j,7]+zhome[j,8]+zhome[j,9],'away_team_terms':zaway[j,2]+zaway[j,3]+zaway[j,6]+zaway[j,7]+zaway[j,8]+zaway[j,9]})
    p=pd.DataFrame(records); out=Path(args.output);out.mkdir(parents=True,exist_ok=True); p.to_csv(out/'oof_predictions.csv',index=False); pd.DataFrame(decomposition).to_csv(out/'low_history_log_lambda_decomposition.csv',index=False)
    # exact frozen low-history definition: one of the venue-specific team histories is zero.
    p['low_history']=(p.home_venue_history.eq(0)|p.away_venue_history.eq(0)); order=d.groupby(['league_id','season_id']).cumcount(); size=d.groupby(['league_id','season_id']).fixture_id.transform('size'); early_by=dict(zip(d.fixture_id,(order<np.ceil(size*.25)))); p['early_season']=p.fixture_id.map(early_by).astype(bool); p['mature_history']=~p.low_history & ~p.early_season
    summary={}
    for name,g in p.groupby('model'):
        summary[name]={slice_name:summarize(g.loc[mask]) for slice_name,mask in {'global':np.ones(len(g),bool),'low_history':g.low_history.to_numpy(),'early_season':g.early_season.to_numpy(),'mature_history':g.mature_history.to_numpy()}.items() if mask.any()}
    base=p[p.model=='baseline'].reset_index(drop=True); gen=p[p.model=='generative'].reset_index(drop=True); blendp=p[p.model=='blend'].reset_index(drop=True); direct=p[p.model=='direct'].reset_index(drop=True)
    for v in (gen,blendp,direct):
        if not base.fixture_id.equals(v.fixture_id): raise RuntimeError('unpaired OOF predictions')
    low=gen.low_history.to_numpy(); score=lambda q:-np.log(np.clip(q[['prob_h','prob_d','prob_a']].to_numpy()[np.arange(len(q)),q.actual],1e-12,1))
    comparisons={'low_generative_minus_baseline':cluster_bootstrap_delta(score(gen)[low],score(base)[low],gen.league_id.to_numpy()[low],gen.season_id.to_numpy()[low]),'global_blend_minus_generative':cluster_bootstrap_delta(score(blendp),score(gen),gen.league_id.to_numpy(),gen.season_id.to_numpy()),'low_blend_minus_baseline':cluster_bootstrap_delta(score(blendp)[low],score(base)[low],gen.league_id.to_numpy()[low],gen.season_id.to_numpy()[low]),'global_blend_minus_direct':cluster_bootstrap_delta(score(blendp),score(direct),gen.league_id.to_numpy(),gen.season_id.to_numpy())}
    masks={'global':np.ones(len(gen),bool),'low_history':low,'early_season':gen.early_season.to_numpy(),'mature_history':gen.mature_history.to_numpy()}; products=[]
    for name,g in [('baseline',base),('generative',gen),('blend',blendp)]: products.extend(product_rows(g,name,masks))
    pd.DataFrame(products).to_csv(out/'product_metrics.csv',index=False)
    stable=[]
    for (model,l,s),g in p.groupby(['model','league_id','season_id']):
        if len(g)>=20: stable.append({'model':model,'league_id':int(l),'season_id':int(s),'n':len(g),'log_loss':summarize(g)['log_loss'],'brier':summarize(g)['brier']})
    st=pd.DataFrame(stable);st.to_csv(out/'league_season_stability.csv',index=False)
    composition={'oof_low_history':int(low.sum()),'home_venue_zero':int((gen.home_venue_history.eq(0)&low).sum()),'away_venue_zero':int((gen.away_venue_history.eq(0)&low).sum()),'both_venue_zero':int((gen.home_venue_history.eq(0)&gen.away_venue_history.eq(0)&low).sum()),'one_total_prior_or_less':int((((gen.home_total_prior<=1)|(gen.away_total_prior<=1))&low).sum()),'current_season_sparse_crossseason_available':int((((gen.home_current_season_prior<=1)|(gen.away_current_season_prior<=1))&((gen.home_total_prior>gen.home_current_season_prior)&(gen.away_total_prior>gen.away_current_season_prior))&low).sum()),'new_to_league_observable_proxy':int((((gen.home_same_league_prior==0)|(gen.away_same_league_prior==0))&low).sum()),'league_seasons':int(gen.loc[low,['league_id','season_id']].drop_duplicates().shape[0]),'folds':gen.loc[low,'fold'].value_counts().sort_index().to_dict()}
    report={'research_only':True,'generated_at':datetime.now(timezone.utc).isoformat(),'dataset_run_id':str(d.run_id.iloc[0]),'dataset_hash':str(d.dataset_hash.iloc[0]),'source_revision_set_hash':str(d.source_revision_set_hash.iloc[0]),'future_holdout_boundary':'2026-09-08T00:00:00Z','low_history_definition':'min(home prior eligible home-venue HT fixtures, away prior eligible away-venue HT fixtures) = 0; all state is strictly before the kickoff batch','feature_policy':'No current-season, form, interaction, promotion, odds, legacy aggregate, or post-kickoff feature is used by the frozen generative model. Current-season and same-league histories in this report are diagnostic raw-only fields.','composition':composition,'summary':summary,'comparisons':comparisons,'tau_selection':'For every outer fold, tau is selected from [0.25,0.5,1,2,4,8,16] by joint Poisson log score in the chronological final 20% of that fold training data only. No outer OOF label selects tau.','selected_tau_by_fold':p[p.model=='blend'].groupby('fold').tau.first().to_dict(),'blend':'log(lambda)=w*log(lambda_generative)+(1-w)*log(lambda_league_shrunk); n_eff=harmonic(home_venue_history,away_venue_history), w=n_eff/(n_eff+tau). Therefore w=0 whenever either required venue history is zero.','provenance_hash':hashlib.sha256(d[['fixture_id','raw_fixture_hash']].to_csv(index=False).encode()).hexdigest()}
    (out/'report.json').write_text(json.dumps(report,indent=2,default=str),encoding='utf8'); print(json.dumps({'low_history':composition['oof_low_history'],'generative_low_ll':summary['generative']['low_history']['log_loss'],'baseline_low_ll':summary['baseline']['low_history']['log_loss'],'blend_low_ll':summary['blend']['low_history']['log_loss'],'blend_global_ll':summary['blend']['global']['log_loss']},indent=2))
if __name__=='__main__':main()
