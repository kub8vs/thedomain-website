const { current } = require('./_store.js');
module.exports = async (req, res) => {
  const c = await current();
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = req.query || {};
  if (q.fmt === 'js') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.end('window.HIMERA_CONFIG=' + JSON.stringify(c.himera) + ';window.MOLY=' + JSON.stringify(c.moly) + ';window.__CFG_STAMP=' + JSON.stringify(c.stamp) + ';');
  }
  if (q.stamp) return res.json({ stamp: c.stamp });
  if (q.defaults) return res.json(require('./_defaults.js'));
  res.json(c);
};
