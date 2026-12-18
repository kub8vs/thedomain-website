/* HIMERA · buduje kolekcję scen OBS (używane przez panel i przez instalator) */
(function (root) {
  function uuid() { return ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }
  function buildObs(OS, RW, BASE) {
    var url = function (f) { return BASE + f; };
    var sources = [], byName = {}, order = [], K = RW / 1920, RH = Math.round(1080 * K), r = function (v) { return Math.round((v || 0) * K); };
    function src(name, id, settings) {
      var s = { id: id, versioned_id: id, name: name, uuid: uuid(), settings: settings || {}, enabled: true, flags: 0, mixers: 255, volume: 1, balance: 0.5, muted: false, sync: 0, push_to_mute: false, push_to_talk: false, monitoring_type: 0, deinterlace_mode: 0, deinterlace_field_order: 0, private_settings: {}, hotkeys: {}, filters: [] };
      sources.push(s); byName[name] = s; return s;
    }
    function web(name, file, restart) {
      return src(name, 'browser_source', { url: url(file), width: RW, height: RH, is_local_file: false, fps_custom: true, fps: 60, reroute_audio: false, shutdown: !!restart, restart_when_active: !!restart, css: 'body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }' });
    }
    src('Kamera', OS === 'mac' ? 'av_capture_input_v2' : 'dshow_input', {});
    if (OS === 'mac') src('Gra', 'screen_capture', {}); else src('Gra', 'game_capture', { capture_mode: 'any_fullscreen' });
    web('MOLY · animacje', 'moly/rotacja');
    function item(name, k, x, y, w, h) {
      var s = byName[name];
      return { name: name, source_uuid: s.uuid, visible: true, locked: false, rot: 0, pos: { x: r(x), y: r(y) }, scale: { x: 1, y: 1 }, align: 5,
        bounds_type: w ? 2 : 0, bounds_align: 0, bounds_crop: false, bounds: { x: r(w), y: r(h) }, crop_left: 0, crop_top: 0, crop_right: 0, crop_bottom: 0,
        id: k, group_item_backup: false, scale_filter: 'disable', blend_method: 'default', blend_type: 'normal', show_transition: { duration: 0 }, hide_transition: { duration: 0 }, private_settings: {} };
    }
    function scene(name, parts) {
      var items = parts.map(function (p, i) { return item(p[0], i + 1, p[1], p[2], p[3], p[4]); });
      src(name, 'scene', { id_counter: items.length, custom_size: false, items: items });
      byName[name].mixers = 0; order.push({ name: name });
    }
    function ov(sceneName, file, restart) { web('Nakładka · ' + sceneName, file, restart); return ['Nakładka · ' + sceneName]; }
    var CAMFULL = ['Kamera', 0, 0, 1920, 1080], GAME = ['Gra', 0, 0, 1920, 1080];
    scene('Start', [ov('Start', 'start', true)]);
    scene('Just Chatting', [CAMFULL, ov('Just Chatting', 'just-chatting')]);
    scene('Just Chatting × Moly', [CAMFULL, ov('Just Chatting × Moly', 'just-chatting-moly'), ['MOLY · animacje']]);
    scene('Gaming', [GAME, ['Kamera', 1496, 40, 384, 216], ov('Gaming', 'gaming')]);
    scene('Gaming · ostre rogi', [GAME, ['Kamera', 1496, 40, 384, 216], ov('Gaming · ostre rogi', 'gaming-kwadrat')]);
    scene('Gaming z gościem', [GAME, ['Kamera', 1400, 40, 480, 270], ov('Gaming z gościem', 'gaming-2')]);
    scene('Gaming z gościem × Moly', [GAME, ['Kamera', 1400, 40, 480, 270], ov('Gaming z gościem × Moly', 'gaming-2-moly'), ['MOLY · animacje']]);
    var EK = { 1: [736, 448, 252], 2: [502, 448, 252], 3: [268, 448, 252], 4: [50, 440, 248] };
    [1, 2, 3, 4].forEach(function (n) { scene('Ekipa ' + n, [['Gra', 313, 312, 1294, 728], ['Kamera', EK[n][0], 40, EK[n][1], EK[n][2]], ov('Ekipa ' + n, 'ekipa-' + n)]); });
    scene('Zaraz wracam', [ov('Zaraz wracam', 'zaraz-wracam', true)]);
    scene('Koniec', [ov('Koniec', 'koniec', true)]);
    var STINGER = OS === 'mac' ? '/Users/Shared/HIMERA/himera-przejscie.webm' : 'C:/HIMERA/himera-przejscie.webm';
    return { name: 'HIMERA', current_scene: 'Start', current_program_scene: 'Start', scene_order: order, sources: sources, groups: [], quick_transitions: [], transitions: [{ name: 'BMW Himera', id: 'obs_stinger_transition', settings: { path: STINGER, tp_type: 0, transition_point: 1000, audio_monitoring: 0, audio_fade_style: 0, hw_decode: true } }], current_transition: 'BMW Himera', saved_projectors: [], transition_duration: 300, preview_locked: false, scaling_enabled: false, scaling_level: 0, scaling_off_x: 0, scaling_off_y: 0, modules: {}, resolution: { x: RW, y: RH } };
  }
  if (typeof module !== 'undefined') module.exports = buildObs; else root.HIMERA_OBS = buildObs;
})(this);
