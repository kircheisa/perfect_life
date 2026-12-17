
/* 第一章灰盒 · 场景底图加载
   ART_DIRECTION 16.10–16.12 交付的四层 PNG：远景 / 中景 / 地面带 / 前景，
   统一 480×270，按 far → mid → floor → fore 合成；等全部加载完再开新游戏，避免首屏空白。 */

var SceneAssets = (function () {
  var DIR = 'assets/scenes/';
  var PREFIX = {
    corridor: 'corridor-gate',
    playground: 'playground',
    clinic: 'clinic',
    library: 'library',
    court: 'court',
    palace: 'palace',
    home: 'home',
    street: 'street',
    shop: 'shop',
    river: 'river',
    schoolroute: 'schoolroute',
    contest: 'contest'
  };
  var LAYERS = ['far', 'mid', 'floor', 'fore'];
  var imgs = {};
  var pending = 0;
  var resolveReady = null;
  var readyPromise = new Promise(function (resolve) { resolveReady = resolve; });

  function file(prefix, layer) {
    return DIR + 'scene-' + prefix + '-layer-' + layer + '.png';
  }

  function preload() {
    Object.keys(PREFIX).forEach(function (sceneId) {
      var prefix = PREFIX[sceneId];
      LAYERS.forEach(function (layer) {
        var k = prefix + '|' + layer;
        var img = new Image();
        pending++;
        img.onload = function () {
          imgs[k] = img;
          pending--;
          if (pending === 0) resolveReady();
        };
        img.onerror = function () {
          pending--;
          if (pending === 0) resolveReady();
        };
        img.src = file(prefix, layer);
      });
    });
    if (pending === 0) resolveReady();
  }

  function prefixFor(sceneId) {
    return PREFIX[sceneId] || null;
  }

  function layerCanvas(prefix, layer) {
    var img = imgs[prefix + '|' + layer];
    if (!img) return null;
    var cv = document.createElement('canvas');
    cv.width = 480;
    cv.height = 270;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0);
    return cv;
  }

  /* 时段色调：底图只烘上午中性光，傍晚与夜用乘法/叠加补一层，保持 1:1 色板观感 */
  function tone(cv, variant) {
    if (!cv || variant === 'day' || variant === 'morning' || variant === 'noon' || variant === 'afternoon') return cv;
    var g = cv.getContext('2d');
    if (variant === 'night') {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = 'rgba(35,44,72,.55)';
      g.fillRect(0, 0, 480, 270);
    } else if (variant === 'evening' || variant === 'dusk' || variant === 'sunset') {
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = 'rgba(242,179,91,.18)';
      g.fillRect(0, 0, 480, 270);
    }
    g.globalCompositeOperation = 'source-over';
    return cv;
  }

  function build(prefix, variant) {
    if (!prefix) return null;
    var far = layerCanvas(prefix, 'far');
    var mid = layerCanvas(prefix, 'mid');
    var floor = layerCanvas(prefix, 'floor');
    var fore = layerCanvas(prefix, 'fore');
    if (!far || !mid || !floor || !fore) return null;
    far = tone(far, variant);
    mid = tone(mid, variant);
    floor = tone(floor, variant);
    fore = tone(fore, variant);
    var emit = document.createElement('canvas');
    emit.width = 480;
    emit.height = 270;
    var eg = emit.getContext('2d');
    eg.imageSmoothingEnabled = false;
    eg.drawImage(far, 0, 0);
    eg.drawImage(mid, 0, 0);
    eg.drawImage(floor, 0, 0);
    return {
      far: far, mid: mid, floor: floor, fore: fore, emit: emit,
      beams: null,
      dust: prefix === 'home' || prefix === 'palace' || prefix === 'library',
      vignette: 0.17,
      bloom: 0.30
    };
  }

  preload();

  return {
    prefixFor: prefixFor,
    build: build,
    whenReady: function () { return readyPromise; }
  };
})();
