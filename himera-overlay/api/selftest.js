const { put } = require('@vercel/blob');
module.exports = async (req, res) => {
  const t = process.env.BLOB_READ_WRITE_TOKEN || '';
  const base = 'https://' + (t.split('_')[3] || '').toLowerCase() + '.public.blob.vercel-storage.com/';
  const out = { hasToken: !!t, base };
  try {
    const opt = { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 };
    const a = await put('himera/test.json', JSON.stringify({ v: 1, at: Date.now() }), opt);
    out.urlFromPut = a.url;
    let r = await fetch(base + 'himera/test.json?t=' + Date.now(), { cache: 'no-store' }); out.read1 = await r.text();
    await put('himera/test.json', JSON.stringify({ v: 2, at: Date.now() }), opt);
    r = await fetch(base + 'himera/test.json?t=' + Date.now() + 'x', { cache: 'no-store' }); out.read2 = await r.text(); out.cache2 = r.headers.get('x-vercel-cache') || r.headers.get('age');
  } catch (e) { out.err = String(e && e.message || e); }
  res.setHeader('Cache-Control', 'no-store'); res.json(out);
};
