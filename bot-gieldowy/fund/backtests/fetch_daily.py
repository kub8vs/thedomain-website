import json, urllib.request, time, datetime as dt, sys
coins=['BTC','ETH','SOL','XRP','DOGE','ADA','AVAX','LINK','DOT','LTC','BCH','SHIB','UNI','ATOM','NEAR','AAVE','XLM','FIL','ICP','PEPE','BONK','WIF']
end=int(time.time())//86400*86400
for c in coins:
    out={}
    for k in range(5):
        e=end-k*300*86400; s=e-300*86400
        u=f"https://api.exchange.coinbase.com/products/{c}-USD/candles?granularity=86400&start={dt.datetime.fromtimestamp(s,dt.UTC).strftime('%Y-%m-%dT%H:%M:%SZ')}&end={dt.datetime.fromtimestamp(e,dt.UTC).strftime('%Y-%m-%dT%H:%M:%SZ')}"
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'research'}),timeout=20))
            for x in r: out[x[0]]=x
        except Exception as ex: print(c,k,ex)
        time.sleep(0.2)
    rows=sorted(out.values())
    json.dump(rows,open(f'raw/{c}.json','w'))
    print(c,len(rows), dt.datetime.fromtimestamp(rows[0][0],dt.UTC).date() if rows else None, flush=True)
