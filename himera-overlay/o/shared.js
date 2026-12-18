/* HIMERA · OBS overlay · wspólny kod (bez frameworków, zgodny z CEF OBS) */
(function () {
  'use strict';
  var C = window.HIMERA_CONFIG || {};
  var q = new URLSearchParams(location.search);
  var H = window.H = {
    cfg: C,
    has: function (k) { return q.has(k) && q.get(k) !== '0' && q.get(k) !== 'false'; },
    get: function (k, d) { return q.has(k) ? q.get(k) : d; },
    $: function (s, r) { return (r || document).querySelector(s); },
    $$: function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  };

  /* ---------- helpers ---------- */
  H.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  H.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  function hexRgb(hex) {
    var h = String(hex || '#ff2e3a').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xff2e3a;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /* ---------- accent colour → CSS variables (bez color-mix) ---------- */
  H.applyAccent = function () {
    var rgb = hexRgb(C.accent).join(', ');
    var s = document.documentElement.style;
    s.setProperty('--acc', 'rgb(' + rgb + ')');
    [6, 10, 15, 22, 30, 45, 60, 80].forEach(function (a) {
      s.setProperty('--acc-' + a, 'rgba(' + rgb + ', ' + (a / 100) + ')');
    });
  };

  /* ---------- 1920×1080 stage scaled to the window ---------- */
  H.fit = function () {
    var st = H.$('#stage');
    if (!st) return;
    var k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    st.style.transform = 'translate(' + ((window.innerWidth - 1920 * k) / 2) + 'px,' + ((window.innerHeight - 1080 * k) / 2) + 'px) scale(' + k + ')';
  };

  /* ---------- text from config into [data-c] slots ---------- */
  H.fill = function () {
    var p = C.promo || {};
    var map = {
      brand: C.brand || 'HIMERA', sig: C.streamerIg || '', shop: C.shop || '', ig: C.instagram || '', channel: C.channel || '',
      code: p.code || '', pct: '-' + (p.percent || 0) + '%', promo: p.name || '', line: p.line || '', until: p.until || ''
    };
    H.$$('[data-c]').forEach(function (e) { e.textContent = map[e.getAttribute('data-c')] || ''; });
    H.$$('[data-hide-empty]').forEach(function (e) { if (!e.textContent.trim()) e.style.display = 'none'; });
  };

  /* ---------- clock ---------- */
  H.clock = function () {
    var els = H.$$('[data-clock]');
    if (!els.length) return;
    var t = function () {
      var d = new Date();
      var s = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      els.forEach(function (e) { e.textContent = s; });
    };
    t(); setInterval(t, 5000);
  };

  /* ---------- ticker ---------- */
  H.ticker = function () {
    var tr = H.$('[data-ticker]');
    if (!tr) return;
    var items = (C.ticker || []).map(function (t) { return '<span class="tk__i">' + H.esc(t) + '</span><i class="tk__sep"></i>'; }).join('');
    tr.innerHTML = '<div class="tk__run">' + items + items + items + items + '</div>';
  };

  /* ---------- huge outlined wordmark in the background ---------- */
  H.bigword = function () {
    H.$$('[data-bigword]').forEach(function (e) {
      var w = H.esc((C.brand || 'HIMERA').toUpperCase());
      var one = '<span>' + w + '</span><span>' + w + '</span>';
      e.innerHTML = '<div class="bw__run">' + one + one + '</div>';
    });
  };

  /* ---------- staggered entrances ---------- */
  H.enter = function () {
    H.$$('[data-in]').forEach(function (e, i) {
      var d = e.getAttribute('data-in');
      e.style.animationDelay = (d === '' ? i * 0.09 : parseFloat(d)) + 's';
      e.classList.add('in');
    });
  };

  /* =====================================================================
     QR code (byte mode, ECC M, wersje 1–9). Rysuje SVG.
     ===================================================================== */
  H.qr = (function () {
    var EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22];
    var BL = [0, [[1, 16]], [[1, 28]], [[1, 44]], [[2, 32]], [[2, 43]], [[4, 27]], [[4, 31]], [[2, 38], [2, 39]], [[3, 36], [2, 37]]];
    var AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
    var REM = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0];
    function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
    function divisor(deg) {
      var r = []; for (var i = 0; i < deg; i++) r.push(0); r[deg - 1] = 1; var root = 1;
      for (i = 0; i < deg; i++) { for (var j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); }
      return r;
    }
    function rsRem(data, div) {
      var r = div.map(function () { return 0; });
      data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); });
      return r;
    }
    function utf8(s) { return Array.prototype.slice.call(unescape(encodeURIComponent(s))).map(function (c) { return c.charCodeAt(0); }); }
    function make(text) {
      var bytes = utf8(text), v, cap;
      for (v = 1; v <= 9; v++) { cap = BL[v].reduce(function (a, g) { return a + g[0] * g[1]; }, 0); if (4 + 8 + bytes.length * 8 <= cap * 8) break; }
      if (v > 9) v = 9;
      var bits = [];
      function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
      put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
      put(0, Math.min(4, cap * 8 - bits.length));
      while (bits.length % 8) bits.push(0);
      var data = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
      for (var p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xEC);
      var blocks = [], k = 0, div = divisor(EC[v]);
      BL[v].forEach(function (g) { for (var n = 0; n < g[0]; n++) { var d = data.slice(k, k + g[1]); k += g[1]; blocks.push({ d: d, e: rsRem(d, div) }); } });
      var out = [], maxD = Math.max.apply(null, blocks.map(function (b) { return b.d.length; }));
      for (i = 0; i < maxD; i++) blocks.forEach(function (b) { if (i < b.d.length) out.push(b.d[i]); });
      for (i = 0; i < EC[v]; i++) blocks.forEach(function (b) { out.push(b.e[i]); });

      var N = v * 4 + 17, M = [], F = [];
      for (i = 0; i < N; i++) { M.push([]); F.push([]); for (j = 0; j < N; j++) { M[i].push(false); F[i].push(false); } }
      function set(x, y, d) { M[y][x] = d; F[y][x] = true; }
      for (i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      function finder(cx, cy) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var x = cx + dx, y = cy + dy, dist = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < N && y >= 0 && y < N) set(x, y, dist !== 2 && dist !== 4);
        }
      }
      finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
      var al = AL[v];
      al.forEach(function (ay, ai) {
        al.forEach(function (ax, aj) {
          if ((ai === 0 && aj === 0) || (ai === 0 && aj === al.length - 1) || (ai === al.length - 1 && aj === 0)) return;
          for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        });
      });
      function format(mask) {
        var d = (0 << 3) | mask, r = d;
        for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        var b = ((d << 10) | r) ^ 0x5412;
        function g(i) { return ((b >>> i) & 1) === 1; }
        for (i = 0; i <= 5; i++) set(8, i, g(i));
        set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
        for (i = 9; i < 15; i++) set(14 - i, 8, g(i));
        for (i = 0; i < 8; i++) set(N - 1 - i, 8, g(i));
        for (i = 8; i < 15; i++) set(8, N - 15 + i, g(i));
        set(8, N - 8, true);
      }
      format(0);
      if (v >= 7) {
        var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
        var vb = (v << 12) | r;
        for (i = 0; i < 18; i++) { var bit = ((vb >>> i) & 1) === 1, a = N - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); }
      }
      var bi = 0, total = out.length * 8;
      for (var right = N - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < N; vert++) for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert;
          if (!F[y][x] && bi < total) { M[y][x] = ((out[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
        }
      }
      var masks = [
        function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; },
        function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
        function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
        function (x, y) { return x * y % 2 + x * y % 3 === 0; },
        function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
        function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
      ];
      function apply(m) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (!F[y][x] && masks[m](x, y)) M[y][x] = !M[y][x]; }
      function penalty() {
        var s = 0, dark = 0, x, y;
        for (y = 0; y < N; y++) { var run = 1, runC = 1; for (x = 0; x < N; x++) {
          if (M[y][x]) dark++;
          if (x > 0) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
          if (x > 0) { if (M[x][y] === M[x - 1][y]) { runC++; if (runC === 5) s += 3; else if (runC > 5) s++; } else runC = 1; }
          if (x < N - 1 && y < N - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3;
        } }
        return s + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
      }
      var best = 0, bestP = 1e9;
      for (var m = 0; m < 8; m++) { apply(m); format(m); var pe = penalty(); if (pe < bestP) { bestP = pe; best = m; } apply(m); }
      apply(best); format(best);
      return { size: N, m: M };
    }
    return function (text) {
      var Q = make(text), d = '', pad = 2, S = Q.size + pad * 2;
      for (var y = 0; y < Q.size; y++) for (var x = 0; x < Q.size; x++) if (Q.m[y][x]) d += 'M' + (x + pad) + ' ' + (y + pad) + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + S + ' ' + S + '" shape-rendering="crispEdges"><rect width="' + S + '" height="' + S + '" fill="#f4f2f0"/><path d="' + d + '" fill="#070708"/></svg>';
    };
  })();
  H.renderQr = function () {
    H.$$('[data-qr]').forEach(function (e) { e.innerHTML = H.qr(C.shopUrl || ('https://' + (C.shop || ''))); });
  };

  /* =====================================================================
     Ikony + social media
     ===================================================================== */
  H.icon = function (t) {
    var I = {
      ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
      yt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="5" width="19" height="14" rx="4.5"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/></svg>',
      kick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5.5"/><path d="M9 7.5v9M9 12l5-4.5M10.5 11l4 5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 10V7a3 3 0 0 1 6 0v3" stroke-linecap="round"/></svg>'
    };
    return I[t] || I.shop;
  };
  H.socials = function () {
    H.$$('[data-socials]').forEach(function (e) {
      e.innerHTML = (C.socials || []).map(function (x) {
        return '<div class="so"><i class="so__ic">' + H.icon(x.type) + '</i><b class="so__h">' + H.esc(x.handle) + '</b><span class="so__n">' + H.esc(x.note || '') + '</span></div>';
      }).join('');
    });
  };

  /* =====================================================================
     Baner na dole: promo / YouTube / sklep / social, z paskiem postępu
     ===================================================================== */
  function ytThumb(img) {
    var y = C.youtube || {};
    if (!img.getAttribute('data-f') && y.id) { img.setAttribute('data-f', '1'); img.src = 'https://i.ytimg.com/vi/' + y.id + '/hqdefault.jpg'; }
    else img.style.display = 'none';
  }
  H.banner = function () {
    var root = H.$('[data-banner]');
    if (!root) return;
    var p = C.promo || {}, y = C.youtube || {}, wrap = H.$('.bn__slides', root), dots = H.$('.car__dots', root), bar = H.$('.car__bar i', root);
    var ms = (C.slideSeconds || 9) * 1000, cur = -1;
    var pct = '-' + (p.percent || 0) + '%';
    var thumb = y.thumb || (y.id ? 'https://i.ytimg.com/vi/' + y.id + '/maxresdefault.jpg' : '');
    var T = {
      promo: '<div class="bs bs--promo">' +
        '<div class="bs__l"><div class="kicker">' + H.esc(p.name) + '</div><div class="pct silver">' + H.esc(pct) + '</div><div class="promo__ln"><b>' + H.esc(p.line) + '</b>' + (p.until ? ' · ' + H.esc(p.until) : '') + '</div></div>' +
        '<div class="coupon"><span class="kicker">Twój kod</span><span class="coupon__c">' + H.esc(p.code) + '</span></div>' +
        '<div class="bs__qr"><div class="qr__code" data-qr></div><div><div class="kicker">Zeskanuj</div><div class="bs__shop">' + H.esc(C.shop) + '</div></div></div></div>',
      yt: '<div class="bs bs--yt"><div class="yt__th"><div class="yt__ph">' + H.icon('yt') + '</div>' +
        (thumb ? '<img data-yt src="' + H.esc(thumb) + '" alt="">' : '') +
        '<i class="yt__play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="#fff"/></svg></i></div>' +
        '<div class="bs__tx"><div class="kicker">Ostatni odcinek</div><div class="bs__t">' + H.esc(y.title || 'Nowy odcinek już na kanale') + '</div><div class="bs__x"><i class="bs__ic">' + H.icon('yt') + '</i>' + H.esc(y.channel) + '</div></div></div>',
      shop: '<div class="bs bs--shop"><div class="emb"><div class="emb__in"><img src="assets/himera-logo-chrome.webp" alt=""></div></div>' +
        '<div class="bs__tx"><div class="kicker">Sklep</div><div class="bs__big silver">' + H.esc(C.shop) + '</div><div class="bs__x">' + H.esc(C.shopLine || '') + '</div></div></div>',
      social: '<div class="bs bs--social"><div class="bs__tx"><div class="kicker">Obserwuj</div><div class="bs__t">Bądź na bieżąco</div></div><div class="so-row" data-socials></div></div>'
    };
    var order = (C.banner || ['promo', 'yt', 'shop', 'social']).filter(function (k) { return T[k]; });
    wrap.innerHTML = order.map(function (k) { return '<div class="car__s">' + T[k] + '</div>'; }).join('');
    H.$$('img[data-yt]', wrap).forEach(function (im) { im.onerror = function () { ytThumb(im); }; });
    if (y.id && !y.title && window.fetch) {
      var vu = encodeURIComponent('https://www.youtube.com/watch?v=' + y.id);
      var setT = function (d) { if (d && d.title) H.$$('.bs--yt .bs__t', wrap).forEach(function (e) { e.textContent = d.title; }); return d && d.title; };
      fetch('https://noembed.com/embed?url=' + vu).then(function (r) { return r.json(); }).then(setT)
        .then(function (ok) { if (!ok) return fetch('https://www.youtube.com/oembed?format=json&url=' + vu).then(function (r) { return r.json(); }).then(setT); })
        .catch(function () {});
    }
    dots.innerHTML = order.map(function () { return '<i></i>'; }).join('');
    var S = H.$$('.car__s', wrap), D = H.$$('i', dots);
    function go(n) {
      if (cur >= 0) { S[cur].classList.remove('on'); S[cur].classList.add('off'); D[cur].classList.remove('on'); }
      var prev = cur; cur = n % S.length;
      setTimeout(function () { if (prev >= 0 && prev !== cur) S[prev].classList.remove('off'); }, 900);
      S[cur].classList.add('on'); D[cur].classList.add('on');
      bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
      void bar.offsetWidth;
      bar.style.transition = 'transform ' + ms + 'ms linear'; bar.style.transform = 'scaleX(1)';
    }
    if (!S.length) return;
    go(parseInt(H.get('slide', '0'), 10) || 0);
    setInterval(function () { go(cur + 1); }, ms);
  };

  /* czas na żywo od włączenia źródła */
  H.uptime = function () {
    var e = H.$('[data-uptime]');
    if (!e) return;
    var t0 = Date.now();
    function t() {
      var s = Math.floor((Date.now() - t0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
      e.textContent = h + ':' + ('0' + m).slice(-2) + ':' + ('0' + (s % 60)).slice(-2);
    }
    t(); setInterval(t, 1000);
  };

  /* =====================================================================
     Toast ("wow" powiadomienie)
     ===================================================================== */
  H.toasts = function () {
    var t = H.$('[data-toast]'), list = C.toasts || [], every = (C.toastEverySeconds || 0) * 1000;
    if (!t || !list.length || !every) return;
    var i = 0;
    function show() {
      var x = list[i++ % list.length];
      H.$('.toast__t', t).textContent = x.title; H.$('.toast__x', t).textContent = x.text;
      t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
      setTimeout(function () { t.classList.remove('show'); }, (C.toastShowSeconds || 7) * 1000);
    }
    setTimeout(function () { show(); setInterval(show, every); }, H.has('demo') ? 1800 : 20000);
  };

  /* =====================================================================
     Kick chat (Pusher websocket) + DEMO
     ===================================================================== */
  var BADGE = { moderator: 'MOD', vip: 'VIP', subscriber: 'SUB', broadcaster: 'HOST', founder: 'SUB', og: 'VIP' };
  function emotes(s) {
    return H.esc(s).replace(/\[emote:(\d+):([^\]]*)\]/g, function (_, id, name) {
      return '<img class="emote" src="https://files.kick.com/emotes/' + id + '/fullsize" alt="' + name + '">';
    });
  }
  H.chat = function (opts) {
    var box = H.$('[data-chat]');
    if (!box) return;
    opts = opts || {};
    var list = H.$('.chat__list', box) || box;
    var max = (C.chat && C.chat.max) || 14;
    var hide = opts.fade ? ((C.chat && C.chat.hideAfterSeconds) || 0) * 1000 : 0;
    var status = H.$('[data-chat-status]');
    function setStatus(s, live) { if (status) { status.textContent = s; status.classList.toggle('is-live', !!live); } }

    function add(m) {
      var row = H.el('div', 'msg');
      row.setAttribute('data-id', m.id || '');
      var badges = '';
      if (!C.chat || C.chat.showBadges !== false) {
        var seen = {};
        (m.badges || []).forEach(function (b) {
          var t = BADGE[b.type || b];
          if (t && !seen[t]) { seen[t] = 1; badges += '<b class="bdg bdg--' + t.toLowerCase() + '">' + t + '</b>'; }
        });
      }
      var col = /^#[0-9a-f]{3,8}$/i.test(m.color || '') ? m.color : '#d8d4d0';
      row.innerHTML = '<div class="msg__h">' + badges + '<span class="msg__n" style="color:' + col + '">' + H.esc(m.user) + '</span></div><div class="msg__t">' + emotes(m.text) + '</div>';
      list.appendChild(row);
      requestAnimationFrame(function () { row.classList.add('in'); });
      var rows = H.$$('.msg', list);
      while (rows.length > max) { rows.shift().remove(); }
      if (hide) setTimeout(function () { row.classList.add('out'); setTimeout(function () { row.remove(); }, 700); }, hide);
    }
    function del(id) { H.$$('.msg', list).forEach(function (r) { if (r.getAttribute('data-id') === String(id)) { r.classList.add('out'); setTimeout(function () { r.remove(); }, 600); } }); }

    function demo() {
      setStatus('DEMO', false);
      var U = [
        ['kuba_drift', '#ff6b6b', ['moderator']], ['ola.wav', '#ffd166', ['subscriber']], ['m3_comp', '#9ad1ff', []],
        ['nocnyrajd', '#c3a6ff', ['vip']], ['zuza_k', '#7ee0c3', ['subscriber']], ['bartek.e46', '#ffa94d', []],
        ['tunel_lodz', '#b0c4ff', []], ['wiktoria', '#ff9fc6', ['subscriber']], ['drop_hunter', '#e6e6e6', []]
      ];
      var T = [
        'siemka, jestem na czas', 'ten overlay to jakiś inny poziom', 'kod BLACK10 działa na kominiarki?', 'działa, sprawdzałem przed chwilą',
        'kiedy biała kominiarka wraca?', 'pozdro z Łodzi', 'flaga już wisi w garażu', 'jaki rozmiar koszulki bierzecie?',
        'M, ale wychodzi lekko oversize', 'dzisiaj nocny przejazd?', 'zamówione, -10% wjechało', 'do kiedy działa kod?',
        'bez limitu, kod BLACK10', 'naklejka na tylnej szybie robi robotę', 'GG', 'czekam na nowy drop'
      ];
      var i = 0, n = 0;
      function one() {
        var u = U[i % U.length], t = T[n % T.length]; i += 4; n++;
        add({ id: 'd' + n, user: u[0], color: u[1], badges: u[2], text: t });
      }
      for (var k = 0; k < (opts.seed || 7); k++) one();
      setInterval(one, 2600);
    }

    /* Kick od października 2026 nie wpuszcza obcych stron na swój websocket (Pusher wyłączony,
       Centrifugo tylko z Origin kick.com). Dlatego czytamy ostatnie wiadomości z publicznego
       adresu kick.com/api/v2/channels/ID/messages co 2 s (to samo robi BetterChat). */
    function poll(chId) {
      var seen = {}, order = [], first = true, fails = 0;
      setStatus('ŁĄCZĘ', false);
      function norm(m) {
        var s = m.sender || m.user || {}, idn = s.identity || {};
        return { id: m.id, user: s.username || s.slug || 'anon', color: idn.color || s.color, badges: idn.badges || [], text: m.content || '', type: m.type, at: Date.parse(m.created_at || '') || 0 };
      }
      function tick() {
        fetch('https://kick.com/api/v2/channels/' + encodeURIComponent(chId) + '/messages?t=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (j) {
            fails = 0; setStatus('LIVE', true);
            var ms = (j && j.data && (j.data.messages || j.data)) || j.messages || [];
            if (!Array.isArray(ms)) ms = [];
            var fresh = [];
            ms.forEach(function (m) { if (m && m.id != null && !seen[m.id]) { seen[m.id] = 1; order.push(m.id); fresh.push(norm(m)); } });
            while (order.length > 400) delete seen[order.shift()];
            fresh.sort(function (x, y) { return x.at - y.at; });
            if (first) { first = false; var now = Date.now(); fresh = fresh.filter(function (m) { return !m.at || now - m.at < 15 * 60000; }).slice(-6); }
            fresh.forEach(function (m) { if (!m.text || (m.type && m.type !== 'message' && m.type !== 'reply')) return; add(m); });
          })
          .catch(function () { fails++; setStatus('ŁĄCZĘ', false); })
          .then(function () { setTimeout(tick, fails ? Math.min(2000 * (fails + 1), 15000) : 2000); });
      }
      tick();
    }

    if (H.has('demo')) return demo();
    var chId = H.get('channelid', C.channelId);
    if (chId) return poll(chId);
    if (C.channel && window.fetch) {
      fetch('https://kick.com/api/v2/channels/' + encodeURIComponent(C.channel))
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.id) poll(j.id); else demo(); })
        .catch(demo);
    } else demo();
  };

  /* =====================================================================
     Countdown
     ===================================================================== */
  H.countdown = function () {
    var e = H.$('[data-count]');
    if (!e) return;
    var min = parseFloat(H.get('min', C.defaultMinutes || 5));
    var end = Date.now() + min * 60000;
    function t() {
      var s = Math.max(0, Math.round((end - Date.now()) / 1000));
      e.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2);
      if (s === 0) { e.parentNode.classList.add('is-zero'); clearInterval(iv); }
    }
    var iv = setInterval(t, 250); t();
  };

  /* ---------- boot ---------- */

  /* =====================================================================
     MOLY: baner MOLY z BMW (pół auta na banerze, pół przed nim).
     Wjazd z lewej → hamowanie → czeka → odjazd w prawo → baner Himery wraca z przejściem
     ===================================================================== */
  H.molyCar = function () {
    var M = C.moly || {};
    var target = H.$('[data-moly]'), stage = H.$('#stage');
    if (!target || !stage || M.enabled === false) return;
    var test = H.has('moly');
    var every = (test ? 0.5 : (M.everyMinutes || 4)) * 60000;
    var first = (test ? 1.2 : (M.firstAfterSeconds || 30)) * 1000;
    var hold = (test ? 4 : (M.holdSeconds || 10)) * 1000;
    var L = target.offsetLeft, T = target.offsetTop, W = target.offsetWidth, BH = target.offsetHeight, R = L + W;
    var bh = Math.round(Math.min(BH, Math.max(84, BH * 0.82)));          // wysokość belki
    var ch = Math.round(Math.max(120, Math.min(172, bh * 1.55)));        // wysokość auta
    var cw = Math.round(ch * 1968 / 633), half = Math.round(cw * 0.5);
    var jarH = Math.round(bh * 1.32), jarW = Math.round(jarH * 168 / 200);
    var tx0 = jarW + 30, tx1 = W - half - 18, tw = tx1 - tx0;
    var fs = Math.round(Math.min(bh * 0.36, tw / 9.6));
    var NS = 'http://www.w3.org/2000/svg';

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="molyMb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur id="molyMbS" stdDeviation="0 0"/></filter>';
    stage.appendChild(svg);
    var mbS = svg.querySelector('#molyMbS');

    var train = document.createElement('div');
    train.className = 'moly-train';
    train.style.cssText = 'left:0;top:' + T + 'px;width:' + (W + half) + 'px;height:' + BH + 'px';
    train.innerHTML =
      '<div class="moly-card" style="top:' + (BH - bh) + 'px;width:' + W + 'px;height:' + bh + 'px">' +
        '<div class="moly-bar"><div class="moly-bar__shine"><i></i></div></div>' +
        '<div class="moly-tx" style="left:' + tx0 + 'px;width:' + tw + 'px">' +
          '<div class="moly-k" style="font-size:' + Math.round(fs * 0.4) + 'px">' + H.esc(M.kicker || 'Mikołajki z Moly') + '</div>' +
          '<div class="moly-big" style="font-size:' + fs + 'px">' + H.esc(M.percent || '-15%') + ' z kodem <b>' + H.esc(M.code || 'BRUNO') + '</b></div>' +
          '<div class="moly-link" style="font-size:' + Math.round(fs * 0.46) + 'px">' + H.esc(M.link || 'molylabs.pl/bruno') + '</div>' +
        '</div>' +
      '</div>' +
      '<img class="moly-jar" src="assets/moly-sloik.webp" alt="" style="left:14px;bottom:4px;height:' + jarH + 'px">' +
      '<div class="moly-car" style="left:' + (W - half) + 'px;width:' + cw + 'px;height:' + ch + 'px;top:' + (BH - ch + Math.round(ch * 0.04)) + 'px">' +
        '<i class="moly-car__sh"></i>' +
        '<div class="moly-car__body">' +
          '<i class="moly-car__beam"></i><i class="moly-car__head"></i><i class="moly-car__tail"></i>' +
          '<img class="b" src="assets/bmw-bok.webp" alt="">' +
          '<img class="w wf" src="assets/bmw-kolo-f.webp" alt=""><img class="w wr" src="assets/bmw-kolo-r.webp" alt="">' +
        '</div>' +
      '</div>';
    stage.appendChild(train);
    var cardEl = train.querySelector('.moly-card'), jar = train.querySelector('.moly-jar'), body = train.querySelector('.moly-car__body');
    var wf = train.querySelector('.wf'), wr = train.querySelector('.wr'), tail = train.querySelector('.moly-car__tail');
    var wheelR = cw * 0.122 / 2, busy = false;
    var X_IN = L, X_START = -(W + half) - 80, X_OUT = 1920 + 80;
    function outQuint(t) { return 1 - Math.pow(1 - t, 5); }
    function inCubic(t) { return t * t * t; }

    function puff(n) {
      for (var i = 0; i < n; i++) {
        var p = document.createElement('i'), s = 30 + Math.random() * 30;
        p.className = 'moly-puff';
        p.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (W - half + cw * 0.12 + Math.random() * 20) + 'px;top:' + (BH - s * 0.75 - Math.random() * 6) + 'px;animation-delay:' + (i * 0.05) + 's';
        train.appendChild(p);
        (function (el) { setTimeout(function () { el.remove(); }, 1700); })(p);
      }
    }
    function sparkles() {
      for (var i = 0; i < 10; i++) {
        var s = document.createElement('i');
        s.className = 'moly-spark';
        s.style.cssText = 'left:' + (tx0 + Math.random() * tw) + 'px;top:' + (Math.random() * bh - 8) + 'px;animation-delay:' + (Math.random() * 0.6) + 's';
        cardEl.appendChild(s);
        (function (el) { setTimeout(function () { el.remove(); }, 2300); })(s);
      }
    }

    var lastX = X_START;
    function place(x, dt, ex) {
      var v = dt > 0 ? (x - lastX) / dt : 0; lastX = x;
      train.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      var blur = Math.min(9, Math.abs(v) / 480), f = blur > 0.25 ? 'url(#molyMb)' : 'none';
      mbS.setAttribute('stdDeviation', blur.toFixed(2) + ' 0');
      body.style.filter = f; cardEl.style.filter = f; jar.style.filter = f;
      var rot = (x - X_START) / wheelR * 57.2958;
      wf.style.transform = wr.style.transform = 'rotate(' + rot + 'deg)';
      var sk = Math.max(-6, Math.min(6, -v / 300)) + (ex ? ex.sk : 0);
      cardEl.style.transform = 'skewX(' + sk.toFixed(2) + 'deg)';
      jar.style.transform = 'rotate(' + (sk * -0.8 + (ex ? ex.jar : 0)).toFixed(2) + 'deg)';
      body.style.transform = 'scaleX(-1) rotate(' + (ex ? ex.pitch : 0).toFixed(2) + 'deg)';
    }
    function tween(dur, from, to, ease, onDone, exFn, onStep) {
      var t0 = performance.now(), tp = t0;
      function f() {
        var now = performance.now(), p = Math.min(1, (now - t0) / dur), x = from + (to - from) * ease(p);
        place(x, (now - tp) / 1000, exFn ? exFn(p) : null); tp = now;
        if (onStep) onStep(x);
        if (p < 1) requestAnimationFrame(f); else onDone && onDone();
      }
      requestAnimationFrame(f);
    }
    function settle(dur, onDone) {
      var t0 = performance.now(), tp = t0;
      function f() {
        var now = performance.now(), t = (now - t0) / 1000, p = Math.min(1, (now - t0) / dur), d = Math.exp(-t * 5.5);
        place(X_IN, (now - tp) / 1000, { sk: 5 * d * Math.sin(t * 16), pitch: 1.7 * d * Math.cos(t * 13), jar: -7 * d * Math.sin(t * 14) }); tp = now;
        if (p < 1) requestAnimationFrame(f); else { place(X_IN, 0, { sk: 0, pitch: 0, jar: 0 }); onDone && onDone(); }
      }
      requestAnimationFrame(f);
    }
    function himeraIn() {
      target.style.transition = 'none';
      target.style.opacity = '0'; target.style.transform = 'translateY(34px) scale(.92)'; target.style.filter = 'blur(10px)';
      void target.offsetWidth;
      target.style.transition = 'opacity .55s ease, transform .9s cubic-bezier(.16,1,.3,1), filter .7s ease';
      target.style.opacity = '1'; target.style.transform = 'none'; target.style.filter = 'blur(0)';
      target.classList.add('moly-back');
      setTimeout(function () { target.classList.remove('moly-back'); target.style.transition = ''; target.style.opacity = ''; target.style.transform = ''; target.style.filter = ''; busy = false; }, 1400);
    }

    function run() {
      if (busy) return; busy = true;
      target.style.transition = 'opacity .5s ease, transform .5s cubic-bezier(.55,0,.75,.2), filter .5s ease';
      target.style.opacity = '0'; target.style.transform = 'translateY(30px) scale(.94)'; target.style.filter = 'blur(8px)';
      setTimeout(function () {
        train.style.display = 'block'; lastX = X_START; place(X_START, 0);
        tween(2700, X_START, X_IN, outQuint, function () {
          tail.classList.add('on');
          settle(1200, function () {
            sparkles(); cardEl.classList.add('shine');
            setTimeout(function () { tail.classList.remove('on'); }, 600);
            setTimeout(function () {
              cardEl.classList.remove('shine'); puff(7);
              var back = false;
              tween(2400, X_IN, X_OUT, inCubic, function () { train.style.display = 'none'; if (!back) himeraIn(); },
                function (p) { return { sk: 0, jar: 0, pitch: p < .18 ? -1.3 * (1 - p / .18) : 0 }; },
                function (x) { if (!back && x > R + 40) { back = true; himeraIn(); } });
            }, hold);
          });
        }, function (p) { return { sk: 0, jar: 0, pitch: p > .72 ? 1.5 * (p - .72) / .28 : 0 }; });
      }, 520);
    }
    H.molyBusy = function () { return busy; };
    setTimeout(function () { run(); setInterval(run, every); }, first);
  };

  H.boot = function () {
    H.applyAccent();
    document.documentElement.classList.toggle('preview', H.has('preview'));
    if (H.get('chatbg', '1') === '0') document.documentElement.classList.add('no-chatbg');
    H.fit(); window.addEventListener('resize', H.fit);
    H.fill(); H.clock(); H.bigword(); H.banner(); H.socials(); H.renderQr(); H.uptime(); H.toasts(); H.countdown(); H.molyCar();
    var go = function () { H.enter(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };
})();
