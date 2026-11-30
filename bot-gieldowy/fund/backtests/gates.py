"""Domain Fund: idea backtests on 4y daily candles + the 7 gates. Long-only spot, 1x.
Costs per side: fee 0.10% + half-spread 0.05% + slippage 0.05% = 0.20% (round trip 0.40%). Gate 2 doubles it."""
import json, os, random, statistics as st, itertools, sys
random.seed(7)
RAW = os.path.join(os.path.dirname(__file__), 'raw')
COINS = [f[:-5] for f in sorted(os.listdir(RAW))]
D = {}
for c in COINS:
    rows = json.load(open(os.path.join(RAW, c + '.json')))  # [t, low, high, open, close, vol]
    D[c] = [dict(t=r[0], l=r[2 - 1], h=r[2], o=r[3], c=r[4], v=r[5]) for r in rows]
COST = 0.002
BTC = D['BTC']; BTCI = {b['t']: i for i, b in enumerate(BTC)}

def sma(a, n, i): return sum(a[i - n + 1:i + 1]) / n if i >= n - 1 else None
def atr(b, n, i):
    if i < n: return None
    tr = [max(b[k]['h'] - b[k]['l'], abs(b[k]['h'] - b[k - 1]['c']), abs(b[k]['l'] - b[k - 1]['c'])) for k in range(i - n + 1, i + 1)]
    return sum(tr) / n

def btc_regime(t):
    i = BTCI.get(t)
    if i is None or i < 200: return 'brak'
    cl = [b['c'] for b in BTC[:i + 1]]
    s200 = sum(cl[-200:]) / 200; s50 = sum(cl[-50:]) / 50
    if cl[-1] > s200 and s50 > s200: return 'hossa'
    if cl[-1] < s200 and s50 < s200: return 'bessa'
    return 'boczny'

# ---------- ideas: each returns list of trades {coin, t_in, t_out, ret_gross} ----------
def idea_breakout(b, coin, p):
    hi_n, ex_n = p['hi'], p['ex']
    cl = [x['c'] for x in b]; out = []; i = max(hi_n, 60)
    while i < len(b) - 1:
        s50, s50p = sma(cl, 50, i), sma(cl, 50, i - 5)
        if cl[i] > max(cl[i - hi_n:i]) and s50 and cl[i] > s50 and s50 > s50p:
            e = b[i + 1]['o']; j = i + 1
            while j < len(b) - 1 and not (cl[j] < min(cl[j - ex_n:j])): j += 1
            x = b[j + 1]['o'] if j + 1 < len(b) else cl[j]
            out.append(dict(coin=coin, t_in=b[i + 1]['t'], t_out=b[min(j + 1, len(b) - 1)]['t'], g=x / e - 1)); i = j + 1
        else: i += 1
    return out

def idea_squeeze(b, coin, p):
    n, hold = p['n'], p['hold']
    cl = [x['c'] for x in b]; out = []; i = 120
    while i < len(b) - 1:
        rng = [(max(x['h'] for x in b[k - n:k]) - min(x['l'] for x in b[k - n:k])) / b[k]['c'] for k in range(i - 100, i)]
        now = (max(x['h'] for x in b[i - n:i]) - min(x['l'] for x in b[i - n:i])) / cl[i - 1]
        vavg = sum(x['v'] for x in b[i - 20:i]) / 20
        if now <= sorted(rng)[int(len(rng) * 0.2)] and cl[i] > max(x['h'] for x in b[i - n:i]) and b[i]['v'] > 1.5 * vavg:
            e = b[i + 1]['o']; stop = min(x['l'] for x in b[i - n:i]); j = i + 1
            while j < len(b) - 1 and j - i < hold and b[j]['l'] > stop: j += 1
            x = stop if b[j]['l'] <= stop and j - i < hold else (b[j + 1]['o'] if j + 1 < len(b) else cl[j])
            out.append(dict(coin=coin, t_in=b[i + 1]['t'], t_out=b[min(j + 1, len(b) - 1)]['t'], g=x / e - 1)); i = j + 1
        else: i += 1
    return out

def idea_flush(b, coin, p):
    drop, hold = p['drop'], p['hold']
    cl = [x['c'] for x in b]; out = []; i = 200
    while i < len(b) - 1:
        s200 = sma(cl, 200, i)
        if cl[i] / cl[i - 1] - 1 <= -drop and (b[i]['c'] - b[i]['l']) / max(1e-12, b[i]['h'] - b[i]['l']) > 0.3 and cl[i] > s200 * 0.85:
            e = b[i + 1]['o']; j = min(i + hold, len(b) - 2)
            x = b[j + 1]['o']
            out.append(dict(coin=coin, t_in=b[i + 1]['t'], t_out=b[j + 1]['t'], g=x / e - 1)); i = j + 1
        else: i += 1
    return out

def idea_rsi2(b, coin, p):
    lo, ma = p['lo'], p['ma']
    cl = [x['c'] for x in b]; out = []; i = 200
    def rsi2(k):
        g = [max(0, cl[m] - cl[m - 1]) for m in range(k - 1, k + 1)]; l = [max(0, cl[m - 1] - cl[m]) for m in range(k - 1, k + 1)]
        return 100 if sum(l) == 0 else 100 - 100 / (1 + sum(g) / sum(l))
    while i < len(b) - 1:
        if cl[i] > sma(cl, 200, i) and rsi2(i) < lo:
            e = b[i + 1]['o']; j = i + 1
            while j < len(b) - 1 and j - i < 10 and cl[j] < sma(cl, ma, j): j += 1
            x = b[j + 1]['o'] if j + 1 < len(b) else cl[j]
            out.append(dict(coin=coin, t_in=b[i + 1]['t'], t_out=b[min(j + 1, len(b) - 1)]['t'], g=x / e - 1)); i = j + 1
        else: i += 1
    return out

def rotation(p, coins=None):
    """Weekly: hold top-k coins by lookback return that are above SMA50; BTC filter: BTC > SMA100. Trades = coin-week holdings."""
    lb, k = p['lb'], p['k']; coins = coins or COINS
    idx = {c: {x['t']: i for i, x in enumerate(D[c])} for c in coins}
    out = []
    for bi in range(max(lb, 100), len(BTC) - 8, 7):
        t = BTC[bi]['t']; t2 = BTC[bi + 7]['t']
        btc_cl = [x['c'] for x in BTC[:bi + 1]]
        if btc_cl[-1] < sum(btc_cl[-100:]) / 100: continue
        sc = []
        for c in coins:
            i = idx[c].get(t); j = idx[c].get(t2)
            if i is None or j is None or i < max(lb, 50): continue
            cl = [x['c'] for x in D[c][:i + 1]]
            if cl[-1] < sum(cl[-50:]) / 50: continue
            sc.append((cl[-1] / cl[-1 - lb] - 1, c, i, j))
        for _, c, i, j in sorted(sc, reverse=True)[:k]:
            b = D[c]; out.append(dict(coin=c, t_in=b[i + 1]['t'], t_out=b[j + 1]['t'] if j + 1 < len(b) else b[j]['t'], g=(b[j + 1]['o'] if j + 1 < len(b) else b[j]['c']) / b[i + 1]['o'] - 1))
    return out

IDEAS = {
    'Wybicie trendu (20-dniowy szczyt)': (idea_breakout, [dict(hi=h, ex=e) for h in (15, 20, 30, 55) for e in (10, 20)]),
    'Ściśnięcie zmienności': (idea_squeeze, [dict(n=n, hold=h) for n in (7, 10, 14) for h in (10, 20)]),
    'Odbicie po wyprzedaży (flush)': (idea_flush, [dict(drop=d, hold=h) for d in (0.08, 0.10, 0.12) for h in (2, 3, 5)]),
    'RSI(2) w trendzie': (idea_rsi2, [dict(lo=l, ma=m) for l in (5, 10, 15) for m in (5, 10)]),
    'Rotacja momentum (top 3 tygodniowo)': (None, [dict(lb=lb, k=k) for lb in (14, 30, 60) for k in (2, 3, 5)]),
}

def run(name, p, coins=None):
    f, _ = IDEAS[name]
    if f is None: return rotation(p, coins)
    tr = []
    for c in (coins or COINS): tr += f(D[c], c, p)
    return sorted(tr, key=lambda x: x['t_in'])

def net(tr, cost=COST): return [x['g'] - 2 * cost for x in tr]
def stats(r):
    if not r: return dict(n=0, win=0, avg=0, pf=0, tot=0)
    w = [x for x in r if x > 0]; l = [-x for x in r if x <= 0]
    return dict(n=len(r), win=round(100 * len(w) / len(r)), avg=round(100 * st.mean(r), 2), pf=round(sum(w) / sum(l), 2) if l else 99, tot=round(100 * sum(r), 1))
def equity_dd(r, alloc=0.2):
    eq = 1; pk = 1; dd = 0
    for x in r: eq *= 1 + alloc * x; pk = max(pk, eq); dd = max(dd, 1 - eq / pk)
    return eq - 1, dd

DAY = 86400; T0 = BTC[0]['t']; T1 = BTC[-1]['t']
def walk_forward(name):
    """tune on 12 months, test next 3, roll forward"""
    grid = IDEAS[name][1]; cache = {json.dumps(p): run(name, p) for p in grid}
    oos = []; s = T0 + 200 * DAY
    while s + 365 * DAY + 90 * DAY <= T1 + DAY:
        tr_end = s + 365 * DAY; te_end = tr_end + 90 * DAY
        best = max(grid, key=lambda p: sum(net([x for x in cache[json.dumps(p)] if s <= x['t_in'] < tr_end])))
        oos += [x for x in cache[json.dumps(best)] if tr_end <= x['t_in'] < te_end]
        s += 90 * DAY
    return oos, cache

def random_baseline(trades, n=200):
    """random entries, same holding time, same coins"""
    res = []
    for _ in range(n):
        r = []
        for x in trades:
            b = D[x['coin']]; hold = max(1, (x['t_out'] - x['t_in']) // DAY)
            i = random.randrange(200, len(b) - hold - 1)
            r.append(b[i + hold]['o'] / b[i]['o'] - 1 - 2 * COST)
        res.append(st.mean(r))
    return st.median(res)

def buy_hold(trades):
    """same coins, held over the same total days"""
    r = [D[x['coin']][-1]['c'] / D[x['coin']][200]['c'] - 1 for x in trades[:1]]
    days = {c: len(D[c]) - 200 for c in COINS}
    per_day = st.mean([(D[c][-1]['c'] / D[c][200]['c']) ** (1 / days[c]) - 1 for c in COINS])
    avg_hold = st.mean([max(1, (x['t_out'] - x['t_in']) / DAY) for x in trades])
    return (1 + per_day) ** avg_hold - 1 - 2 * COST

def monte_carlo(r, n=1000, alloc=0.2):
    dds = []
    for _ in range(n):
        s = r[:]; random.shuffle(s); dds.append(equity_dd(s, alloc)[1])
    return sorted(dds)[int(n * 0.95)]

out = {}
for name in IDEAS:
    oos, cache = walk_forward(name)
    r = net(oos); r2 = net(oos, 2 * COST)
    S = stats(r); S2 = stats(r2)
    grid_pos = [sum(net(v)) > 0 for v in cache.values()]
    coin_pos = {}
    for x, y in zip(oos, r): coin_pos.setdefault(x['coin'], []).append(y)
    coins_ok = sum(1 for v in coin_pos.values() if sum(v) > 0) / max(1, len(coin_pos))
    reg = {}
    for x, y in zip(oos, r): reg.setdefault(btc_regime(x['t_in']), []).append(y)
    reg_s = {k: round(100 * st.mean(v), 2) for k, v in reg.items() if k != 'brak'}
    rb = random_baseline(oos) if oos else 0; bh = buy_hold(oos) if oos else 0
    mc = monte_carlo(r) if r else 1
    G = {
        '1 Powód': True,
        '2 Koszty x2': S2['tot'] > 0,
        '3 Poza próbą': S['tot'] > 0,
        '4 Odporność': (sum(grid_pos) / len(grid_pos) >= 0.7) and coins_ok >= 0.5 and sum(1 for v in reg_s.values() if v > 0) >= 2,
        '5 Szczęście (MC)': mc <= 0.15,
        '6 Baseline': bool(r) and st.mean(r) > max(rb, bh),
        '7 Próbka': S['n'] >= 50,
    }
    out[name] = dict(oos=S, oos_2x=S2, grid_positive=f"{sum(grid_pos)}/{len(grid_pos)}", coins_positive=round(100 * coins_ok), regimes=reg_s,
                     random_avg=round(100 * rb, 2), buyhold_avg=round(100 * bh, 2), mc_dd95=round(100 * mc, 1), eq_dd=[round(100 * v, 1) for v in equity_dd(r)],
                     gates=G, passed=sum(G.values()))
    print(name, json.dumps(out[name], ensure_ascii=False), flush=True)
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'gates.json'), 'w'), ensure_ascii=False, indent=1)
