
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
    contest: 'contest',
    room501: 'room501',
    classroom2: 'classroom-autumn',
    infirmary: 'infirmary'
  };
  /* AD-126：默认左上主光；窗侧逆光的场景在这里登记，后处理据此压暗角、加右侧暖边 */
  var MAIN_LIGHT = {
    room501: 'right',
    classroom2: 'right',
    corridor: 'right'
  };
  var VIGNETTE = { room501: 0.22, classroom2: 0.20, corridor: 0.26 };
  var SHEET = {
    walk: 'assets/ch2/char-ch2-walk-sheet.png',
    bust: 'assets/ch2/char-ch2-bust-sheet.png',
    prop: 'assets/ch2/prop-ch2-sheet.png',
    fangluo: 'assets/ch2/char-fangluo-walk6-idle4.png',
    /* 第三章：5 人 × 4 表情胸像图集与 19 格道具图集（ART_DIRECTION 20.4） */
    bust3: 'assets/ch3/char-ch3-busts-64x64-sheet.png',
    prop3: 'assets/ch3/prop-ch3-sheet.png'
  };
  /* 19.1／19.5：16 名角色各一张 320×192（四向 × 6 走 + 4 待机），按游戏 key 索引。
     19.6 修正版已覆盖 11 张旧图的左向列；baba／mama／wang／laodaye／classmate 为 19.5 新增。 */
  var CHAR = {
    fangluo: 'assets/chars/char-fangluo-walk6-idle4-320x192.png',
    zhangwei: 'assets/chars/char-zhangwei-walk6-idle4-320x192.png',
    suxiaoqing: 'assets/chars/char-suqing-walk6-idle4-320x192.png',
    chuhanya: 'assets/chars/char-chuhanya-walk6-idle4-320x192.png',
    wenshuyao: 'assets/chars/char-wenshuyao-walk6-idle4-320x192.png',
    xiaolin: 'assets/chars/char-xiaolin-walk6-idle4-320x192.png',
    zhouwei: 'assets/chars/char-zhouwei-walk6-idle4-320x192.png',
    letianyang: 'assets/chars/char-letianyang-walk6-idle4-320x192.png',
    chenziang: 'assets/chars/char-chenziang-walk6-idle4-320x192.png',
    sufu: 'assets/chars/char-sufu-walk6-idle4-320x192.png',
    jizhe: 'assets/chars/char-jizhe-walk6-idle4-320x192.png',
    baba: 'assets/chars/char-baba-walk6-idle4-320x192.png',
    mama: 'assets/chars/char-mama-walk6-idle4-320x192.png',
    wang: 'assets/chars/char-wangjianguo-walk6-idle4-320x192.png',
    laodaye: 'assets/chars/char-laodaye-walk6-idle4-320x192.png',
    classmate: 'assets/chars/char-tongxue-walk6-idle4-320x192.png',
    /* 第三章 8 套（ART_DIRECTION 20.3）：出图 key 与游戏 key 的差异只有体育老师 pe→tiyu、校医 doc→xiaoyi */
    liuhuaijin: 'assets/chars/char-liuhuaijin-walk6-idle4-320x192.png',
    wangyi: 'assets/chars/char-wangyi-walk6-idle4-320x192.png',
    tiyu: 'assets/chars/char-pe-walk6-idle4-320x192.png',
    xiaoyi: 'assets/chars/char-doc-walk6-idle4-320x192.png',
    zhaofeiyang: 'assets/chars/char-zhaofeiyang-walk6-idle4-320x192.png',
    dongdali: 'assets/chars/char-dongdali-walk6-idle4-320x192.png',
    zhouxiaohu: 'assets/chars/char-zhouxiaohu-walk6-idle4-320x192.png',
    sunhao: 'assets/chars/char-sunhao-walk6-idle4-320x192.png'
  };
  var LAYERS = ['far', 'mid', 'floor', 'fore'];
  /* 第四章冬季变体（ART_DIRECTION AD-29／AD-30）：五屏母图派生。
     正式冬季四层图一旦落到 assets/scenes/scene-<prefix>-winter-layer-*.png，
     这里自动改用出图版本，坐标与交互点不动（资产替换点）。 */
  var WINTER = { home: 1, palace: 1, 'classroom-autumn': 1, playground: 1, corridor: 1 };
  var imgs = {};
  var winterImgs = {};
  var sheets = {};
  var chars = {};
  var pending = 0;
  var resolveReady = null;
  var readyPromise = new Promise(function (resolve) { resolveReady = resolve; });

  function file(prefix, layer) {
    return DIR + 'scene-' + prefix + '-layer-' + layer + '.png';
  }

  function winterFile(prefix, layer) {
    return DIR + 'scene-' + prefix + '-winter-layer-' + layer + '.png';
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
    /* 冬季变体四层图：出图即用，404 时静默回退到程序化派生 */
    Object.keys(WINTER).forEach(function (prefix) {
      LAYERS.forEach(function (layer) {
        var k = prefix + '|' + layer;
        var img = new Image();
        pending++;
        img.onload = function () {
          winterImgs[k] = img;
          pending--;
          if (pending === 0) resolveReady();
        };
        img.onerror = function () {
          pending--;
          if (pending === 0) resolveReady();
        };
        img.src = winterFile(prefix, layer);
      });
    });
    Object.keys(SHEET).forEach(function (key) {
      var img = new Image();
      pending++;
      img.onload = function () {
        sheets[key] = img;
        pending--;
        if (pending === 0) resolveReady();
      };
      img.onerror = function () {
        pending--;
        if (pending === 0) resolveReady();
      };
      img.src = SHEET[key];
    });
    Object.keys(CHAR).forEach(function (key) {
      var img = new Image();
      pending++;
      img.onload = function () {
        chars[key] = img;
        pending--;
        if (pending === 0) resolveReady();
      };
      img.onerror = function () {
        pending--;
        if (pending === 0) resolveReady();
      };
      img.src = CHAR[key];
    });
    if (pending === 0) resolveReady();
  }

  function prefixFor(sceneId) {
    return PREFIX[sceneId] || null;
  }

  function layerCanvas(prefix, layer, source) {
    var img = (source || imgs)[prefix + '|' + layer];
    if (!img) return null;
    var cv = document.createElement('canvas');
    cv.width = 480;
    cv.height = 270;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0);
    return cv;
  }

  function hasWinterAsset(prefix) {
    for (var i = 0; i < LAYERS.length; i++) {
      if (!winterImgs[prefix + '|' + LAYERS[i]]) return false;
    }
    return true;
  }

  /* 冬季派生（AD-29／AD-30 的灰盒代偿）：冷调 LUT + 窗雾/冰花 + 雪覆盖。
     只改变观感，不动地面带与交互点；正式冬季四层图到位后本函数不再参与。 */
  function winterize(cv, layer) {
    var g = cv.getContext('2d');
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(150,172,204,.20)';
    g.fillRect(0, 0, 480, 270);
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = 'rgba(206,226,248,.16)';
    g.fillRect(0, 0, 480, 270);
    g.restore();

    var seed = 20261225;
    function rnd() {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed >> 8) % 10000 / 10000;
    }

    g.save();
    if (layer === 'far') {
      /* 远景落雪：稀疏 1px 白点，只在已有像素上 */
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(247,251,255,.55)';
      for (var i = 0; i < 260; i++) {
        g.fillRect((rnd() * 480) | 0, (rnd() * 150) | 0, 1, 1);
      }
    } else if (layer === 'mid') {
      /* 中景：墙脚积雪 1px 线 + 窗上冰花（右上窗区） */
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(244,249,255,.85)';
      var y0 = 176;
      for (var x = 0; x < 480; x += 2) {
        if (rnd() > 0.18) g.fillRect(x, y0 + (rnd() > 0.7 ? 1 : 0), 2, 1);
      }
      g.fillStyle = 'rgba(236,244,252,.5)';
      for (var k = 0; k < 120; k++) {
        var fx = 300 + Math.floor(rnd() * 170);
        var fy = 20 + Math.floor(rnd() * 90);
        g.fillRect(fx, fy, 1, 1);
      }
    } else if (layer === 'floor') {
      /* 地面：靠墙一侧积雪带 + 零星雪斑，不重画地面带颜色 */
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(246,250,255,.70)';
      for (var yy = 182; yy < 202; yy++) {
        for (var xx = (yy % 2); xx < 480; xx += 2) {
          if (rnd() > 0.30) g.fillRect(xx, yy, 1, 1);
        }
      }
      g.fillStyle = 'rgba(246,250,255,.55)';
      for (var n = 0; n < 90; n++) {
        var px = (rnd() * 480) | 0;
        var py = 206 + ((rnd() * 58) | 0);
        g.fillRect(px, py, 1 + (rnd() > 0.8 ? 1 : 0), 1);
      }
    }
    g.restore();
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

  /* AD-124：远景叠 1/4 棋盘雾点（sys2 #B8C9D4），只落在远景已有像素上；
     远景本身已比中景亮 10–15，不再整体提亮，避免把窗洞洗白。
     远景若几乎铺满画面（如家·客厅的墙面），说明它不是天空/窗外层，跳过雾点。 */
  function fogFar(cv) {
    var g = cv.getContext('2d');
    var probe = g.getImageData(0, 0, 480, 270).data;
    var opaque = 0, total = 0;
    for (var i = 3; i < probe.length; i += 16) {
      total++;
      if (probe[i]) opaque++;
    }
    if (opaque / total > 0.85) return cv;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.22;
    g.fillStyle = '#B8C9D4';
    for (var y = 0; y < 270; y += 2) {
      for (var x = (y / 2) % 2; x < 480; x += 2) g.fillRect(x, y, 1, 1);
    }
    g.restore();
    return cv;
  }

  /* 深秋教室的窗光斑在原图里是 50% 金格，缩到 2× 后像棋盘；
     这里只把该区域的亮金像素向地面灰拉近一半，保留光斑轮廓，不铺矩形 */
  function softenAutumnLight(cv) {
    var g = cv.getContext('2d');
    var img;
    try { img = g.getImageData(0, 0, 480, 270); } catch (e) { return cv; }
    var d = img.data;
    for (var y = 180; y < 222; y++) {
      for (var x = 268; x < 406; x++) {
        var i = (y * 480 + x) * 4;
        if (!d[i + 3]) continue;
        if (d[i] > 215 && d[i + 1] > 185 && d[i + 2] > 115 && d[i + 2] < 180) {
          d[i] = Math.round(d[i] * 0.35 + 148 * 0.65);
          d[i + 1] = Math.round(d[i + 1] * 0.35 + 140 * 0.65);
          d[i + 2] = Math.round(d[i + 2] * 0.35 + 126 * 0.65);
        }
      }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  function build(prefix, variant, winter) {
    if (!prefix) return null;
    var useAsset = !!(winter && WINTER[prefix] && hasWinterAsset(prefix));
    var src = useAsset ? winterImgs : imgs;
    var far = layerCanvas(prefix, 'far', src);
    var mid = layerCanvas(prefix, 'mid', src);
    var floor = layerCanvas(prefix, 'floor', src);
    var fore = layerCanvas(prefix, 'fore', src);
    if (!far || !mid || !floor || !fore) return null;
    if (winter && !useAsset) {
      far = winterize(far, 'far');
      mid = winterize(mid, 'mid');
      floor = winterize(floor, 'floor');
      fore = winterize(fore, 'fore');
    }
    far = fogFar(tone(far, variant));
    mid = tone(mid, variant);
    floor = tone(floor, variant);
    if (prefix === 'classroom-autumn') floor = softenAutumnLight(floor);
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
      snow: !!(winter && (prefix === 'playground' || prefix === 'corridor')),
      mainLight: MAIN_LIGHT[prefix] || 'left',
      vignette: VIGNETTE[prefix] === undefined ? 0.18 : VIGNETTE[prefix],
      bloom: prefix === 'room501' || prefix === 'classroom-autumn' ? 0.36 : 0.30
    };
  }

  preload();

  return {
    prefixFor: prefixFor,
    build: build,
    sheet: function (key) { return sheets[key] || null; },
    char: function (key) { return chars[key] || null; },
    whenReady: function () { return readyPromise; }
  };
})();
