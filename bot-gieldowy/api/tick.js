import { authorized, deny } from '../lib/auth.js';
import { runTick, newState } from '../lib/engine.js';
import { saveState } from '../lib/store.js';
import { runFund } from '../lib/fund.js';

export const config = { maxDuration: 180 };

export default async function handler(req, res) {
  if (!authorized(req)) return deny(res);
  // reset eksperymentu: tylko z sekretem crona (nie z telefonu)
  if (req.query?.reset === '1' && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`) {
    await saveState(newState());
    return res.status(200).json({ reset: true });
  }
  const manual = req.method === 'POST';
  try {
    const fundForce = req.query?.fund === '1' && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;
    const [out, fund] = await Promise.all([
      runTick({ source: manual ? 'ręcznie' : 'automat', force: manual }).catch(e => ({ error: String(e.message || e) })),
      runFund({ force: fundForce }).catch(e => ({ error: String(e.message || e) })),
    ]);
    res.status(200).json({ ...out, fund });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e.message || e) });
  }
}
