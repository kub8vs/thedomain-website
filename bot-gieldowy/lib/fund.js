// DOMAIN FUND: portfel testowy (200 zł, wirtualnie) wg promptu "One-Person AI Hedge Fund".
// Handluje WYŁĄCZNIE setupami, które przeszły 7 bramek w teście na ~4 latach świec dziennych (fund/gates.csv).
// Dziś jedyny taki setup: "Ściśnięcie zmienności" z filtrem reżimu (brak wejść, gdy BTC jest w bessie).
// Bez AI. Decyzje raz dziennie po zamknięciu świecy (00:00 UTC), stopy sprawdzane co 5 minut.
import { put } from '@vercel/blob';
import { usdPln } from './market.js';
import { notify } from './push.js';

export const FUND = {
  START: 200, RISK: 0.009, MAX_POS: 4, MAX_SHARE: 0.25, FEE: 0.001, HOLD_DAYS: 20, DAILY_LOSS: 0.03, KILL_DD: 0.15,
  COINS: ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'DOT', 'LTC', 'BCH', 'SHIB', 'UNI', 'ATOM', 'NEAR', 'AAVE', 'XLM', 'FIL', 'ICP', 'PEPE', 'BONK', 'WIF'],
  SETUP: 'Ściśnięcie zmienności + filtr reżimu',
};
const PATH = 'stan/fund.json';
const r2 = x => Math.round(x * 100) / 100;
const zl = x => x.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function blobBase() {
  const m = /^vercel_blob_rw_([^_]+)_/.exec(process.env.BLOB_READ_WRITE_TOKEN || '');
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com/` : null;
}
export async function loadFund({ fresh = false } = {}) {
  const base = blobBase(); if (!base) return null;
  const r = await fetch(`${base}${PATH}${fresh ? `?v=${Date.now()}` : ''}`, { cache: 'no-store' });
  return r.ok ? await r.json() : null;
}
async function saveFund(f) {
  f.savedAt = new Date().toISOString();
  await put(PATH, JSON.stringify(f), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
}
function init() { return { cash: FUND.START, positions: {}, trades: [], log: [], peak: FUND.START, dayStart: { day: '', value: FUND.START }, lastScanDay: '', lastBriefDay: '', killed: false, startedAt: new Date().toISOString() }; }

async function getJSON(url, ms = 8000) {
  const r = await fetch(url, { headers: { 'User-Agent': 'domain-fund' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const ticker = async c => { const t = await getJSON(`https://api.exchange.coinbase.com/products/${c}-USD/ticker`); return { bid: +t.bid, ask: +t.ask }; };
// ostatnie ~300 zamkniętych świec dziennych, od najstarszej: {t,l,h,o,c,v}
async function daily(c) {
  const rows = await getJSON(`https://api.exchange.coinbase.com/products/${c}-USD/candles?granularity=86400`);
  const today = Math.floor(Date.now() / 86400e3) * 86400;
  return rows.filter(r => r[0] < today).map(r => ({ t: r[0], l: r[1], h: r[2], o: r[3], c: r[4], v: r[5] })).reverse();
}
async function inBatches(list, n, fn) { const out = []; for (let i = 0; i < list.length; i += n) out.push(...await Promise.all(list.slice(i, i + n).map(fn))); return out; }

export function btcRegime(b) {
  if (b.length < 200) return 'brak danych';
  const cl = b.map(x => x.c), s200 = cl.slice(-200).reduce((a, x) => a + x, 0) / 200, s50 = cl.slice(-50).reduce((a, x) => a + x, 0) / 50, last = cl.at(-1);
  if (last > s200 && s50 > s200) return 'hossa';
  if (last < s200 && s50 < s200) return 'bessa';
  return 'boczny';
}
// sygnał ściśnięcia na ostatniej zamkniętej świecy (jak w teście: n=10)
export function squeeze(b, n = 10) {
  const i = b.length - 1; if (i < 121) return null;
  const range = k => (Math.max(...b.slice(k - n, k).map(x => x.h)) - Math.min(...b.slice(k - n, k).map(x => x.l)));
  const hist = []; for (let k = i - 100; k < i; k++) hist.push(range(k) / b[k].c);
  const now = range(i) / b[i - 1].c, thr = hist.sort((a, c) => a - c)[Math.floor(hist.length * 0.2)];
  const top = Math.max(...b.slice(i - n, i).map(x => x.h)), stop = Math.min(...b.slice(i - n, i).map(x => x.l));
  const vavg = b.slice(i - 20, i).reduce((a, x) => a + x.v, 0) / 20;
  const tight = now <= thr, broke = b[i].c > top, vol = b[i].v > 1.5 * vavg;
  return { signal: tight && broke && vol, tight, broke, vol: +(b[i].v / vavg).toFixed(2), stop, top, close: b[i].c, rangePct: +(now * 100).toFixed(1), thrPct: +(thr * 100).toFixed(1) };
}

function value(f, px, fx) {
  let v = f.cash;
  for (const [c, p] of Object.entries(f.positions)) v += p.qty * (px[c]?.bid ?? p.entryUSD) * fx * (1 - FUND.FEE);
  return v;
}
function sell(f, c, bid, fx, why, at) {
  const p = f.positions[c]; const got = p.qty * bid * fx * (1 - FUND.FEE);
  f.cash += got; delete f.positions[c];
  const t = { id: crypto.randomUUID(), at, side: 'SPRZEDAŻ', symbol: c, priceUSD: bid, amountPLN: r2(got), plPLN: r2(got - p.costPLN), reason: why };
  f.trades.unshift(t); return t;
}

export async function runFund({ force = false } = {}) {
  const now = new Date(), at = now.toISOString(), day = at.slice(0, 10);
  let f = (await loadFund({ fresh: true })) || init();
  const ev = [];
  const held = Object.keys(f.positions);
  const fx = (await usdPln()).rate;
  const px = Object.fromEntries(await inBatches(held, 5, async c => [c, await ticker(c).catch(() => null)]));

  // 1) stopy co 5 minut ("stop leży na giełdzie od momentu otwarcia")
  for (const c of held) {
    const q = px[c]; if (!q) continue;
    if (q.bid <= f.positions[c].stopUSD) ev.push(sell(f, c, q.bid, fx, `stop ${f.positions[c].stopUSD.toPrecision(5)} USD`, at));
  }
  let total = value(f, px, fx);
  f.peak = Math.max(f.peak, total);
  if (f.dayStart.day !== day) f.dayStart = { day, value: total };
  const dayLoss = 1 - total / f.dayStart.value, dd = 1 - total / f.peak;
  if (dd >= FUND.KILL_DD && !f.killed) { f.killed = true; f.log.unshift({ at, text: `WYŁĄCZNIK: -${(dd * 100).toFixed(1)}% od szczytu. Zatrzymuję nowe wejścia, czekam na Ciebie.` }); }

  // 2) raz dziennie po zamknięciu świecy: wyjścia czasowe i nowe sygnały
  let scan = null;
  if (f.lastScanDay !== day || force) {
    const bars = Object.fromEntries((await inBatches(FUND.COINS, 6, async c => [c, await daily(c).catch(() => null)])).filter(x => x[1]?.length));
    const regime = btcRegime(bars.BTC || []);
    for (const c of Object.keys(f.positions)) {
      const age = (now - new Date(f.positions[c].at)) / 86400e3;
      if (age >= FUND.HOLD_DAYS) { const q = px[c] || await ticker(c); ev.push(sell(f, c, q.bid, fx, `${FUND.HOLD_DAYS} dni minęło`, at)); }
    }
    const sig = {};
    for (const [c, b] of Object.entries(bars)) { const s = squeeze(b); if (s) sig[c] = s; }
    const cands = Object.entries(sig).filter(([c, s]) => s.signal && !f.positions[c]);
    const blocked = regime === 'bessa' ? 'BTC w bessie (filtr reżimu)' : f.killed ? 'wyłącznik po -15%' : dayLoss >= FUND.DAILY_LOSS ? 'dzienny limit straty -3%' : null;
    const bought = [];
    if (!blocked) {
      for (const [c, s] of cands) {
        if (Object.keys(f.positions).length >= FUND.MAX_POS) break;
        const q = await ticker(c); const dist = (q.ask - s.stop) / q.ask;
        if (dist <= 0.005) continue;
        total = value(f, px, fx);
        const amt = Math.min(total * FUND.RISK / dist, total * FUND.MAX_SHARE, f.cash);
        if (amt < 10) continue;
        f.cash -= amt;
        f.positions[c] = { qty: amt * (1 - FUND.FEE) / (q.ask * fx), entryUSD: q.ask, stopUSD: s.stop, costPLN: amt, at, setup: FUND.SETUP };
        px[c] = q;
        const t = { id: crypto.randomUUID(), at, side: 'KUPNO', symbol: c, priceUSD: q.ask, amountPLN: r2(amt), reason: `${FUND.SETUP}: wybicie z ${s.rangePct}% zakresu, obrót x${s.vol}, stop ${s.stop.toPrecision(5)} (ryzyko ${(FUND.RISK * 100).toFixed(1)}%)` };
        f.trades.unshift(t); ev.push(t); bought.push(c);
      }
    }
    const near = Object.entries(sig).filter(([, s]) => s.tight && !s.signal).map(([c]) => c);
    scan = { day, regime, signals: cands.map(([c]) => c), bought, blocked: cands.length ? blocked : null, tight: near };
    f.scan = scan; f.lastScanDay = day;
    f.log.unshift({ at, text: `Skan ${day}: reżim BTC ${regime}. Sygnały: ${cands.map(([c]) => c).join(', ') || 'brak'}${cands.length && blocked ? ` (zablokowane: ${blocked})` : ''}. Ściśnięte, czekają na wybicie: ${near.join(', ') || 'brak'}.` });
  }
  total = value(f, px, fx);

  // 3) raport poranny o 8:00 czasu polskiego (7:00 UTC zimą)
  const plHour = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Warsaw' }).format(now);
  let brief = null;
  if (plHour >= 8 && f.lastBriefDay !== day) {
    const s = f.scan || {};
    const pos = Object.entries(f.positions).map(([c, p]) => `${c} (stop ${p.stopUSD.toPrecision(4)})`).join(', ') || 'brak';
    brief = { title: `Domain Fund: ${zl(total)} zł`, body: `Reżim BTC: ${s.regime || '?'}. ${s.signals?.length ? `Sygnały: ${s.signals.join(', ')}.` : 'Dziś brak transakcji: żaden setup nie spełnia warunków.'} Pozycje: ${pos}. Na celowniku: ${(s.tight || []).slice(0, 4).join(', ') || 'brak'}.`.slice(0, 230), tag: 'brief-' + day };
    f.brief = { at, ...brief }; f.lastBriefDay = day;
  }
  f.trades = f.trades.slice(0, 300); f.log = f.log.slice(0, 60);
  f.lastValue = r2(total); f.fx = fx;
  if (ev.length || scan || brief || force) await saveFund(f);
  const msgs = ev.map(t => ({ title: `Fund ${t.side === 'KUPNO' ? 'kupił' : 'sprzedał'} ${t.symbol} za ${zl(t.amountPLN)} zł${t.plPLN != null ? ` (${t.plPLN >= 0 ? '+' : '−'}${zl(Math.abs(t.plPLN))} zł)` : ''}`, body: t.reason.slice(0, 200), tag: 'fund-' + t.id }));
  if (brief) msgs.push(brief);
  if (msgs.length) await notify(msgs).catch(() => {});
  return { value: r2(total), events: ev.length, scan, brief: brief?.body || null };
}
