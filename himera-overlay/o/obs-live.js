/* HIMERA · dodaje sceny do działającego OBS przez obs-websocket (v5), bez restartu i bez zmiany sceny na wizji */
(function () {
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(b64); }
  var PREFIX = 'HIMERA · ';
  var CAM = /dshow|av_capture|avcapture|v4l2|camera|kamer|webcam|cam\b/i, GAME = /game_capture|screen_capture|monitor_capture|display_capture|window_capture|xshm|pipewire|gra\b|game|ekran/i;

  function Client(ws) { this.ws = ws; this.n = 0; this.p = {}; }
  Client.prototype.call = function (t, d) {
    var me = this, id = 'r' + (++me.n);
    return new Promise(function (res, rej) {
      if (me.ws.readyState !== 1) return rej(new Error('noconn'));
      me.p[id] = [res, rej];
      me.ws.send(JSON.stringify({ op: 6, d: { requestType: t, requestId: id, requestData: d || {} } }));
    });
  };

  /* lista źródeł do wyboru kamerki i gry + rozmiar obrazu */
  Client.prototype.sources = function () {
    var me = this, out = { list: [], cam: '', game: '' };
    return me.call('GetVideoSettings').then(function (v) {
      out.w = v.baseWidth; out.h = v.baseHeight;
      return me.call('GetInputList');
    }).then(function (r) {
      r.inputs.forEach(function (i) {
        var k = (i.inputKind || '') + ' ' + i.inputName;
        if (/browser_source|wasapi|coreaudio|pulse|alsa|audio|text_|color_source|image_source/i.test(i.inputKind || '')) return;
        out.list.push({ name: i.inputName, label: i.inputName });
        if (!out.cam && CAM.test(k)) out.cam = i.inputName;
        if (!out.game && GAME.test(k)) out.game = i.inputName;
      });
      return me.call('GetSceneList');
    }).then(function (r) {
      r.scenes.slice().reverse().forEach(function (s) {
        if (s.sceneName.indexOf(PREFIX) === 0) return;
        out.list.push({ name: s.sceneName, label: s.sceneName + ' (scena)' });
      });
      return out;
    });
  };

  /* dodaje brakujące sceny HIMERA · …, istniejące tylko odświeża (link i rozmiar nakładek) */
  Client.prototype.install = function (o, step) {
    var me = this, scenesHave = {}, inputsHave = {}, added = 0, updated = 0, W, H, col, byName = {};
    step = step || function () {};
    return me.call('GetVideoSettings').then(function (v) {
      W = v.baseWidth; H = v.baseHeight;
      col = window.HIMERA_OBS('win', W, o.base);
      col.sources.forEach(function (s) { byName[s.name] = s; });
      return me.call('GetSceneList');
    }).then(function (r) {
      r.scenes.forEach(function (s) { scenesHave[s.sceneName] = 1; });
      return me.call('GetInputList');
    }).then(function (r) {
      r.inputs.forEach(function (i) { inputsHave[i.inputName] = 1; });
      var scenes = col.sources.filter(function (s) { return s.id === 'scene'; });
      var chain = Promise.resolve();
      scenes.forEach(function (sc, si) {
        chain = chain.then(function () {
          var name = PREFIX + sc.name;
          step((si + 1) + '/' + scenes.length + ' ' + name);
          if (scenesHave[name]) {
            updated++;
            return sc.settings.items.reduce(function (p, it) {
              var s = byName[it.name];
              if (!s || s.id !== 'browser_source' || !inputsHave[it.name]) return p;
              return p.then(function () { return me.call('SetInputSettings', { inputName: it.name, inputSettings: { url: s.settings.url, width: s.settings.width, height: s.settings.height }, overlay: true }); });
            }, Promise.resolve());
          }
          added++;
          return me.call('CreateScene', { sceneName: name }).then(function () {
            return sc.settings.items.reduce(function (p, it) {
              return p.then(function () {
                var s = byName[it.name], made;
                if (it.name === 'Kamera' || it.name === 'Gra') {
                  var pick = it.name === 'Kamera' ? o.cam : o.game;
                  if (!pick) return;
                  made = me.call('CreateSceneItem', { sceneName: name, sourceName: pick });
                } else if (inputsHave[it.name]) {
                  made = me.call('CreateSceneItem', { sceneName: name, sourceName: it.name });
                } else {
                  made = me.call('CreateInput', { sceneName: name, inputName: it.name, inputKind: s.id, inputSettings: s.settings, sceneItemEnabled: true });
                  inputsHave[it.name] = 1;
                }
                return made.then(function (res) {
                  var t = { positionX: it.pos.x, positionY: it.pos.y, alignment: 5 };
                  if (it.bounds_type === 2) { t.boundsType = 'OBS_BOUNDS_SCALE_INNER'; t.boundsAlignment = 0; t.boundsWidth = it.bounds.x; t.boundsHeight = it.bounds.y; }
                  return me.call('SetSceneItemTransform', { sceneName: name, sceneItemId: res.sceneItemId, sceneItemTransform: t });
                });
              });
            }, Promise.resolve());
          });
        });
      });
      return chain;
    }).then(function () {
      return me.call('GetSceneTransitionList').catch(function () { return { transitions: [] }; });
    }).then(function (t) {
      var stinger = (t.transitions || []).some(function (x) { return x.transitionKind === 'obs_stinger_transition'; });
      return { added: added, updated: updated, w: W, h: H, stinger: stinger };
    });
  };

  function connect(port, pass) {
    return new Promise(function (res, rej) {
      var ws, done = false;
      function fail(m) { if (done) return; done = true; clearTimeout(to); rej(new Error(m)); try { ws.close(); } catch (e) {} }
      try { ws = new WebSocket('ws://127.0.0.1:' + (port || 4455)); } catch (e) { return rej(new Error('noconn')); }
      var c = new Client(ws), to = setTimeout(function () { fail('noconn'); }, 7000);
      ws.onerror = function () { fail('noconn'); };
      ws.onclose = function (e) { fail(e.code === 4009 ? 'auth' : 'noconn'); };
      ws.onmessage = function (ev) {
        var m = JSON.parse(ev.data);
        if (m.op === 0) {
          var d = { rpcVersion: 1, eventSubscriptions: 0 }, a = m.d.authentication;
          if (!a) return ws.send(JSON.stringify({ op: 1, d: d }));
          if (!pass) return fail('needpass');
          sha(pass + a.salt).then(function (x) { return sha(x + a.challenge); }).then(function (h) { d.authentication = h; ws.send(JSON.stringify({ op: 1, d: d })); });
        } else if (m.op === 2) { done = true; clearTimeout(to); res(c); }
        else if (m.op === 7) {
          var p = c.p[m.d.requestId]; if (!p) return; delete c.p[m.d.requestId];
          if (m.d.requestStatus.result) p[0](m.d.responseData || {});
          else p[1](new Error(m.d.requestType + ': ' + (m.d.requestStatus.comment || m.d.requestStatus.code)));
        }
      };
    });
  }
  window.HIMERA_OBS_LIVE = { connect: connect, PREFIX: PREFIX };
})();
