import json, statistics as st
from datetime import datetime, timezone
P = ['SOL-USD','DOGE-USD','SHIB-USD','PEPE-USD','BONK-USD','WIF-USD','FARTCOIN-USD','PENGU-USD','TRUMP-USD']
SPREAD = {'SOL-USD':0.0003}
def load(p):
    r = json.load(open(f'/tmp/claude-0/bt/{p}.json'))
    return [dict(t=c[0], l=c[1], h=c[2], o=c[3], c=c[4], v=c[5]) for c in r]
btc = {b['t']: b for b in load('BTC-USD')}
def feats(b):
    n=len(b)
    for i in range(n):
        tr = (b[i]['h']-b[i]['l']) if i==0 else max(b[i]['h']-b[i]['l'], abs(b[i]['h']-b[i-1]['c']), abs(b[i]['l']-b[i-1]['c']))
        b[i]['tr']=tr/b[i]['c']*100
    for i in range(n):
        w=b[max(0,i-13):i+1]; b[i]['atr']=sum(x['tr'] for x in w)/len(w)
        if i>=24:
            w=b[i-23:i+1]; vv=sum(x['v'] for x in w)
            b[i]['vwap']=sum((x['h']+x['l']+x['c'])/3*x['v'] for x in w)/vv if vv else b[i]['c']
            path=sum(abs(b[j]['c']-b[j-1]['c']) for j in range(i-23,i+1))
            b[i]['er']=abs(b[i]['c']-b[i-24]['c'])/path if path else 0
            b[i]['up']=b[i]['c']>b[i-24]['c']
            b[i]['vavg']=sum(x['v'] for x in b[i-24:i])/24
            b[i]['hi24']=max(x['h'] for x in b[i-24:i]); b[i]['lo5']=min(x['l'] for x in b[i-5:i])
            bt=btc.get(b[i]['t']); bt0=btc.get(b[i-24]['t'])
            b[i]['rs']=((b[i]['c']/b[i-24]['c'])-(bt['c']/bt0['c']))*100 if bt and bt0 else 0
    return b
def sig(name,b,i):
    x=b[i]; p=b[i-1]
    if 'vwap' not in x: return False
    dv=(x['c']/x['vwap']-1)*100
    if name=='VWAP kontynuacja': return x['er']>=0.35 and x['up'] and 0<=dv<=1 and p['c']<p['o'] and x['c']>x['o']
    if name=='VWAP powrót': return x['er']<0.35 and dv< -1.5*x['atr'] and x['c']>x['o']
    if name=='Sweep płynności': return x['l']<x['lo5'] and x['c']>x['lo5'] and x['c']>x['o']
    if name=='Momentum + obrót': return x['er']>=0.35 and x['up'] and x['c']>x['hi24'] and x['v']>2*x['vavg']
    if name=='Siła vs BTC': return x['rs']>5 and dv>0 and x['up'] and x['er']>=0.35
SETUPS=['VWAP kontynuacja','VWAP powrót','Sweep płynności','Momentum + obrót','Siła vs BTC']
def run(b,name,cost):
    trades=[]; i=30
    while i < len(b)-2:
        if sig(name,b,i):
            e=b[i+1]['o']; atr=b[i]['atr']; stop=e*(1-2*atr/100); tgt=e*(1+4*atr/100)
            if name=='VWAP powrót': tgt=max(b[i]['vwap'], e*1.003)
            ex=None
            for j in range(i+1, min(i+49, len(b))):
                if b[j]['l']<=stop: ex=stop; break
                if b[j]['h']>=tgt: ex=tgt; break
            if ex is None: ex=b[min(i+48,len(b)-1)]['c']; j=min(i+48,len(b)-1)
            trades.append(dict(t=b[i+1]['t'], r=(ex/e-1)*100-cost))
            i=j+1
        else: i+=1
    return trades
def summ(tr):
    if not tr: return dict(n=0)
    r=[x['r'] for x in tr]; w=[x for x in r if x>0]; l=[-x for x in r if x<=0]
    comp=1
    for x in r: comp*=1+x/100*0.5  # 50% portfela na transakcję
    return dict(n=len(r), win=round(len(w)/len(r)*100), avg=round(sum(r)/len(r),2), pf=round(sum(w)/sum(l),2) if l else 99, comp50=round((comp-1)*100,1))
data={p:feats(load(p)) for p in P}
split=data['SOL-USD'][0]['t']+120*86400
res={}
for scen,fx in [('aplikacja (PLN, przewalutowanie 0,5%)',1.0),('konto w USD/USDC (bez przewalutowania)',0.0)]:
    res[scen]={}
    for s in SETUPS:
        allT=[]
        for p,b in data.items():
            cost=fx+0.2+2*SPREAD.get(p,0.0015)*100
            allT+= [dict(x,p=p) for x in run(b,s,cost)]
        allT.sort(key=lambda x:x['t'])
        res[scen][s]=dict(caly=summ(allT), w_probie=summ([x for x in allT if x['t']<split]), poza_proba=summ([x for x in allT if x['t']>=split]),
            per_coin={p:summ([x for x in allT if x['p']==p])['avg'] if any(x['p']==p for x in allT) else None for p in P})
bh={p:round((b[-1]['c']/b[0]['c']-1)*100,1) for p,b in data.items()}
bh['BTC-USD']=round((list(btc.values())[-1]['c']/list(btc.values())[0]['c']-1)*100,1)
json.dump(dict(res=res,bh=bh),open('/tmp/claude-0/bt/res.json','w'),ensure_ascii=False,indent=1)
for scen in res:
    print('==',scen)
    for s,v in res[scen].items(): print(f"{s:20s} all {v['caly']} | IS {v['w_probie']} | OOS {v['poza_proba']}")
print('buy&hold 6m', bh)
