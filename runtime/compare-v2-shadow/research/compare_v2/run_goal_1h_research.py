#!/usr/bin/env python3
"""Phase 6.1: local, sports-time-only FIRST_HALF Goal/1X2 research.

The only database input is the immutable Phase 6.1 snapshot.  Feature state is
updated after every same-kickoff batch, which prevents target and same-kickoff
leakage.  This program never contacts Supabase remote and never writes to a DB.
"""
from __future__ import annotations
import argparse, hashlib, io, json, math, subprocess
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import pandas as pd

CLASSES=np.array(['H','D','A']); C2I={v:i for i,v in enumerate(CLASSES)}
LINES_MATCH=(0.5,1.5,2.5); LINES_TEAM=(0.5,1.5)
FORBIDDEN=('prediction_ai','team_general_stats','team_home_stats','team_away_stats','team_last5','team_last10','ai_stats_league_averages','odds','legacy','match_statistics','events')
QUERY="""select r.run_id,run.dataset_hash,run.source_revision_set_hash,r.fixture_id,r.kickoff,r.league_id,r.season_id,r.home_team_id,r.away_team_id,r.ht_home_goals,r.ht_away_goals,r.one_x_two_ht,r.raw_fixture_hash
from compare_v2.research_goal_1h_dataset_rows r join compare_v2.research_goal_1h_dataset_runs run on run.run_id=r.run_id
where run.dataset_classification='research_only' order by r.kickoff,r.fixture_id"""

def load(container):
    if any(x in QUERY.lower() for x in FORBIDDEN): raise RuntimeError('forbidden research source')
    out=subprocess.run(['docker','exec',container,'psql','-X','-A','-t','-F','\t','-U','research_owner','-d','research','-c',QUERY],check=True,capture_output=True,text=True).stdout
    cols='run_id dataset_hash source_revision_set_hash fixture_id kickoff league_id season_id home_team_id away_team_id ht_home_goals ht_away_goals one_x_two_ht raw_fixture_hash'.split()
    d=pd.read_csv(io.StringIO(out),sep='\t',names=cols,header=None)
    if d.empty or d.run_id.nunique()!=1 or d.raw_fixture_hash.isna().any(): raise RuntimeError('expected one nonempty immutable dataset run')
    d.kickoff=pd.to_datetime(d.kickoff,utc=True); d=d.sort_values(['kickoff','fixture_id'],kind='stable').reset_index(drop=True)
    if not ((d.ht_home_goals>=0)&(d.ht_away_goals>=0)&d.one_x_two_ht.isin(CLASSES)).all(): raise RuntimeError('bad HT label')
    return d

@dataclass
class T: n:int=0; h:float=0.; a:float=0.
def shr(s,n,p,pn): return (s+pn*p)/(n+pn)
def features(d):
    glob=T(); leagues=defaultdict(T); teams=defaultdict(T); x=[]; hist=[]
    for _,b in d.groupby('kickoff',sort=False):
        gh=shr(glob.h,glob.n,.62,20); ga=shr(glob.a,glob.n,.43,20)
        for r in b.itertuples(index=False):
            l=leagues[r.league_id]; h=teams[r.home_team_id]; a=teams[r.away_team_id]
            lh=shr(l.h,l.n,gh,12); la=shr(l.a,l.n,ga,12)
            ha=shr(h.h,h.n,lh,6); hd=shr(h.a,h.n,la,6); aa=shr(a.a,a.n,la,6); ad=shr(a.h,a.n,lh,6)
            x.append([math.log1p(l.n),math.log1p(h.n),math.log1p(a.n),lh,la,ha,hd,aa,ad])
            hist.append((l.n,h.n,a.n))
        for r in b.itertuples(index=False):
            hg=float(r.ht_home_goals); ag=float(r.ht_away_goals); l=leagues[r.league_id]; h=teams[r.home_team_id]; a=teams[r.away_team_id]
            for z in (glob,l): z.n+=1; z.h+=hg; z.a+=ag
            h.n+=1; h.h+=hg; h.a+=ag; a.n+=1; a.h+=ag; a.a+=hg
    return np.asarray(x),np.asarray(hist)

@dataclass
class S:
    m:np.ndarray; s:np.ndarray
    @classmethod
    def fit(cls,x):
        s=x.std(0); s[s<1e-8]=1.; return cls(x.mean(0),s)
    def tr(self,x): return (x-self.m)/self.s
@dataclass
class Pois:
    s:S; b:np.ndarray
    def pred(self,x): return np.exp(np.clip(np.c_[np.ones(len(x)),self.s.tr(x)]@self.b,-5,4))
def fit_pois(x,y,alpha):
    s=S.fit(x); z=np.c_[np.ones(len(x)),s.tr(x)]; b=np.zeros(z.shape[1]); b[0]=math.log(max(y.mean(),.02)); pen=np.r_[0.,np.repeat(alpha,z.shape[1]-1)]
    for _ in range(80):
        mu=np.exp(np.clip(z@b,-5,4)); g=z.T@(y-mu)-pen*b; H=z.T@(z*mu[:,None])+np.diag(pen)+np.eye(z.shape[1])*1e-7; step=np.linalg.solve(H,g); b+=step
        if abs(step).max()<1e-7: break
    return Pois(s,b)
def softmax(a):
    a=a-a.max(1,keepdims=True); e=np.exp(a); return e/e.sum(1,keepdims=True)
@dataclass
class Soft:
    s:S; w:np.ndarray
    def pred(self,x): return softmax(np.c_[np.ones(len(x)),self.s.tr(x)]@self.w)
def fit_soft(x,y,alpha):
    s=S.fit(x); z=np.c_[np.ones(len(x)),s.tr(x)]; Y=np.eye(3)[y]; w=np.zeros((z.shape[1],3)); w[0]=np.log(np.clip(Y.mean(0),1e-6,1))
    for i in range(800):
        g=z.T@(softmax(z@w)-Y)/len(z); g[1:]+=alpha*w[1:]; w-=.25/(1+i/300)*g
    return Soft(s,w)
def pv(mu,k=12):
    q=np.arange(k+1); p=np.exp(-mu[:,None])*mu[:,None]**q/np.array([math.factorial(i) for i in q]); p[:,-1]+=np.maximum(0,1-p.sum(1)); return p
def one_x_two(h,a):
    ph,pa=pv(h),pv(a); out=[]
    for hh,aa in zip(ph,pa):
        j=np.outer(hh,aa); out.append([np.tril(j,-1).sum(),np.trace(j),np.triu(j,1).sum()])
    out=np.asarray(out); return out/out.sum(1,keepdims=True)
def nll_count(h,a,yh,ya):
    return float(-np.mean(yh*np.log(np.maximum(h,1e-12))-h-np.vectorize(math.lgamma)(yh+1)+ya*np.log(np.maximum(a,1e-12))-a-np.vectorize(math.lgamma)(ya+1)))
def logloss(p,y): return float(-np.log(np.clip(p[np.arange(len(y)),y],1e-12,1)).mean())
def brier(p,y): return float(((p-np.eye(3)[y])**2).sum(1).mean())
def tail(mu,line):
    # Over at a .5 line is P(integer total > line).
    n=int(math.floor(line)); probs=pv(mu, max(15,n+8)); return 1-probs[:,:n+1].sum(1)
def rel(prob,out,bins=10):
    rs=[]
    for lo in np.arange(0,1,1/bins):
        m=(prob>=lo)&(prob<lo+1/bins)
        if m.any(): rs.append({'bucket':f'{lo:.1f}-{lo+.1:.1f}','n':int(m.sum()),'predicted':float(prob[m].mean()),'observed':float(out[m].mean()),'gap':float(out[m].mean()-prob[m].mean())})
    return rs
def ece(prob,out): return sum(x['n']/len(prob)*abs(x['gap']) for x in rel(prob,out))
def select_alpha(x,y,fit,predict,score):
    n=len(x); cut=max(1,int(n*.8)); candidates=(.03,.3,1.)
    if cut<100: return .3
    return min(candidates,key=lambda a:score(predict(fit(x[:cut],y[:cut],a),x[cut:]),y[cut:]))
def baseline(train,test):
    gh=train.ht_home_goals.mean(); ga=train.ht_away_goals.mean(); g=train.groupby('league_id')[['ht_home_goals','ht_away_goals']].agg(['sum','count']); hs=[];as_=[]
    for l in test.league_id:
        if l in g.index:
            n=g.loc[l,('ht_home_goals','count')]; hs.append((g.loc[l,('ht_home_goals','sum')]+12*gh)/(n+12)); as_.append((g.loc[l,('ht_away_goals','sum')]+12*ga)/(n+12))
        else: hs.append(gh);as_.append(ga)
    return np.asarray(hs),np.asarray(as_)
def global_baseline(train,test):
    return np.repeat(float(train.ht_home_goals.mean()),len(test)),np.repeat(float(train.ht_away_goals.mean()),len(test))
def team_prior_from_features(x):
    # Unfitted, interpretable attack/defence prior: geometric combination of
    # venue-specific attack and opponent venue-specific defensive allowance.
    return np.sqrt(np.maximum(x[:,5]*x[:,8],1e-8)),np.sqrt(np.maximum(x[:,7]*x[:,6],1e-8))
def folds():
    # fixed, chronological development folds; no fixture at the final future boundary is used.
    return [(pd.Timestamp(x,tz='UTC'),pd.Timestamp(y,tz='UTC')) for x,y in [('2024-04-01','2024-10-01'),('2024-10-01','2025-04-01'),('2025-04-01','2025-10-01'),('2025-10-01','2026-04-01'),('2026-04-01','2026-09-08')]]
def cluster_bootstrap_delta(a,b,league,season,rounds=2000,seed=71):
    """Paired score delta a-b, resampling league-season clusters."""
    rng=np.random.default_rng(seed); groups=list(pd.DataFrame({'a':a,'b':b,'league':league,'season':season}).groupby(['league','season']).groups.values()); vals=[]
    for _ in range(rounds):
        ix=np.concatenate([np.asarray(groups[i]) for i in rng.integers(0,len(groups),len(groups))]); vals.append(float(np.mean(a[ix]-b[ix])))
    return {'definition':'paired score A minus B; league-season cluster bootstrap','delta_a_minus_b':float(np.mean(vals)),'ci95':[float(np.quantile(vals,.025)),float(np.quantile(vals,.975))]}

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--container',default='winalyze-research-only-pg');ap.add_argument('--output',default='research/compare_v2/phase_6_1_artifacts');args=ap.parse_args()
    d=load(args.container); x,hist=features(d); y=d.one_x_two_ht.map(C2I).to_numpy(); yh=d.ht_home_goals.to_numpy(float); ya=d.ht_away_goals.to_numpy(float); pred=[]; metrics=[]
    for no,(start,end) in enumerate(folds(),1):
        tr=d.kickoff<start; te=(d.kickoff>=start)&(d.kickoff<end)
        if tr.sum()<100 or not te.any(): continue
        bh,ba=baseline(d[tr],d[te]); ph,pa=global_baseline(d[tr],d[te]); th,ta=team_prior_from_features(x[te]); ah=select_alpha(x[tr],yh[tr],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(z,np.ones(len(z)),v,np.zeros(len(v))))
        aa=select_alpha(x[tr],ya[tr],fit_pois,lambda m,z:m.pred(z),lambda z,v:nll_count(np.ones(len(z)),z,np.zeros(len(v)),v))
        ad=select_alpha(x[tr],y[tr],fit_soft,lambda m,z:m.pred(z),logloss)
        gh=fit_pois(x[tr],yh[tr],ah).pred(x[te]); ga=fit_pois(x[tr],ya[tr],aa).pred(x[te]); gp=one_x_two(gh,ga); dp=fit_soft(x[tr],y[tr],ad).pred(x[te]); bp=one_x_two(bh,ba)
        for name,p,hm,am in [('global_poisson_baseline',one_x_two(ph,pa),ph,pa),('league_shrunk_poisson_baseline',bp,bh,ba),('team_attack_defence_prior',one_x_two(th,ta),th,ta),('generative',gp,gh,ga),('direct_1x2',dp,None,None)]:
            metrics.append({'fold':no,'model':name,'train_rows':int(tr.sum()),'test_rows':int(te.sum()),'start':str(start),'end':str(end),'log_loss_1x2':logloss(p,y[te]),'brier_1x2':brier(p,y[te]),'count_joint_log_loss':None if hm is None else nll_count(hm,am,yh[te],ya[te]),'alpha_home':ah if name=='generative' else None,'alpha_away':aa if name=='generative' else None,'alpha_direct':ad if name=='direct_1x2' else None})
            for j,idx in enumerate(np.flatnonzero(te)):
                r=d.iloc[idx]; pred.append({'fold':no,'model':name,'fixture_id':int(r.fixture_id),'kickoff':r.kickoff,'league_id':int(r.league_id),'season_id':int(r.season_id),'actual':int(y[idx]),'actual_home':yh[idx],'actual_away':ya[idx],'prob_h':p[j,0],'prob_d':p[j,1],'prob_a':p[j,2],'mean_h':None if hm is None else hm[j],'mean_a':None if am is None else am[j],'league_history':int(hist[idx,0]),'low_history':bool(min(hist[idx,1:])==0)})
    m=pd.DataFrame(metrics); p=pd.DataFrame(pred); out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
    for f,g in p.groupby('model'):
        g.to_csv(out/f'{f}_oof.csv',index=False)
    m.to_csv(out/'fold_metrics.csv',index=False)
    gen=p[p.model=='generative'].reset_index(drop=True); direct=p[p.model=='direct_1x2'].reset_index(drop=True); base=p[p.model=='league_shrunk_poisson_baseline'].reset_index(drop=True)
    # paired fixture alignment is asserted before any comparison.
    for z in (direct,base):
        if not gen.fixture_id.equals(z.fixture_id): raise RuntimeError('OOF models are not paired on identical fixtures')
    report={'research_only':True,'generated_at':datetime.now(timezone.utc).isoformat(),'dataset_run_id':str(d.run_id.iloc[0]),'dataset_hash':str(d.dataset_hash.iloc[0]),'source_revision_set_hash':str(d.source_revision_set_hash.iloc[0]),'rows':len(d),'future_holdout_boundary':'2026-09-08T00:00:00Z','future_holdout_rows_available':int((d.kickoff>=pd.Timestamp('2026-09-08',tz='UTC')).sum()),'feature_contract':'same-kickoff-batch strict pre-match global/league/venue-team HT history only','calibration':'identity only; no fitted calibration selected','folds':[{'train_end':str(a),'test_end':str(b)} for a,b in folds()]}
    def model_summary(g):
        q=g.actual.to_numpy(); pr=g[['prob_h','prob_d','prob_a']].to_numpy(); z={'fixtures':len(g),'log_loss_1x2':logloss(pr,q),'brier_1x2':brier(pr,q),'class_reliability':{c:rel(pr[:,i],q==i) for i,c in enumerate(CLASSES)}}
        if g.mean_h.notna().any():
            h=g.mean_h.to_numpy();a=g.mean_a.to_numpy(); actual_total=g.actual_home+g.actual_away; means=h+a
            z['generative']={'joint_log_score':nll_count(h,a,g.actual_home.to_numpy(),g.actual_away.to_numpy()),'mean_home_pred_observed':[float(h.mean()),float(g.actual_home.mean())],'mean_away_pred_observed':[float(a.mean()),float(g.actual_away.mean())],'mean_total_pred_observed':[float(means.mean()),float(actual_total.mean())],'variance_total_pred_observed':[float(means.mean()),float(actual_total.var())],'zero_zero_pred_observed':[float(np.exp(-means).mean()),float((actual_total==0).mean())]}
            products={}
            for line in LINES_MATCH:
                pp=tail(means,line); oo=(actual_total>line).to_numpy(); products[f'match_over_{line}']={'brier':float(np.mean((pp-oo)**2)),'calibration_gap':float(oo.mean()-pp.mean()),'reliability':rel(pp,oo)}
            for side in ('home','away'):
                mm=h if side=='home' else a; oo=(g.actual_home if side=='home' else g.actual_away)
                for line in LINES_TEAM:
                    pp=tail(mm,line); o=(oo>line).to_numpy(); products[f'{side}_over_{line}']={'brier':float(np.mean((pp-o)**2)),'calibration_gap':float(o.mean()-pp.mean()),'reliability':rel(pp,o)}
            z['products']=products
        return z
    report['global_poisson_baseline']=model_summary(p[p.model=='global_poisson_baseline'].reset_index(drop=True));report['league_shrunk_poisson_baseline']=model_summary(base);report['team_attack_defence_prior']=model_summary(p[p.model=='team_attack_defence_prior'].reset_index(drop=True));report['generative']=model_summary(gen);report['direct_1x2']=model_summary(direct)
    g_score=-np.log(np.clip(gen[['prob_h','prob_d','prob_a']].to_numpy()[np.arange(len(gen)),gen.actual],1e-12,1)); d_score=-np.log(np.clip(direct[['prob_h','prob_d','prob_a']].to_numpy()[np.arange(len(direct)),direct.actual],1e-12,1)); b_score=-np.log(np.clip(base[['prob_h','prob_d','prob_a']].to_numpy()[np.arange(len(base)),base.actual],1e-12,1))
    report['paired_1x2_logloss_generative_minus_direct']=cluster_bootstrap_delta(g_score,d_score,gen.league_id.to_numpy(),gen.season_id.to_numpy())
    report['paired_1x2_logloss_generative_minus_baseline']=cluster_bootstrap_delta(g_score,b_score,gen.league_id.to_numpy(),gen.season_id.to_numpy())
    # Slice reports keep low-history and early-season separate; early is the first quartile of each league-season's chronological fixtures.
    order=d.groupby(['league_id','season_id']).cumcount(); size=d.groupby(['league_id','season_id']).fixture_id.transform('size'); early=(order < np.ceil(size*.25)).to_numpy(); early_by_fixture=dict(zip(d.fixture_id,early)); p['early_season']=p.fixture_id.map(early_by_fixture).astype(bool); gen['early_season']=gen.fixture_id.map(early_by_fixture).astype(bool); direct['early_season']=direct.fixture_id.map(early_by_fixture).astype(bool); base['early_season']=base.fixture_id.map(early_by_fixture).astype(bool); slice_rows=[]
    for name,g in [('generative',gen),('direct_1x2',direct),('league_shrunk_poisson_baseline',base)]:
        for label,mask in [('global',np.ones(len(g),bool)),('early_season',g.early_season.to_numpy()),('low_history',g.low_history.to_numpy())]:
            if mask.any(): slice_rows.append({'model':name,'slice':label,'n':int(mask.sum()),'log_loss_1x2':logloss(g.loc[mask,['prob_h','prob_d','prob_a']].to_numpy(),g.loc[mask,'actual'].to_numpy()),'brier_1x2':brier(g.loc[mask,['prob_h','prob_d','prob_a']].to_numpy(),g.loc[mask,'actual'].to_numpy())})
    pd.DataFrame(slice_rows).to_csv(out/'slices.csv',index=False)
    stability=[]
    for (name,league,season),g in p.groupby(['model','league_id','season_id']):
        if len(g)<20: continue
        q=g.actual.to_numpy(); pr=g[['prob_h','prob_d','prob_a']].to_numpy(); stability.append({'model':name,'league_id':int(league),'season_id':int(season),'fixtures':len(g),'log_loss_1x2':logloss(pr,q),'brier_1x2':brier(pr,q)})
    pd.DataFrame(stability).to_csv(out/'league_season_stability.csv',index=False)
    product_slices=[]
    for label,mask in [('global',np.ones(len(gen),bool)),('early_season',gen.early_season.to_numpy()),('low_history',gen.low_history.to_numpy())]:
        total=(gen.actual_home+gen.actual_away).to_numpy(); means=(gen.mean_h+gen.mean_a).to_numpy()
        for line in LINES_MATCH:
            pr=tail(means[mask],line); ob=(total[mask]>line); product_slices.append({'scope':'match','line':line,'slice':label,'n':int(mask.sum()),'brier':float(np.mean((pr-ob)**2)),'calibration_gap':float(ob.mean()-pr.mean()),'ece':ece(pr,ob)})
        for side in ('home','away'):
            means2=gen.mean_h.to_numpy() if side=='home' else gen.mean_a.to_numpy(); ob2=gen.actual_home.to_numpy() if side=='home' else gen.actual_away.to_numpy()
            for line in LINES_TEAM:
                pr=tail(means2[mask],line); ob=(ob2[mask]>line); product_slices.append({'scope':side,'line':line,'slice':label,'n':int(mask.sum()),'brier':float(np.mean((pr-ob)**2)),'calibration_gap':float(ob.mean()-pr.mean()),'ece':ece(pr,ob)})
    pd.DataFrame(product_slices).to_csv(out/'product_slices.csv',index=False)
    report['provenance_hash']=hashlib.sha256(d[['fixture_id','raw_fixture_hash']].to_csv(index=False).encode()).hexdigest()
    (out/'report.json').write_text(json.dumps(report,indent=2,default=str),encoding='utf8')
    print(json.dumps({'dataset_hash':report['dataset_hash'],'rows':len(d),'oof_rows':len(gen),'generative':report['generative']['log_loss_1x2'],'direct':report['direct_1x2']['log_loss_1x2'],'baseline':report['league_shrunk_poisson_baseline']['log_loss_1x2']},indent=2))
if __name__=='__main__': main()
