# -*- coding: utf-8 -*-
import os, sys, json, time
import numpy as np
from huggingface_hub import hf_hub_download, list_repo_files
import onnxruntime as ort
from tokenizers import Tokenizer
REPO,FILE,TAG=sys.argv[1],sys.argv[2],sys.argv[3]
MODES=sys.argv[4].split(',')   # qp = query:/passage: ; qq = query:/query: ; none
OUT='out'; os.makedirs(OUT,exist_ok=True)
print('FILES',[f for f in list_repo_files(REPO) if f.endswith('.onnx') or 'tokenizer' in f])
mp=hf_hub_download(REPO,FILE); tp=hf_hub_download(REPO,'tokenizer.json')
tk=Tokenizer.from_file(tp); tk.enable_truncation(160)
pad=tk.token_to_id('<pad>') if tk.token_to_id('<pad>') is not None else 0
so=ort.SessionOptions(); so.intra_op_num_threads=4
sess=ort.InferenceSession(mp,so,providers=['CPUExecutionProvider']); names=[i.name for i in sess.get_inputs()]; print('inputs',names,'MB',os.path.getsize(mp)/1e6)
def embed(texts,bs=32):
    res=[]
    for i in range(0,len(texts),bs):
        enc=tk.encode_batch(texts[i:i+bs]); L=max(len(e.ids) for e in enc)
        ids=np.full((len(enc),L),pad,dtype=np.int64); am=np.zeros((len(enc),L),dtype=np.int64)
        for j,e in enumerate(enc): n=len(e.ids); ids[j,:n]=e.ids; am[j,:n]=1
        feed={'input_ids':ids,'attention_mask':am}
        if 'token_type_ids' in names: feed['token_type_ids']=np.zeros_like(ids)
        h=sess.run(None,feed)[0]; mk=am[:,:,None].astype(np.float32)
        v=(h*mk).sum(1)/mk.sum(1); v/=np.linalg.norm(v,axis=1,keepdims=True); res.append(v.astype(np.float32))
    return np.concatenate(res)
corp=json.load(open('sem/corpus.json',encoding='utf-8')); ev=json.load(open('sem/eval_queries.json',encoding='utf-8'))
sidx=[i for i,c in enumerate(corp) if c['k']=='s']; sc=[corp[i] for i in sidx]
json.dump(sidx,open(OUT+'/sidx.json','w'))
def metrics(S,vs,label):
    st={'c':[0,0,0],'p':[0,0,0],'l':[0,0,0]}
    for qi,q in enumerate(ev):
        best={}
        for pi,c in enumerate(sc):
            if c['m']!=q['m'] or c['v'] not in vs: continue
            v=S[qi,pi]*c['w']
            if v>best.get(c['id'],-9): best[c['id']]=v
        rk=sorted(best,key=lambda x:-best[x]); r=[i for i,x in enumerate(rk) if x in q['want']]; r=r[0] if r else 99
        a=st[q['m']]; a[0]+=1; a[1]+=(r==0); a[2]+=(r<3)
    print('  %-14s top1/top3 c %d/%d p %d/%d l %d/%d  (n %s)'%(label,st['c'][1],st['c'][2],st['p'][1],st['p'][2],st['l'][1],st['l'][2],[st[k][0] for k in 'cpl']),flush=True)
for mode in MODES:
    qp,pp={'qp':('query: ','passage: '),'qq':('query: ','query: '),'none':('','')}[mode]
    t0=time.time(); Q=embed([qp+q['q'] for q in ev]); P=embed([pp+c['t'] for c in sc]); print(TAG,mode,'embed s',round(time.time()-t0,1))
    S=Q@P.T; np.save(OUT+'/S_%s_%s.npy'%(TAG,mode),S.astype(np.float16))
    for lab,vs in [('lab',{'lab'}),('lab+act+art',{'lab','act','art'}),('all',{'lab','act','art','kw'}),('kw',{'kw'})]: metrics(S,vs,mode+' '+lab)
    # probe
    for q in ['a trecut pe culoarea roșie','radarul i-a arătat 120 în localitate','проехал на красный свет']:
        qi=[i for i,x in enumerate(ev) if x['q']==q][0]; order=np.argsort(-S[qi])[:4]
        print('   probe',q,'->',[(sc[o]['id'],sc[o]['v'],round(float(S[qi,o]),3)) for o in order])
print('GATA')
