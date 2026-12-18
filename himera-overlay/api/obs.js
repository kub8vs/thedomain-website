const build = require('../o/obs-build.js');
module.exports = (req, res) => {
  const q = req.query || {};
  const os = q.os === 'mac' ? 'mac' : 'win';
  const w = [1280, 1920, 2560, 3840].includes(+q.w) ? +q.w : 1920;
  const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host) + '/o/';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (q.dl) res.setHeader('Content-Disposition', 'attachment; filename="HIMERA-' + os + '-' + w + '.json"');
  res.end(JSON.stringify(build(os, w, base), null, 2));
};
