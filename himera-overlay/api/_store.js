const DEF = require('./_defaults.js');
function blobBase() {
  const t = process.env.BLOB_READ_WRITE_TOKEN || '';
  const id = (t.split('_')[3] || '').toLowerCase();
  return 'https://' + id + '.public.blob.vercel-storage.com/';
}
async function load() {
  try {
    const r = await fetch(blobBase() + 'himera/config.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return { stamp: 0, data: {} };
    return await r.json();
  } catch (e) { return { stamp: 0, data: {} }; }
}
function merge(a, b) {
  if (b === undefined || b === null) return a;
  if (Array.isArray(b)) return b;
  if (typeof b === 'object' && a && typeof a === 'object' && !Array.isArray(a)) {
    const o = Object.assign({}, a);
    for (const k of Object.keys(b)) o[k] = merge(a[k], b[k]);
    return o;
  }
  return b;
}
async function current() {
  const s = await load();
  const d = s.data || {};
  return { stamp: s.stamp || 0, himera: merge(DEF.himera, d.himera), moly: merge(DEF.moly, d.moly) };
}
module.exports = { current, DEF };
