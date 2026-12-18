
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
    prop3: 'assets/ch3/prop-ch3-sheet.png',
    /* 第四章：18 格道具与贴件图集（ART_DIRECTION 21.4，5 列 × 4 行 96×48 等格） */
    prop4: 'assets/ch4/prop-ch4-sheet.png',
    /* 第四章：20 张冬季胸像（21.7，5 人 × 4 表情，列＝人物、行＝平静/笑/生气/哭） */
    bust4: 'assets/ch4/char-ch4-busts-winter-64x64-sheet.png',
    /* 第四章：通用冬季外套叠层（21.8，320×192 与行走图同格，1 套 3 色） */
    coatNavy: 'assets/ch4/char-ch4-coat-overlay-navy-320x192.png',
    coatGreen: 'assets/ch4/char-ch4-coat-overlay-green-320x192.png',
    coatStone: 'assets/ch4/char-ch4-coat-overlay-stone-320x192.png'
  };
  /* 半写实五人胸像（busts5-build）：20 张 256×256 无损 WebP，按 key/mood 单张加载。
     暖灰底保留、不做抠图；其他角色仍走图集／程序化胸像。 */
  var BUST5_KEYS = ['fangluo', 'chuhanya', 'suxiaoqing', 'wenshuyao', 'zhangwei'];
  var BUST5_MOODS = ['calm', 'smile', 'angry', 'sad'];
  var bust5 = {};
  var bust5Listeners = [];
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
  /* 第四章冬装（ART_DIRECTION 21.3）：6 套四向 6 走 + 4 待机；出图 key 与游戏 key
     的差异只有苏小晴 suqing→suxiaoqing。切换由场景 winter 标记驱动，见 setWinter()。 */
  var WINTER_CHAR = {
    fangluo: 'assets/ch4/char-fangluo-winter-walk6-idle4-320x192.png',
    chuhanya: 'assets/ch4/char-chuhanya-winter-walk6-idle4-320x192.png',
    suxiaoqing: 'assets/ch4/char-suqing-winter-walk6-idle4-320x192.png',
    wenshuyao: 'assets/ch4/char-wenshuyao-winter-walk6-idle4-320x192.png',
    zhangwei: 'assets/ch4/char-zhangwei-winter-walk6-idle4-320x192.png',
    xiaolin: 'assets/ch4/char-xiaolin-winter-walk6-idle4-320x192.png'
  };
  var winterMode = false;
  var imgs = {};
  var winterImgs = {};
  var winterChars = {};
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
    Object.keys(WINTER_CHAR).forEach(function (key) {
      var img = new Image();
      pending++;
      img.onload = function () {
        winterChars[key] = img;
        pending--;
        if (pending === 0) resolveReady();
      };
      img.onerror = function () {
        pending--;
        if (pending === 0) resolveReady();
      };
      img.src = WINTER_CHAR[key];
    });
    BUST5_KEYS.forEach(function (key) {
      BUST5_MOODS.forEach(function (mood) {
        var img = new Image();
        pending++;
        img.onload = function () {
          bust5[key + '|' + mood] = img;
          pending--;
          bust5Listeners.slice().forEach(function (cb) {
            try { cb(key, mood); } catch (e) { /* 单个回调失败不影响加载 */ }
          });
          if (pending === 0) resolveReady();
        };
        img.onerror = function () {
          pending--;
          if (pending === 0) resolveReady();
        };
        img.src = 'assets/busts5/bust-' + key + '-' + mood + '.webp';
      });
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
  function winterize(cv, layer, prefix) {
    var g = cv.getContext('2d');
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(150,172,204,.14)';
    g.fillRect(0, 0, 480, 270);
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = 'rgba(206,226,248,.08)';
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
      g.fillStyle = 'rgba(247,251,255,.45)';
      for (var i = 0; i < 180; i++) {
        g.fillRect((rnd() * 480) | 0, (rnd() * 150) | 0, 1, 1);
      }
    } else if (layer === 'mid') {
      /* 中景：墙脚积雪 1px 断续线 + 窗上冰花（右上窗区） */
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(244,249,255,.85)';
      var y0 = 180;
      for (var x = 0; x < 480; x += 3) {
        if (rnd() > 0.42) g.fillRect(x, y0 + (rnd() > 0.78 ? 1 : 0), 2, 1);
      }
      g.fillStyle = 'rgba(236,244,252,.42)';
      for (var k = 0; k < 60; k++) {
        var fx = 300 + Math.floor(rnd() * 170);
        var fy = 20 + Math.floor(rnd() * 90);
        g.fillRect(fx, fy, 1, 1);
      }
    } else if (layer === 'floor') {
      /* 室外两屏整片积雪；室内只留靠墙一条薄雪与零星雪斑 */
      var outdoor = prefix === 'playground' || prefix === 'corridor';
      g.globalCompositeOperation = 'source-atop';
      if (outdoor) {
        g.fillStyle = 'rgba(246,250,255,.58)';
        for (var oy = 181; oy < 236; oy++) {
          for (var ox = (oy % 2); ox < 480; ox += 2) {
            if (rnd() > 0.34) g.fillRect(ox, oy, 1, 1);
          }
        }
        g.fillStyle = 'rgba(250,253,255,.72)';
        for (var m = 0; m < 26; m++) {
          var mx = (rnd() * 470) | 0;
          var my = 186 + ((rnd() * 44) | 0);
          g.fillRect(mx, my, 2 + (rnd() > 0.5 ? 2 : 0), 1);
        }
      } else {
        g.fillStyle = 'rgba(246,250,255,.62)';
        for (var yy = 181; yy < 189; yy++) {
          for (var xx = (yy % 3); xx < 480; xx += 3) {
            if (rnd() > 0.46) g.fillRect(xx, yy, 1, 1);
          }
        }
        g.fillStyle = 'rgba(246,250,255,.45)';
        for (var n = 0; n < 34; n++) {
          var px = (rnd() * 480) | 0;
          var py = 206 + ((rnd() * 34) | 0);
          g.fillRect(px, py, 1, 1);
        }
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
      far = winterize(far, 'far', prefix);
      mid = winterize(mid, 'mid', prefix);
      floor = winterize(floor, 'floor', prefix);
      fore = winterize(fore, 'fore', prefix);
    }
    /* 冬季远景不再叠雾：冷调与雪带已足够，再叠雾会糊成一片 */
    far = winter ? tone(far, variant) : fogFar(tone(far, variant));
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
    char: function (key) {
      if (winterMode && winterChars[key]) return winterChars[key];
      return chars[key] || null;
    },
    setWinter: function (on) { winterMode = !!on; },
    winterMode: function () { return winterMode; },
    /* 通用冬季外套叠层（21.8）：只有 3 色，按角色在 pixel.js 的 COAT_FOR 里指派 */
    coat: function (name) { return sheets[name === 'navy' ? 'coatNavy' : (name === 'green' ? 'coatGreen' : 'coatStone')] || null; },
    /* 半写实胸像：未加载或 404 时返回 null，由 ui.js 回退程序化胸像 */
    bust5: function (key, mood) { return bust5[key + '|' + mood] || null; },
    onBust5: function (cb) { if (typeof cb === 'function') bust5Listeners.push(cb); },
    /* 验收用：该前缀的四层冬季图是否全部就位（任一 404 即回落到程序化派生） */
    winterAsset: function (prefix) { return hasWinterAsset(prefix); },
    whenReady: function () { return readyPromise; }
  };
})();
