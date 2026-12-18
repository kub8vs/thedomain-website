const { put } = require('@vercel/blob');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  const pin = process.env.PANEL_PIN || '';
  if (!pin || String(b.pin || '').trim() !== pin) { await wait(1200); return res.status(401).json({ error: 'pin' }); }
  if (b.check) return res.json({ ok: true });
  const data = { himera: b.himera || {}, moly: b.moly || {} };
  const stamp = Date.now();
  const body = JSON.stringify({ stamp, data });
  const opt = { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 };
  await put('himera/config.json', body, opt);
  try { await put('himera/historia/' + stamp + '.json', body, opt); } catch (e) {}
  res.json({ ok: true, stamp });
};
