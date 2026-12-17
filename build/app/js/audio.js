'use strict';

/* 程序化音频（WebAudio，零外部音频文件）
   ---------------------------------------------------------------
   三层总线：music（音乐）／ambience（环境）／sfx（音效）→ master → destination。
   首次用户交互（pointerdown／keydown／touchstart）解锁 AudioContext；
   场景切换走 1.2 秒交叉淡入淡出；静音与四档音量写 localStorage。
   全部旋律为原创音高序列（THEMES），不使用任何版权曲、采样或音频文件。
   规则与记录见 design/ART_DIRECTION.md 第 22 节。 */

var GameAudio = (function () {
  var KEY = 'pl-audio-v1';
  var ctx = null;
  var master = null, musicBus = null, ambBus = null, sfxBus = null;
  var unlocked = false;
  var settings = { muted: false, master: 0.8, music: 0.55, amb: 0.35, sfx: 0.7 };
  var musicCh = null;          /* {gain, timer, theme} */
  var ambCh = null;            /* {src, filter, lfo, gain, amb} */
  var noiseBuf = null;
  var curScene = null;
  var lastStep = 0;
  var lastPage = 0;

  /* ---------------- 设置 ---------------- */

  function loadSettings() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      ['muted'].forEach(function (k) { if (typeof o[k] === 'boolean') settings[k] = o[k]; });
      ['master', 'music', 'amb', 'sfx'].forEach(function (k) {
        if (typeof o[k] === 'number' && o[k] >= 0 && o[k] <= 1) settings[k] = o[k];
      });
    } catch (e) { /* 本地存储不可用时用默认值 */ }
  }

  function saveSettings() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* 静默降级 */ }
  }

  function applyVolumes() {
    if (!ctx) return;
    var m = settings.muted ? 0 : settings.master;
    master.gain.value = m;
    musicBus.gain.value = settings.music;
    ambBus.gain.value = settings.amb;
    sfxBus.gain.value = settings.sfx;
  }

  function syncUI() {
    var btn = document.getElementById('btn-audio');
    if (btn) {
      btn.textContent = settings.muted ? '音 ✕' : '音';
      btn.setAttribute('aria-pressed', settings.muted ? 'false' : 'true');
    }
    var mute = document.getElementById('btn-mute');
    if (mute) mute.textContent = settings.muted ? '取消静音' : '静音';
    ['master', 'music', 'amb', 'sfx'].forEach(function (k) {
      var el = document.getElementById('vol-' + k);
      if (el) el.value = Math.round(settings[k] * 100);
    });
  }

  function setVolume(k, v) {
    if (['master', 'music', 'amb', 'sfx'].indexOf(k) < 0) return;
    settings[k] = Math.max(0, Math.min(1, v));
    applyVolumes();
    saveSettings();
  }

  function toggleMute() {
    settings.muted = !settings.muted;
    applyVolumes();
    saveSettings();
    syncUI();
  }

  /* ---------------- 解锁与总线 ---------------- */

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      musicBus = ctx.createGain();
      ambBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(master);
      ambBus.connect(master);
      sfxBus.connect(master);
      master.connect(ctx.destination);
      applyVolumes();
      noiseBuf = makeNoise(2.0);
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) { /* 某些环境不允许恢复 */ }
    }
    unlocked = true;
    scene(curScene || 'title');
    syncUI();
  }

  function installUnlock() {
    function once() {
      unlock();
      window.removeEventListener('pointerdown', once, true);
      window.removeEventListener('keydown', once, true);
      window.removeEventListener('touchstart', once, true);
    }
    window.addEventListener('pointerdown', once, true);
    window.addEventListener('keydown', once, true);
    window.addEventListener('touchstart', once, true);
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      try {
        if (document.hidden) ctx.suspend();
        else ctx.resume();
      } catch (e) { /* 忽略 */ }
    });
  }

  function makeNoise(sec) {
    var n = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  function gainNode(v) {
    var g = ctx.createGain();
    g.gain.value = v === undefined ? 1 : v;
    return g;
  }

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  /* ---------------- 原创主题（音高序列与配器） ----------------
     seq 每格一个 step（拍）；0 为休止。全部序列均为本作原创。 */
  var THEMES = {
    /* 标题：慢速三拍，五声音阶，钟琴音色 */
    title: {
      bpm: 66, step: 1.5, inst: 'bell', amb: 'room', bass: 'pad',
      seq: [72, 76, 79, 76, 74, 72, 69, 0, 72, 76, 81, 79, 76, 74, 72, 0],
      low: [48, 0, 45, 0, 41, 0, 43, 0, 48, 0, 45, 0, 41, 0, 43, 0]
    },
    /* 教室：中速木质拨奏，平稳的四小节循环 */
    classroom: {
      bpm: 92, step: 1, inst: 'pluck', amb: 'room', bass: 'soft',
      seq: [67, 0, 69, 71, 72, 0, 71, 69, 67, 0, 64, 67, 69, 0, 67, 0,
            65, 0, 67, 69, 71, 0, 69, 67, 65, 0, 62, 65, 67, 0, 65, 0],
      low: [48, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0,
            45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0]
    },
    /* 家：温吞的分解和弦，慢速 */
    home: {
      bpm: 70, step: 1, inst: 'pluck', amb: 'room', bass: 'pad',
      seq: [60, 64, 67, 72, 67, 64, 60, 0, 57, 60, 64, 69, 64, 60, 57, 0,
            55, 59, 62, 67, 62, 59, 55, 0, 53, 57, 60, 65, 60, 57, 53, 0],
      low: [48, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0,
            48, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0]
    },
    /* 街道：走路感的中速五声，轻鼓点靠 bass 断奏 */
    street: {
      bpm: 104, step: 1, inst: 'pluck', amb: 'street', bass: 'soft',
      seq: [69, 72, 74, 72, 69, 67, 69, 0, 72, 74, 76, 74, 72, 69, 72, 0,
            67, 69, 72, 69, 67, 64, 67, 0, 64, 67, 69, 72, 69, 67, 64, 0],
      low: [45, 0, 45, 0, 41, 0, 41, 0, 43, 0, 43, 0, 40, 0, 40, 0,
            45, 0, 45, 0, 41, 0, 41, 0, 43, 0, 43, 0, 40, 0, 40, 0]
    },
    /* 河堤：慢速长音与水滴，六声 */
    river: {
      bpm: 58, step: 2, inst: 'bell', amb: 'water', bass: 'pad',
      seq: [74, 0, 76, 0, 79, 0, 76, 0, 72, 0, 74, 0, 77, 0, 74, 0],
      low: [41, 0, 0, 0, 38, 0, 0, 0, 36, 0, 0, 0, 38, 0, 0, 0]
    },
    /* 操场：明快大调，八分音符跑动 */
    field: {
      bpm: 120, step: 0.5, inst: 'pluck', amb: 'field', bass: 'soft',
      seq: [72, 74, 76, 79, 76, 74, 72, 74, 76, 79, 81, 79, 76, 74, 72, 0,
            74, 76, 79, 81, 79, 76, 74, 76, 79, 81, 84, 81, 79, 76, 74, 0],
      low: [48, 0, 43, 0, 48, 0, 43, 0, 50, 0, 45, 0, 48, 0, 43, 0,
            48, 0, 43, 0, 48, 0, 43, 0, 50, 0, 45, 0, 48, 0, 43, 0]
    },
    /* 市赛：紧张的小调，附点节奏 */
    contest: {
      bpm: 112, step: 0.75, inst: 'pluck', amb: 'crowd', bass: 'soft',
      seq: [69, 0, 72, 69, 68, 69, 72, 76, 74, 0, 72, 68, 69, 0, 65, 0,
            69, 0, 72, 69, 68, 69, 74, 77, 76, 0, 72, 68, 69, 0, 64, 0],
      low: [45, 0, 0, 45, 41, 0, 0, 41, 43, 0, 0, 43, 40, 0, 0, 40,
            45, 0, 0, 45, 41, 0, 0, 41, 43, 0, 0, 43, 40, 0, 0, 40]
    },
    /* 冬季：慢速八音盒，稀疏长音 */
    winter: {
      bpm: 60, step: 2, inst: 'bell', amb: 'winter', bass: 'pad',
      seq: [76, 0, 79, 0, 84, 0, 79, 0, 74, 0, 77, 0, 81, 0, 77, 0],
      low: [40, 0, 0, 0, 45, 0, 0, 0, 38, 0, 0, 0, 43, 0, 0, 0]
    },
    /* 少年宫：琴房，断奏与长音交替 */
    palace: {
      bpm: 76, step: 1, inst: 'bell', amb: 'room', bass: 'pad',
      seq: [72, 0, 76, 0, 79, 76, 72, 0, 74, 0, 77, 0, 81, 77, 74, 0,
            76, 0, 79, 0, 84, 79, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0],
      low: [45, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0,
            45, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0]
    }
  };

  /* 场景 → 主题／环境 */
  var SCENE_MAP = {
    title: ['title', 'room'],
    home: ['home', 'room'], home2: ['home', 'room'], home3: ['home', 'room'],
    classroom: ['classroom', 'room'], classroom2: ['classroom', 'room'],
    classroom3: ['classroom', 'room'], classroom3e: ['classroom', 'room'], exam: ['classroom', 'room'],
    library: ['home', 'room'], room501: ['classroom', 'room'], clinic: ['home', 'room'], infirmary: ['home', 'room'],
    street: ['street', 'street'], schoolroute: ['street', 'street'], route3: ['street', 'street'],
    corridor: ['street', 'street'], gate3: ['street', 'street'], shop: ['street', 'street'],
    river: ['river', 'water'], river3: ['river', 'water'],
    playground: ['field', 'field'], field3: ['field', 'field'], court: ['field', 'field'], court2: ['field', 'field'],
    contest: ['contest', 'crowd'], contest2: ['contest', 'crowd'],
    palace: ['palace', 'room'],
    /* 第四章冬季五屏：统一冬季主题；室外两屏用风雪环境 */
    home4: ['winter', 'room'], palace4: ['winter', 'room'], classroom4: ['winter', 'room'],
    field4: ['winter', 'winter'], gate4: ['winter', 'winter']
  };

  /* ---------------- 音乐 ---------------- */

  function playNote(freq, at, dur, inst, bus, vol) {
    var o = ctx.createOscillator();
    var g = gainNode(0.0001);
    o.frequency.setValueAtTime(freq, at);
    if (inst === 'bell') {
      o.type = 'sine';
      var o2 = ctx.createOscillator();
      var g2 = gainNode(0);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2.01, at);
      g2.gain.setValueAtTime(0.0001, at);
      g2.gain.exponentialRampToValueAtTime(vol * 0.25, at + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + dur * 1.6);
      o2.connect(g2); g2.connect(bus);
      o2.start(at); o2.stop(at + dur * 1.8);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur * 1.8);
      o.connect(g); g.connect(bus);
      o.start(at); o.stop(at + dur * 1.9);
      return;
    }
    if (inst === 'pad') {
      o.type = 'triangle';
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol * 0.6, at + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur * 2.2);
    } else {
      o.type = 'triangle';
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.9);
    }
    o.connect(g); g.connect(bus);
    o.start(at); o.stop(at + dur * 2.4);
  }

  function stopMusic(fade) {
    if (!musicCh) return;
    var ch = musicCh;
    musicCh = null;
    try {
      ch.gain.gain.cancelScheduledValues(ctx.currentTime);
      ch.gain.gain.setValueAtTime(ch.gain.gain.value, ctx.currentTime);
      ch.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fade);
    } catch (e) { /* 忽略 */ }
    setTimeout(function () {
      if (ch.timer) clearInterval(ch.timer);
      try { ch.gain.disconnect(); } catch (e) { /* 忽略 */ }
    }, fade * 1000 + 80);
  }

  function startMusic(themeName, fade) {
    var th = THEMES[themeName] || THEMES.home;
    var ch = { gain: gainNode(0.0001), timer: null, theme: themeName, idx: 0, next: ctx.currentTime + 0.08 };
    ch.gain.connect(musicBus);
    musicCh = ch;
    try {
      ch.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + fade);
    } catch (e) { ch.gain.gain.value = 1; }

    var stepSec = th.step * 60 / th.bpm;
    function tick() {
      if (!ctx || musicCh !== ch) return;
      while (ch.next < ctx.currentTime + 0.35) {
        var i = ch.idx % th.seq.length;
        var n = th.seq[i];
        var at = ch.next;
        if (n) playNote(midi(n), at, stepSec * 1.6, th.inst, ch.gain, th.inst === 'bell' ? 0.12 : 0.13);
        var lowN = th.low && th.low[i % th.low.length];
        if (lowN) playNote(midi(lowN), at, stepSec * 2.2, th.bass || 'pad', ch.gain, 0.10);
        ch.next += stepSec;
        ch.idx++;
      }
    }
    tick();
    ch.timer = setInterval(tick, 70);
  }

  /* ---------------- 环境 ---------------- */

  var AMB = {
    room: { type: 'lowpass', freq: 420, q: 0.4, vol: 0.20, lfo: 0 },
    street: { type: 'bandpass', freq: 700, q: 0.5, vol: 0.24, lfo: 0.07 },
    water: { type: 'bandpass', freq: 1100, q: 0.6, vol: 0.22, lfo: 0.16 },
    field: { type: 'bandpass', freq: 900, q: 0.5, vol: 0.26, lfo: 0.12 },
    crowd: { type: 'bandpass', freq: 1400, q: 0.7, vol: 0.20, lfo: 0.5 },
    winter: { type: 'highpass', freq: 800, q: 0.5, vol: 0.26, lfo: 0.09 }
  };

  function stopAmb(fade) {
    if (!ambCh) return;
    var ch = ambCh;
    ambCh = null;
    try {
      ch.gain.gain.cancelScheduledValues(ctx.currentTime);
      ch.gain.gain.setValueAtTime(ch.gain.gain.value, ctx.currentTime);
      ch.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fade);
    } catch (e) { /* 忽略 */ }
    setTimeout(function () {
      try { ch.src.stop(); ch.src.disconnect(); } catch (e) { /* 忽略 */ }
      try { ch.lfo.stop(); ch.lfo.disconnect(); } catch (e) { /* 忽略 */ }
      try { ch.gain.disconnect(); ch.filter.disconnect(); } catch (e) { /* 忽略 */ }
    }, fade * 1000 + 80);
  }

  function startAmb(name, fade) {
    var cfg = AMB[name];
    if (!cfg || !noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = cfg.type;
    filter.frequency.value = cfg.freq;
    filter.Q.value = cfg.q;
    var g = gainNode(0.0001);
    src.connect(filter);
    filter.connect(g);
    g.connect(ambBus);
    src.start();
    var lfo = null;
    if (cfg.lfo) {
      lfo = ctx.createOscillator();
      var lg = gainNode(cfg.vol * 0.4);
      lfo.frequency.value = cfg.lfo;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start();
    }
    try { g.gain.linearRampToValueAtTime(cfg.vol, ctx.currentTime + fade); } catch (e) { g.gain.value = cfg.vol; }
    ambCh = { src: src, filter: filter, lfo: lfo, gain: g, amb: name };
  }

  /* ---------------- 音效 ---------------- */

  function blip(freq, at, dur, type, vol, glideTo) {
    var o = ctx.createOscillator();
    var g = gainNode(0.0001);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, at);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur * 0.9);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(at); o.stop(at + dur + 0.02);
  }

  function noiseHit(at, dur, freq, type, vol) {
    if (!noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.9;
    var g = gainNode(0.0001);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.start(at); src.stop(at + dur + 0.02);
  }

  function sfx(name) {
    if (!ensure() || settings.muted) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { return; } }
    var t = ctx.currentTime + 0.01;
    if (name === 'ding') {
      blip(1320, t, 0.32, 'sine', 0.16);
      blip(1760, t + 0.05, 0.28, 'sine', 0.10);
    } else if (name === 'success') {
      [523, 659, 784, 1046].forEach(function (f, i) {
        blip(f, t + i * 0.07, 0.30, 'triangle', 0.13);
      });
    } else if (name === 'fail') {
      [392, 330, 262].forEach(function (f, i) {
        blip(f, t + i * 0.12, 0.26, 'square', 0.07);
      });
    } else if (name === 'coin') {
      blip(1046, t, 0.10, 'square', 0.08);
      blip(1568, t + 0.07, 0.18, 'square', 0.07);
    } else if (name === 'bell') {
      /* 上课铃：三响，每响两个泛音 */
      for (var k = 0; k < 3; k++) {
        var at = t + k * 0.34;
        blip(880, at, 0.30, 'triangle', 0.10);
        blip(660, at + 0.12, 0.26, 'triangle', 0.07);
      }
    } else if (name === 'page') {
      if (t - lastPage < 0.09) return;
      lastPage = t;
      noiseHit(t, 0.09, 2400, 'bandpass', 0.10);
    } else if (name === 'step') {
      noiseHit(t, 0.06, 380, 'lowpass', 0.09);
    } else if (name === 'select') {
      blip(740, t, 0.07, 'triangle', 0.06);
    }
  }

  function step() {
    if (!ctx || settings.muted || !unlocked) return;
    var now = ctx.currentTime;
    if (now - lastStep < 0.24) return;
    lastStep = now;
    try { sfx('step'); } catch (e) { /* 忽略 */ }
  }

  /* ---------------- 场景切换 ---------------- */

  function scene(id) {
    curScene = id;
    if (!ensure() || !unlocked) return;
    var pair = SCENE_MAP[id] || SCENE_MAP.home;
    var wantTheme = pair[0];
    var wantAmb = pair[1];
    if (wantAmb === undefined) wantAmb = (THEMES[wantTheme] || {}).amb || 'room';
    var fade = 1.2;
    if (!musicCh || musicCh.theme !== wantTheme) {
      stopMusic(fade);
      startMusic(wantTheme, fade);
    }
    if (!ambCh || ambCh.amb !== wantAmb) {
      stopAmb(fade);
      startAmb(wantAmb, fade);
    }
  }

  function init() {
    loadSettings();
    installUnlock();
    syncUI();
    var btn = document.getElementById('btn-audio');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        unlock();
        var panel = document.getElementById('audio-panel');
        if (panel) panel.classList.toggle('hidden');
        syncUI();
      });
    }
    var mute = document.getElementById('btn-mute');
    if (mute) mute.addEventListener('click', function (e) { e.stopPropagation(); toggleMute(); });
    ['master', 'music', 'amb', 'sfx'].forEach(function (k) {
      var el = document.getElementById('vol-' + k);
      if (el) el.addEventListener('input', function () { setVolume(k, el.value / 100); });
    });
  }

  return {
    init: init,
    unlock: unlock,
    scene: scene,
    sfx: sfx,
    step: step,
    mute: toggleMute,
    setVolume: setVolume,
    isMuted: function () { return settings.muted; },
    settings: function () { return settings; },
    ready: function () { return !!ctx; },
    ctxState: function () { return ctx ? ctx.state : 'none'; },
    levels: function () {
      return ctx ? {
        master: master.gain.value, music: musicBus.gain.value,
        amb: ambBus.gain.value, sfx: sfxBus.gain.value
      } : null;
    },
    current: function () { return musicCh ? musicCh.theme : null; },
    ambience: function () { return ambCh ? ambCh.amb : null; }
  };
})();
