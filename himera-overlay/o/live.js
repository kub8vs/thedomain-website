/* HIMERA · odświeża nakładkę, gdy ktoś zapisze zmiany w panelu */
(function () {
  var me = document.currentScript && document.currentScript.src || '';
  var base = me.replace(/o\/(moly\/)?live\.js.*$/, '');
  var stamp = window.__CFG_STAMP;
  function chk() {
    if (!window.fetch) return;
    fetch(base + 'api/config?stamp=1&t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (stamp === undefined) { stamp = j.stamp; return; }
        if (j.stamp !== stamp) location.reload();
      }).catch(function () {});
  }
  setInterval(chk, 15000);
})();
