# -*- coding: utf-8 -*-
"""GitHub Action: model e5 multilingv -> tăiat la vocabularul necesar -> embeddings pentru corpus. Scrie în out/."""
import os, sys, json, re, hashlib, time, random
import numpy as np
OUT='out'; os.makedirs(OUT,exist_ok=True)
KEEP_N=int(os.environ.get('KEEP_N','32000'))
from huggingface_hub import hf_hub_download, list_repo_files
import onnx, onnxruntime as ort
from onnx import numpy_helper
from tokenizers import Tokenizer
REPO='Xenova/multilingual-e5-small'
try: print('FILES',list_repo_files(REPO))
except Exception as e: print('list err',e)
onnx_path=hf_hub_download(REPO,'onnx/model_quantized.onnx'); tok_path=hf_hub_download(REPO,'tokenizer.json')
print('orig model MB',os.path.getsize(onnx_path)/1e6)
tj=json.load(open(tok_path,encoding='utf-8'))
vocab=tj['model']['vocab']; V=len(vocab); print('tok type',tj['model'].get('type'),'V',V,'unk',tj['model'].get('unk_id'))
print('first pieces',[p[0] for p in vocab[:6]])
print('post_processor',json.dumps(tj.get('post_processor'))[:600])
print('added',[(t['id'],t['content']) for t in tj.get('added_tokens',[])])
print('normalizer',json.dumps(tj.get('normalizer'))[:200]); print('pre_tok',json.dumps(tj.get('pre_tokenizer'))[:200])
tk=Tokenizer.from_file(tok_path)
# ---------- ce păstrăm din vocabular ----------
text=open('sem/vocab_text.txt',encoding='utf-8').read().split('\n')
lines=[l for l in text if l.strip()]
queries=[]
if os.path.exists('sem/eval_queries.json'):
    queries=[q['q'] for q in json.load(open('sem/eval_queries.json',encoding='utf-8'))]
lines+=queries
used=set()
for i in range(0,len(lines),256):
    for e in tk.encode_batch(lines[i:i+256],add_special_tokens=False): used.update(e.ids)
print('tokeni folosiți în corpus',len(used))
OKCH=re.compile(r"^[▁A-Za-z0-9À-ɏȘșȚțĂăÂâÎîЀ-ӿ\.,;:!?\-–—«»„“”\"'’()\[\]/%№°+=*&§…_<>@#$^|\\~ ]+$")
keep=set(range(4))|used
extra=0
for i,(p,s) in enumerate(vocab):
    if i in keep: continue
    if extra>=KEEP_N: break
    if OKCH.match(p): keep.add(i); extra+=1
keep=sorted(keep); newid={o:i for i,o in enumerate(keep)}
print('păstrăm',len(keep),'din',V)
# ---------- tokenizer tăiat ----------
nt=json.loads(json.dumps(tj))
nt['model']['vocab']=[vocab[o] for o in keep]
if nt['model'].get('unk_id') is not None: nt['model']['unk_id']=newid[nt['model']['unk_id']]
nt['added_tokens']=[dict(t,id=newid[t['id']]) for t in tj.get('added_tokens',[]) if t['id'] in newid]
def remap(x):
    if isinstance(x,dict):
        r={}
        for k,v in x.items():
            if k=='ids' and isinstance(v,list): r[k]=[newid.get(i,i) for i in v]
            elif k in('sep','cls') and isinstance(v,list) and len(v)==2 and isinstance(v[1],int): r[k]=[v[0],newid.get(v[1],v[1])]
            else: r[k]=remap(v)
        return r
    if isinstance(x,list): return [remap(i) for i in x]
    return x
nt['post_processor']=remap(tj.get('post_processor'))
json.dump(nt,open(OUT+'/tokenizer.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('tokenizer.json MB',os.path.getsize(OUT+'/tokenizer.json')/1e6)
tk2=Tokenizer.from_file(OUT+'/tokenizer.json')
# ---------- model tăiat ----------
m=onnx.load(onnx_path)
print('inputs',[(i.name) for i in m.graph.input],'outputs',[o.name for o in m.graph.output])
for it in m.graph.initializer:
    n=int(np.prod(it.dims)) if len(it.dims) else 1
    if n>200000: print('INIT',it.name,list(it.dims),it.data_type)
rows=None
for it in m.graph.initializer:
    if len(it.dims)==2 and it.dims[0]>=V-10 and it.dims[0]<V+200 and it.dims[1]<=1024: rows=it.dims[0]; print('EMB',it.name,list(it.dims)); break
assert rows, 'nu găsesc tabelul de embeddings'
newinits=[]
for it in m.graph.initializer:
    d=list(it.dims)
    if d and d[0]==rows and (len(d)==2 or (len(d)==1)):
        arr=numpy_helper.to_array(it); sub=arr[np.array(keep)]
        newinits.append(numpy_helper.from_array(sub,it.name)); print('PRUNE',it.name,d,'->',list(sub.shape))
    else: newinits.append(it)
del m.graph.initializer[:]; m.graph.initializer.extend(newinits)
onnx.save(m,OUT+'/model_pruned.onnx'); print('pruned model MB',os.path.getsize(OUT+'/model_pruned.onnx')/1e6)
so=ort.SessionOptions(); so.intra_op_num_threads=2
s_new=ort.InferenceSession(OUT+'/model_pruned.onnx',so,providers=['CPUExecutionProvider'])
s_old=ort.InferenceSession(onnx_path,so,providers=['CPUExecutionProvider'])
names=[i.name for i in s_new.get_inputs()]; print('session inputs',names)
PAD_NEW=newid[1]
def embed(sess,tok,texts,pad,maxlen=160,bs=32):
    tok.enable_truncation(maxlen); res=[]
    for i in range(0,len(texts),bs):
        enc=tok.encode_batch(texts[i:i+bs]); L=max(len(e.ids) for e in enc)
        ids=np.full((len(enc),L),pad,dtype=np.int64); am=np.zeros((len(enc),L),dtype=np.int64)
        for j,e in enumerate(enc): n=len(e.ids); ids[j,:n]=e.ids; am[j,:n]=1
        feed={'input_ids':ids,'attention_mask':am}
        if 'token_type_ids' in names: feed['token_type_ids']=np.zeros_like(ids)
        h=sess.run(None,feed)[0]; mk=am[:,:,None].astype(np.float32)
        v=(h*mk).sum(1)/mk.sum(1); v/=np.linalg.norm(v,axis=1,keepdims=True); res.append(v.astype(np.float32))
    return np.concatenate(res)
corp=json.load(open('sem/corpus.json',encoding='utf-8'))
random.seed(1); samp=random.sample(corp,150)
t0=time.time()
a=embed(s_old,tk,['passage: '+c['t'] for c in samp],1); print('orig 150 pasaje s',round(time.time()-t0,1))
b=embed(s_new,tk2,['passage: '+c['t'] for c in samp],PAD_NEW)
cos=(a*b).sum(1); print('COS tăiat vs original: medie %.4f min %.4f p5 %.4f'%(cos.mean(),cos.min(),np.percentile(cos,5)))
# ---------- embeddings pentru tot corpusul ----------
t0=time.time()
E=embed(s_new,tk2,['passage: '+c['t'] for c in corp],PAD_NEW); print('corpus',E.shape,'s',round(time.time()-t0,1))
sc=127.0/float(np.abs(E).max()); Eq=np.round(E*sc).astype(np.int8)
open(OUT+'/emb.i8','wb').write(Eq.tobytes())
json.dump({'n':int(E.shape[0]),'dim':int(E.shape[1]),'scale':sc},open(OUT+'/emb.json','w'))
json.dump([[c['m'],c['k'],c['id'],c['w']] for c in corp],open(OUT+'/meta.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
# ---------- teste de tokenizare pentru JS ----------
tests=[l for l in random.sample(lines,min(len(lines),300))]+queries[:100]
tests=[('query: '+t) for t in tests]
json.dump([{'t':t,'ids':tk2.encode(t).ids} for t in tests],open(OUT+'/tok_tests.json','w',encoding='utf-8'),ensure_ascii=False)
# ---------- evaluare (doar semantic) ----------
if queries:
    ev=json.load(open('sem/eval_queries.json',encoding='utf-8'))
    Q=embed(s_new,tk2,['query: '+q['q'] for q in ev],PAD_NEW)
    Ef=Eq.astype(np.float32)/sc
    S=Q@Ef.T
    from collections import defaultdict
    ok={'c':[0,0,0],'p':[0,0,0],'l':[0,0,0]}
    for qi,q in enumerate(ev):
        m_=q['m']; best=defaultdict(float)
        for pi,c in enumerate(corp):
            if c['m']==m_ and c['k']=='s': best[c['id']]=max(best[c['id']],S[qi,pi]*c['w'])
        rk=sorted(best,key=lambda x:-best[x]); want=set(q['want'])
        r=[i for i,x in enumerate(rk) if x in want]; r=r[0] if r else 99
        ok[m_][0]+=1; ok[m_][1]+= (r==0); ok[m_][2]+= (r<3)
        if r>=3: print('  MISS',m_,q['q'],'| așteptat',q['want'],'| top3',rk[:3])
    print('EVAL semantic (n, top1, top3):',ok)
# ---------- bucăți pentru găzduire ----------
data=open(OUT+'/model_pruned.onnx','rb').read(); PART=16*1024*1024; parts=[]
for i in range(0,len(data),PART):
    fn='model.p%d'%(i//PART); open(OUT+'/'+fn,'wb').write(data[i:i+PART]); parts.append({'f':fn,'n':len(data[i:i+PART]),'sha':hashlib.sha256(data[i:i+PART]).hexdigest()[:16]})
json.dump({'parts':parts,'total':len(data),'pad':PAD_NEW,'prefix_q':'query: ','prefix_p':'passage: ','vocab':len(keep)},open(OUT+'/manifest.json','w'))
os.remove(OUT+'/model_pruned.onnx'); print('GATA',parts)
