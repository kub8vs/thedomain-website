import json
pairs=['SOL','DOGE','SHIB','PEPE','BONK','WIF','FARTCOIN','PENGU','TRUMP']
spread={'SOL':0.0002,'DOGE':0.0005,'SHIB':0.001,'PEPE':0.001,'BONK':0.001,'WIF':0.0008,'FARTCOIN':0.001,'PENGU':0.001,'TRUMP':0.0008}
data={p:json.load(open(p+'.json')) for p in pairs}  # [t,low,high,open,close,vol]
def run(tp,sl,tmax,mom,fx):
    res=[]
    for p,c in data.items():
        i=31
        while i<len(c)-1:
            cl=[x[4] for x in c]; 
            ch3=(cl[i]/cl[i-3]-1)*100
            v3=sum(x[5] for x in c[i-2:i+1])/3; v30=sum(x[5] for x in c[i-30:i])/30
            if ch3>=mom and cl[i]>c[i][3] and v3>1.5*v30 and c[i][0]-c[i-3][0]<=240:
                entry=c[i+1][3]; out=None
                for j in range(i+1,min(i+1+tmax,len(c))):
                    if c[j][1]<=entry*(1-sl/100): out=entry*(1-sl/100); break
                    if c[j][2]>=entry*(1+tp/100): out=entry*(1+tp/100); break
                if out is None: j=min(i+tmax,len(c)-1); out=c[j][4]
                cost=(fx*2+0.002+spread[p])*100
                res.append((out/entry-1)*100-cost); i=j+1
            else: i+=1
    n=len(res); 
    if not n: return None
    w=sum(1 for r in res if r>0)
    return n, round(100*w/n), round(sum(res)/n,2), round(sum(res)*0.2*1.86,1)  # zł at 20% of ~186 zł per trade
for fx,lab in [(0.005,'aplikacja'),(0.0,'konto USD')]:
    print(lab)
    for mom in [0.5,1.0]:
        for tp,sl in [(0.5,0.5),(1,0.7),(1.5,1),(2,1),(3,1.5)]:
            print(' mom',mom,'tp',tp,'sl',sl, run(tp,sl,10,mom,fx))
