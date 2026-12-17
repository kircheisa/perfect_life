'use strict';

/* HD2D 像素素材层：色板、32×48 行走图、64×64 表情胸像、道具、图标、标题图
   全部程序绘制，1px 网格对齐，不依赖任何外部图片。
   规范出处：design/ART_DIRECTION.md 第 3–6、8 节（分辨率 480×270、行走图 32×48、胸像 64×64、48 色）。 */

var PIX = (function () {
  /* 限定色板：每类材质 3–5 阶，只取这里的颜色 */
  var C = {
    ink: '#141414',
    hair0: '#141414', hair1: '#2B2B2B', hair2: '#4A423C',
    skin0: '#C99B74', skin1: '#E3BC96', skin2: '#F6DCC4', skin3: '#FBEAD8',
    white0: '#C9D2DA', white1: '#DEE6EC', white2: '#EEF2F6', white3: '#FBFDFF',
    blue0: '#1F3E6B', blue1: '#2C548C', blue2: '#3F6FB5', blue3: '#6D96CE',
    navy0: '#152238', navy1: '#1E2F4E', navy2: '#27406E', navy3: '#3C5C93',
    red0: '#8E1F1A', red1: '#C8322B', red2: '#E0564E',
    gold0: '#A8862F', gold1: '#D2A93E', gold2: '#E8C35A', gold3: '#F6DE96',
    green0: '#3E5A34', green1: '#547040', green2: '#6E8B57', green3: '#8FA96E',
    board0: '#1E352C', board1: '#2F4F43', board2: '#3E6354',
    chalk0: '#D9D3BF', chalk1: '#F4F1E6',
    wood0: '#4A3826', wood1: '#5A4632', wood2: '#7C6244', wood3: '#A98B60', wood4: '#C9B08A',
    brick0: '#7E3527', brick1: '#9A462F', brick2: '#B5543B', brick3: '#C97455',
    wallS0: '#8E8467', wallS1: '#ADA083', wallS2: '#CBBD9B', wallS3: '#E4D8BC',
    wallH0: '#9C8A6E', wallH1: '#BFAB8B', wallH2: '#D8C9AB', wallH3: '#EDE0C6',
    floor0: '#6E6152', floor1: '#8C7E6B', floor2: '#B7A88A', floor3: '#CBBEA3',
    stone0: '#4E4C47', stone1: '#6A675E', stone2: '#948C7E', stone3: '#B9B2A4',
    dusk0: '#232C44', dusk1: '#2E3A57', dusk2: '#3B4A6B', dusk3: '#54648C',
    sun0: '#9C5A32', sun1: '#D08A50', sun2: '#F2B35B', sun3: '#FFD9A0',
    sys0: '#6E8391', sys1: '#8FA8B8', sys2: '#B8C9D4', sys3: '#D6DEE3',
    metal0: '#4A4A4A', metal1: '#6E6E6E', metal2: '#9A9A9A', metal3: '#C4C4C4',
    denim0: '#31485F', denim1: '#3C5A78', denim2: '#4E6E8C', denim3: '#6A8CA8',
    tan0: '#A8703F', tan1: '#C68B59', tan2: '#DA9F6B',
    pink0: '#C97A8A', pink1: '#E7A0B0',
    glass0: '#8FB0BE', glass1: '#BFD8E6'
  };

  /* ---------------- 基础工具 ---------------- */

  function newCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return c;
  }

  function rect(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  /* 棋盘 dither：像素层禁止渐变，明暗过渡靠这个。
     step 是稀疏度，默认 4（每 8px 一个点）；step=2 时约 25% 覆盖，用于强过渡。 */
  function dither(g, x, y, w, h, c, step) {
    var sp = step || 4;
    g.fillStyle = c;
    for (var yy = 0; yy < h; yy += sp) {
      for (var xx = ((yy / sp) % 2) * sp; xx < w; xx += sp * 2) {
        g.fillRect((x + xx) | 0, (y + yy) | 0, 1, 1);
      }
    }
  }

  /* 斜向 dither，用在墙面光斑与地面 */
  function ditherDiag(g, x, y, w, h, c) {
    g.fillStyle = c;
    for (var yy = 0; yy < h; yy += 2) {
      for (var xx = ((yy / 2) % 2) * 2; xx < w; xx += 4) {
        g.fillRect((x + xx) | 0, (y + yy) | 0, 2, 2);
      }
    }
  }

  function blurCopy(src, radius) {
    var out = newCanvas(src.width, src.height);
    var g = out.getContext('2d');
    if (g.filter !== undefined) {
      g.filter = 'blur(' + radius + 'px)';
      g.drawImage(src, 0, 0);
      g.filter = 'none';
    } else {
      g.drawImage(src, 0, 0);
    }
    return out;
  }

  /* ---------------- 角色设定（剪影与配色按 ART_DIRECTION 第 6 节） ---------------- */

  var SPECS = {
    fangluo: {
      hair: 'fluffy', skin: C.skin2, top: C.navy2, topDark: C.navy1, topLight: C.navy3,
      pants: C.navy2, shoe: C.wood1, scarf: C.red1, stripe: C.white2
    },
    zhangwei: {
      hair: 'buzz', skin: C.skin2, top: C.green2, topDark: C.green1, topLight: C.green3,
      pants: C.white1, shoe: C.wood2, scarf: C.red1, wide: 2, belly: true, headW: 2
    },
    chuhanya: {
      hair: 'ponytail', skin: C.skin3, top: C.blue2, topDark: C.blue1, topLight: C.blue3,
      pants: C.blue1, shoe: C.wood1, scarf: C.red1, armband: true, clip: C.pink1
    },
    suxiaoqing: {
      hair: 'bob', skin: C.tan1, top: C.white2, topDark: C.white0, topLight: C.white3,
      pants: C.denim1, shoe: C.wood2, scarf: C.red1, vest: C.denim2, tall: 1
    },
    laodaye: {
      hair: 'gray', skin: C.skin1, top: C.sys1, topDark: C.sys0, topLight: C.sys2,
      pants: C.metal0, shoe: C.ink, hunch: 1
    },
    baba: {
      hair: 'short', skin: C.skin1, top: C.metal1, topDark: C.metal0, topLight: C.metal2,
      pants: C.dusk2, shoe: C.ink
    },
    mama: {
      hair: 'long', skin: C.skin1, top: C.brick2, topDark: C.brick0, topLight: C.brick3,
      pants: C.dusk1, shoe: C.wood0, apron: C.white2
    },
    wang: {
      hair: 'teacher', skin: C.skin1, top: C.glass1, topDark: C.glass0, topLight: C.white3,
      pants: C.dusk1, shoe: C.ink, wide: 3, belly: true, glasses: true
    },
    classmate: {
      hair: 'short', skin: C.skin2, top: C.blue2, topDark: C.blue1, topLight: C.blue3,
      pants: C.wood2, shoe: C.ink, scarf: C.red1
    }
  };

  var HW = 32;
  var HH = 48;

  function headBase(g, s, dir, hairColor) {
    var hw = s.headW || 0;
    var x0 = -8 - hw / 2;
    var w = 16 + hw;
    var top = -48;
    var ink = C.ink;
    /* 脸 */
    rect(g, x0 + 1, top + 3, w - 2, 13, s.skin);
    rect(g, x0 + 2, top + 2, w - 4, 14, s.skin);
    rect(g, x0, top + 8, 2, 6, s.skin);
    rect(g, x0 + w - 2, top + 8, 2, 6, s.skin);
    /* 下颌描边 */
    rect(g, x0 + 2, top + 15, w - 4, 1, C.skin0);
    /* 脸侧暗部 */
    rect(g, x0 + w - 3, top + 4, 1, 11, C.skin1);

    if (dir === 'up') {
      rect(g, x0, top + 1, w, 15, hairColor);
      rect(g, x0 + 1, top + 15, w - 2, 1, C.hair0);
      return;
    }

    /* 眼睛 */
    var eyeY = top + 8;
    if (dir === 'down') {
      rect(g, x0 + 3, eyeY, 2, 3, ink);
      rect(g, x0 + w - 5, eyeY, 2, 3, ink);
      rect(g, x0 + 3, eyeY - 1, 2, 1, C.hair0);
      rect(g, x0 + w - 5, eyeY - 1, 2, 1, C.hair0);
      /* 嘴 */
      rect(g, -1, top + 13, 2, 1, C.red0);
    } else {
      var flip = dir === 'left' ? -1 : 1;
      rect(g, flip > 0 ? x0 + w - 6 : x0 + 4, eyeY, 2, 3, ink);
      rect(g, flip > 0 ? x0 + w - 6 : x0 + 4, eyeY - 1, 2, 1, C.hair0);
      /* 鼻尖 */
      rect(g, flip > 0 ? x0 + w - 1 : x0, top + 11, 1, 2, C.skin1);
      rect(g, flip > 0 ? x0 + w - 5 : x0 + 3, top + 13, 2, 1, C.red0);
    }

    if (s.glasses) {
      rect(g, x0 + 2, eyeY - 2, w - 4, 1, C.metal1);
      rect(g, x0 + 2, eyeY + 4, 7, 1, C.metal1);
      rect(g, x0 + w - 9, eyeY + 4, 7, 1, C.metal1);
    }
  }

  function hairTop(g, s, dir) {
    var hairColor = s.hair === 'gray' ? C.metal3 : (s.hair === 'long' ? C.hair1 : C.hair1);
    var ink = C.hair0;
    var hw = s.headW || 0;
    var x0 = -8 - hw / 2;
    var w = 16 + hw;
    var top = -48;

    headBase(g, s, dir, hairColor);

    function H(x, y, ww, hh, c) { rect(g, x, y, ww, hh, c || hairColor); }

    if (s.hair === 'fluffy') {
      H(x0, top, w, 5);
      H(x0, top + 5, 3, 4);
      H(x0 + w - 3, top + 5, 3, 4);
      /* 外翘碎发 */
      H(x0 - 1, top + 2, 1, 3);
      H(x0 + w, top + 2, 1, 3);
      H(x0 + 1, top + 5, 5, 2);
      H(x0 + w - 7, top + 5, 3, 2);
      H(x0 + 5, top + 7, 2, 1);
      H(x0 + 2, top + 1, 3, 1, C.hair2);
    } else if (s.hair === 'buzz') {
      H(x0 + 1, top, w - 2, 4);
      H(x0, top + 2, w, 3);
      H(x0 + 2, top + 1, 4, 1, C.hair2);
      rect(g, x0 + 2, top + 15, w - 4, 1, C.hair0);
    } else if (s.hair === 'bob') {
      H(x0, top, w, 5);
      H(x0 - 1, top + 4, 2, 7);
      H(x0 + w - 1, top + 4, 2, 7);
      H(x0 - 2, top + 9, 2, 2);
      H(x0 + w, top + 9, 2, 2);
      H(x0 + 1, top + 5, 4, 2);
      H(x0 + w - 6, top + 5, 3, 1);
      H(x0 + 3, top + 1, 4, 1, C.hair2);
    } else if (s.hair === 'ponytail') {
      H(x0, top, w, 5);
      H(x0, top + 5, 2, 4);
      H(x0 + w - 2, top + 5, 2, 4);
      H(x0 + 1, top + 5, 3, 1);
      H(x0 + w - 5, top + 5, 4, 2);
      /* 低马尾 */
      H(x0 - 2, top + 7, 3, 7);
      H(x0 - 3, top + 11, 3, 3);
      H(x0 - 1, top + 6, 1, 3, C.hair2);
      /* 粉色发夹 */
      H(x0 + w - 4, top + 4, 2, 1, s.clip || C.pink1);
    } else if (s.hair === 'long') {
      H(x0, top, w, 5);
      H(x0 - 1, top + 4, 2, 12);
      H(x0 + w - 1, top + 4, 2, 12);
      H(x0 + 1, top + 5, 4, 2);
      H(x0 + 3, top + 1, 3, 1, C.hair0);
    } else if (s.hair === 'teacher') {
      H(x0, top, w, 4);
      H(x0, top + 4, 3, 4);
      H(x0 + w - 3, top + 4, 3, 4);
      H(x0 + 1, top + 4, 5, 1);
      H(x0 + 2, top, 2, 1, C.hair2);
    } else if (s.hair === 'gray') {
      H(x0, top + 1, w, 4, C.metal3);
      H(x0, top + 5, 3, 3, C.metal3);
      H(x0 + w - 3, top + 5, 3, 3, C.metal3);
      H(x0 + 2, top + 2, 4, 1, C.white2);
    } else {
      H(x0, top, w, 4);
      H(x0, top + 4, 3, 4);
      H(x0 + w - 3, top + 4, 3, 4);
      H(x0 + 1, top + 4, 4, 1);
    }

    /* 1px 描边（取最深阶，不用纯黑） */
    rect(g, x0, top + 4, 1, 2, ink);
    rect(g, x0 + w - 1, top + 4, 1, 2, ink);
  }

  function paintChar(g, s, dir, frame) {
    var wide = s.wide || 0;
    var tw = 12 + wide * 2;
    var tx = -Math.round(tw / 2);
    var bottom = 0;
    var legTop = -15;
    var torsoTop = -31;
    var side = dir === 'left' || dir === 'right';
    var walking = frame < 4;
    var f = frame % 4;
    var spit = side && (dir === 'left');

    var bobY = walking ? [0, 1, 0, 0][f] : (frame === 5 ? 1 : 0);
    if (s.tall) bobY -= 1;

    var legDx = [2, 0, -2, 0][f];
    var lift = [[0, 0], [1, 0], [0, 0], [0, 1]][f];
    if (!walking) { legDx = 0; lift = [0, 0]; }

    function r(x, y, w, h, c) { rect(g, x, y + bobY * 0, w, h, c); }

    var pants = s.pants || s.topDark;
    var shoe = s.shoe || C.wood1;

    /* 腿与鞋 */
    if (side) {
      rect(g, -3 + legDx, legTop, 5, 13, C.ink);
      rect(g, -3 + legDx, -14, 4, 11, pants);
      rect(g, -3 + legDx, -12, 1, 8, C.ink);
      rect(g, -4 + legDx, -3, 6, 3, shoe);
      rect(g, 1 - legDx, legTop, 5, 13, C.ink);
      rect(g, 1 - legDx, -14, 4, 11, s.topDark);
      rect(g, 0 - legDx, -3, 6, 3, C.wood0);
    } else {
      rect(g, -6, -15, 5, 13, pants);
      rect(g, 1, -15, 5, 13, pants);
      rect(g, -6, -15, 1, 12, C.ink);
      rect(g, 4, -15, 1, 12, C.ink);
      rect(g, -6, -4 + lift[0], 5, 3, shoe);
      rect(g, 1, -4 + lift[1], 5, 3, shoe);
      rect(g, -6, -2 + lift[0], 5, 1, C.wood0);
      rect(g, 1, -2 + lift[1], 5, 1, C.wood0);
    }

    /* 躯干 */
    var bodyTop = torsoTop - bobY;
    rect(g, tx, bodyTop, tw, 16, s.top);
    rect(g, tx, bodyTop, 2, 16, s.topLight);
    rect(g, tx + tw - 2, bodyTop, 2, 16, s.topDark);
    rect(g, tx, bodyTop + 15, tw, 1, s.topDark);
    if (s.belly) {
      rect(g, tx - 1, bodyTop + 8, tw + 2, 8, s.top);
      rect(g, tx - 1, bodyTop + 8, 1, 8, s.topLight);
      rect(g, tx + tw, bodyTop + 8, 1, 8, s.topDark);
      rect(g, tx - 1, bodyTop + 15, tw + 2, 1, s.topDark);
    }
    if (s.stripe) {
      rect(g, tx, bodyTop + 2, 1, 5, s.stripe);
      rect(g, tx + tw - 1, bodyTop + 2, 1, 5, s.stripe);
    }
    if (s.vest) {
      rect(g, tx, bodyTop, 4, 16, s.vest);
      rect(g, tx + tw - 4, bodyTop, 4, 16, s.vest);
      rect(g, tx + 1, bodyTop, 1, 16, C.denim3);
      rect(g, tx + tw - 2, bodyTop, 1, 16, C.denim0);
      rect(g, tx + 4, bodyTop, tw - 8, 16, s.top);
    }
    if (s.apron) {
      rect(g, tx + 2, bodyTop + 3, tw - 4, 13, s.apron);
      rect(g, tx + 2, bodyTop + 3, 1, 13, C.white0);
    }

    /* 手臂 */
    var armTop = bodyTop + 1;
    if (side) {
      rect(g, -2 + legDx, armTop, 4, 12, s.topDark);
      rect(g, -2 + legDx, armTop + 12, 4, 3, s.skin);
      rect(g, 2 - legDx, armTop, 3, 11, s.top);
      rect(g, 2 - legDx, armTop + 11, 3, 3, s.skin);
    } else {
      rect(g, tx - 3, armTop, 3, 12, s.top);
      rect(g, tx + tw, armTop, 3, 12, s.topDark);
      rect(g, tx - 3, armTop + 12, 3, 3, s.skin);
      rect(g, tx + tw, armTop + 12, 3, 3, s.skin);
      rect(g, tx - 3, armTop, 1, 12, s.topLight);
      rect(g, tx + tw + 2, armTop, 1, 12, C.ink);
    }

    /* 红领巾 */
    if (s.scarf) {
      var sy = bodyTop;
      rect(g, tx - 1, sy, tw + 2, 2, s.scarf);
      rect(g, tx + 1, sy + 2, tw - 2, 2, s.scarf);
      rect(g, tx + 3, sy + 4, tw - 6, 2, C.red0);
      rect(g, tx + 4, sy + 6, 2, 2, C.red0);
    }

    /* 班长袖章 */
    if (s.armband && !side) {
      rect(g, tx + tw + 1, armTop + 4, 2, 2, C.white2);
      rect(g, tx + tw + 1, armTop + 6, 2, 1, C.red1);
    }

    /* 脖子 */
    rect(g, -2, bodyTop - 2, 4, 3, C.skin1);

    /* 头 */
    hairTop(g, s, dir);
  }

  var SPRITE = {};

  function sprite(key, dir, frame) {
    var id = key + '|' + dir + '|' + frame;
    if (SPRITE[id]) return SPRITE[id];
    var s = SPECS[key] || SPECS.classmate;
    var cv = newCanvas(HW, HH);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(0, 0);
    if (dir === 'left') {
      var tmp = newCanvas(HW, HH);
      var tg = tmp.getContext('2d');
      tg.imageSmoothingEnabled = false;
      tg.translate(HW, 0);
      tg.scale(-1, 1);
      paintCharAt(tg, s, 'right', frame);
      g.drawImage(tmp, 0, 0);
    } else {
      paintCharAt(g, s, dir, frame);
    }
    SPRITE[id] = cv;
    return cv;
  }

  function paintCharAt(g, s, dir, frame) {
    g.save();
    g.translate(16, 48);
    paintChar(g, s, dir, frame);
    g.restore();
  }

  /* ---------------- 表情胸像 64×64 ---------------- */

  function bust(key, mood) {
    var s = SPECS[key] || SPECS.classmate;
    var cv = newCanvas(64, 64);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;

    function r(x, y, w, h, c) { rect(g, x, y, w, h, c); }

    var hairColor = s.hair === 'gray' ? C.metal3 : C.hair1;
    var hairLight = s.hair === 'gray' ? C.white2 : C.hair2;
    var dark = C.hair0;

    /* 头：上宽下窄的圆角方脸 */
    var hx = 17, hy = 7, hw = 30, hh = 33;
    /* 肩与衣领（先画，被下巴压住一点） */
    r(5, 47, 54, 17, s.top);
    r(7, 47, 50, 3, s.topLight);
    r(5, 60, 54, 4, s.topDark);
    r(5, 47, 2, 17, s.topLight);
    r(57, 47, 2, 17, s.topDark);
    if (s.scarf) {
      r(25, 47, 14, 4, s.scarf);
      r(26, 51, 12, 4, s.red0);
      r(29, 55, 6, 4, C.red0);
      r(30, 55, 2, 4, C.red2);
    } else if (s.apron) {
      r(18, 49, 28, 15, s.apron);
      r(18, 49, 1, 15, C.white0);
    } else if (s.vest) {
      r(9, 47, 12, 17, s.vest);
      r(43, 47, 12, 17, s.vest);
      r(10, 47, 2, 17, C.denim3);
      r(43, 47, 2, 17, C.denim0);
    }
    /* 脖子 */
    r(28, 38, 8, 10, C.skin0);
    r(29, 38, 6, 9, s.skin);

    /* 脸 */
    r(hx + 1, hy + 2, hw - 2, hh - 4, s.skin);
    r(hx, hy + 5, hw, hh - 12, s.skin);
    r(hx + 3, hy + hh - 3, hw - 6, 3, s.skin);
    r(hx + 5, hy + hh - 1, hw - 10, 1, C.skin0);
    /* 右侧与下颌暗部 */
    r(hx + hw - 2, hy + 6, 2, hh - 12, C.skin1);
    r(hx + 3, hy + hh - 4, hw - 6, 1, C.skin1);
    /* 耳 */
    r(hx - 2, hy + 13, 3, 8, s.skin);
    r(hx - 2, hy + 15, 1, 4, C.skin1);
    r(hx + hw - 1, hy + 13, 3, 8, C.skin1);

    /* 头发：先铺轮廓，再按发型修 */
    r(hx - 1, hy - 2, hw + 2, 8, hairColor);
    r(hx - 2, hy + 4, 4, 12, hairColor);
    r(hx + hw - 2, hy + 4, 4, 12, hairColor);
    r(hx + 3, hy - 3, hw - 6, 2, hairColor);
    /* 高光 */
    r(hx + 2, hy - 1, 8, 2, hairLight);
    r(hx + hw - 9, hy + 1, 5, 1, hairLight);
    /* 描边 */
    r(hx + 1, hy - 4, hw - 2, 1, dark);
    r(hx - 3, hy + 4, 1, 12, dark);
    r(hx + hw + 2, hy + 4, 1, 12, dark);

    /* 刘海：每种发型不同的碎发长度 */
    function fringe(points) {
      points.forEach(function (p) { r(hx + p[0], hy + 5, p[1], p[2], hairColor); });
    }
    var sideLong = 0;

    if (s.hair === 'fluffy') {
      fringe([[1, 6, 3], [8, 5, 2], [14, 7, 3], [22, 8, 4], [16, 3, 1]]);
      /* 外翘 */
      r(hx - 4, hy + 1, 3, 3, hairColor);
      r(hx + hw + 1, hy + 2, 3, 3, hairColor);
      r(hx - 3, hy - 1, 2, 3, hairColor);
      sideLong = 4;
    } else if (s.hair === 'buzz') {
      fringe([[1, 28, 2]]);
      r(hx - 1, hy + 5, hw + 2, 2, hairColor);
      r(hx + 2, hy + 1, 10, 1, hairLight);
      sideLong = 1;
    } else if (s.hair === 'bob') {
      fringe([[1, 7, 4], [9, 6, 3], [17, 6, 2], [24, 6, 4]]);
      sideLong = 12;
      r(hx - 3, hy + 12, 3, 6, hairColor);
      r(hx + hw, hy + 12, 3, 6, hairColor);
      r(hx - 4, hy + 17, 3, 2, hairColor);
      r(hx + hw + 1, hy + 17, 3, 2, hairColor);
    } else if (s.hair === 'ponytail') {
      fringe([[3, 7, 4], [12, 5, 3], [20, 8, 4]]);
      r(hx + hw - 5, hy + 3, 3, 2, s.clip || C.pink1);
      sideLong = 8;
      /* 低马尾在左下 */
      r(hx - 5, hy + 14, 5, 16, hairColor);
      r(hx - 7, hy + 24, 6, 8, hairColor);
      r(hx - 3, hy + 15, 1, 12, hairLight);
    } else if (s.hair === 'long') {
      fringe([[2, 8, 4], [11, 6, 3], [18, 7, 3], [24, 6, 4]]);
      sideLong = 20;
      r(hx - 3, hy + 8, 3, 20, hairColor);
      r(hx + hw, hy + 8, 3, 20, hairColor);
    } else if (s.hair === 'teacher') {
      fringe([[1, 6, 3], [8, 4, 2], [16, 10, 3], [24, 6, 3]]);
      sideLong = 3;
    } else if (s.hair === 'gray') {
      fringe([[1, 7, 3], [9, 5, 2], [16, 9, 3], [24, 6, 3]]);
      r(hx + 3, hy + 1, 12, 1, C.white2);
      sideLong = 3;
    } else {
      fringe([[1, 7, 3], [9, 5, 2], [16, 8, 3], [23, 7, 3]]);
      sideLong = 5;
    }
    /* 鬓角长度 */
    if (sideLong) {
      r(hx - 2, hy + 14, 3, sideLong, hairColor);
      r(hx + hw - 1, hy + 14, 3, sideLong, hairColor);
    }

    /* 眉、眼、鼻、嘴 */
    var eyeY = hy + 15;
    var le = hx + 4, re = hx + hw - 9;

    function brow(dyL, dyR) {
      r(le, eyeY - 3 + dyL, 6, 1, C.hair2);
      r(re, eyeY - 3 + dyR, 6, 1, C.hair2);
    }

    if (mood === 'angry') {
      r(le, eyeY - 3, 6, 1, dark);
      r(le, eyeY - 2, 4, 1, dark);
      r(re + 2, eyeY - 3, 6, 1, dark);
      r(re + 2, eyeY - 2, 4, 1, dark);
    } else if (mood === 'cry') {
      brow(-4, -4);
      r(le, eyeY - 5, 5, 1, dark);
      r(re + 1, eyeY - 5, 5, 1, dark);
    } else if (mood === 'smile') {
      brow(-2, -2);
    } else {
      brow(0, 0);
    }

    if (mood === 'cry') {
      r(le, eyeY, 5, 2, dark);
      r(re, eyeY, 5, 2, dark);
      r(le + 1, eyeY + 3, 1, 1, C.glass0);
      r(re + 3, eyeY + 3, 1, 1, C.glass0);
      r(le + 1, eyeY + 4, 1, 6, C.glass0);
      r(re + 3, eyeY + 4, 1, 7, C.glass0);
    } else if (mood === 'smile') {
      r(le, eyeY + 1, 5, 2, dark);
      r(re, eyeY + 1, 5, 2, dark);
      r(le, eyeY + 3, 1, 1, C.skin1);
      r(re + 4, eyeY + 3, 1, 1, C.skin1);
    } else {
      r(le, eyeY, 5, 3, C.white3);
      r(re, eyeY, 5, 3, C.white3);
      r(le + 2, eyeY, 2, 3, dark);
      r(re + 1, eyeY, 2, 3, dark);
      r(le + 2, eyeY, 1, 1, C.white3);
      r(re + 1, eyeY, 1, 1, C.white3);
    }

    /* 鼻 */
    r(hx + hw / 2 - 1, eyeY + 6, 2, 2, C.skin1);
    r(hx + hw / 2 - 1, eyeY + 8, 1, 1, C.skin0);

    /* 嘴 */
    var my = eyeY + 11;
    if (mood === 'smile') {
      r(29, my, 6, 1, C.red0);
      r(28, my - 1, 1, 1, C.red0);
      r(35, my - 1, 1, 1, C.red0);
      r(30, my + 1, 4, 1, C.red2);
    } else if (mood === 'angry') {
      r(29, my + 1, 6, 1, C.red0);
      r(30, my + 2, 4, 1, C.red0);
    } else if (mood === 'cry') {
      r(30, my, 5, 4, C.red0);
      r(31, my + 1, 3, 3, C.brick0);
      r(30, my + 4, 5, 1, C.red0);
    } else if (mood === 'shy') {
      r(30, my, 5, 1, C.red0);
      r(21, my - 4, 5, 2, C.pink1);
      r(38, my - 4, 5, 2, C.pink1);
    } else {
      r(30, my, 5, 1, C.red0);
    }

    /* 眼镜 */
    if (s.glasses) {
      r(le - 2, eyeY - 2, 9, 1, C.metal1);
      r(le - 2, eyeY - 2, 1, 7, C.metal1);
      r(le + 6, eyeY - 2, 1, 7, C.metal1);
      r(re - 1, eyeY - 2, 9, 1, C.metal1);
      r(re - 1, eyeY - 2, 1, 7, C.metal1);
      r(re + 7, eyeY - 2, 1, 7, C.metal1);
      r(le + 7, eyeY, 2, 1, C.metal1);
    }

    return cv;
  }

  /* ---------------- 道具（脚点为锚，底部中心对齐） ---------------- */

  function prop(id, variant) {
    var W = { podium: 80, table: 84, desk: 76, counter: 140, lamp: 40 }[id] || 64;
    var H = { podium: 46, table: 40, desk: 40, counter: 96, lamp: 100 }[id] || 48;
    var cv = newCanvas(W + 8, H + 8);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(4 + W / 2, H + 4);

    function r(x, y, w, h, c) { rect(g, x, y, w, h, c); }

    if (id === 'podium') {
      r(-36, -34, 72, 5, C.wood4);
      r(-36, -30, 72, 4, C.wood2);
      r(-32, -26, 64, 26, C.wood3);
      r(-32, -26, 3, 26, C.wood4);
      r(29, -26, 3, 26, C.wood2);
      r(-32, -6, 64, 6, C.wood1);
      /* 半捆新书 */
      r(-20, -40, 40, 6, C.white1);
      r(-18, -44, 36, 4, C.white2);
      r(-20, -44, 40, 1, C.white0);
      r(-16, -43, 24, 1, C.red1);
      r(-18, -38, 36, 1, C.white0);
      /* 粉笔盒 */
      r(12, -34, 10, 4, C.sys2);
      r(13, -35, 8, 1, C.chalk1);
    } else if (id === 'table') {
      r(-38, -20, 76, 5, C.wood4);
      r(-38, -16, 76, 3, C.wood2);
      r(-34, -14, 68, 2, C.wood1);
      r(-30, -12, 6, 12, C.wood2);
      r(24, -12, 6, 12, C.wood2);
      r(-26, -8, 4, 8, C.wood1);
      r(22, -8, 4, 8, C.wood1);
      /* 盘子与苦瓜 */
      r(-16, -22, 32, 3, C.white2);
      r(-14, -24, 28, 2, C.white1);
      r(-10, -26, 6, 2, C.green2);
      r(-3, -27, 7, 2, C.green1);
      r(5, -25, 5, 2, C.green2);
      r(-12, -25, 3, 1, C.green3);
      /* 碗筷 */
      r(14, -25, 9, 3, C.white1);
      r(-28, -26, 12, 1, C.wood3);
    } else if (id === 'desk') {
      r(-34, -24, 68, 5, C.wood4);
      r(-34, -20, 68, 3, C.wood2);
      r(-30, -17, 5, 17, C.wood2);
      r(25, -17, 5, 17, C.wood2);
      r(-24, -12, 48, 12, C.wood1);
      /* 田字格作业本 */
      r(-20, -28, 34, 4, C.white2);
      r(-20, -28, 34, 1, C.white0);
      r(-18, -30, 30, 2, C.white1);
      for (var i = 0; i < 3; i++) r(-16 + i * 9, -30, 1, 4, C.sys2);
      /* 铅笔 */
      r(16, -29, 12, 1, C.gold2);
      r(28, -29, 2, 1, C.wood3);
      r(16, -29, 2, 1, C.red2);
    } else if (id === 'counter') {
      /* 玻璃柜台 */
      r(-64, -30, 128, 4, C.wood4);
      r(-64, -26, 128, 3, C.wood2);
      r(-62, -23, 124, 20, C.glass1);
      r(-62, -23, 124, 2, C.white3);
      r(-62, -23, 2, 20, C.white2);
      r(60, -23, 2, 20, C.glass0);
      r(-62, -4, 124, 4, C.wood2);
      r(-58, -3, 116, 3, C.wood1);
      /* 柜台里的糖 */
      var candy = [C.red2, C.gold2, C.pink1, C.green3];
      for (var j = 0; j < 8; j++) {
        r(-44 + (j % 4) * 26, -18 + Math.floor(j / 4) * 8, 5, 5, candy[j % 4]);
      }
      /* 棒棒糖桶 */
      r(-56, -44, 20, 14, C.sys3);
      r(-56, -44, 20, 2, C.sys2);
      r(-56, -30, 20, 2, C.sys1);
      for (var k = 0; k < 3; k++) {
        r(-52 + k * 7, -52, 1, 9, C.white2);
        r(-53 + k * 7, -56, 4, 4, [C.pink1, C.gold2, C.red2][k]);
      }
      /* 纸条 */
      r(18, -22, 12, 8, C.white1);
      r(19, -20, 10, 1, C.sys0);
      r(19, -18, 8, 1, C.sys0);
      r(19, -16, 10, 1, C.sys0);
    } else if (id === 'lamp') {
      r(-2, -86, 4, 86, C.metal1);
      r(-1, -86, 1, 86, C.metal2);
      r(-7, -4, 16, 4, C.metal0);
      r(-7, -6, 16, 2, C.metal1);
      /* 横臂 */
      r(0, -89, 20, 4, C.metal1);
      r(0, -89, 20, 1, C.metal2);
      /* 灯罩与灯泡（挂在横臂下方） */
      r(8, -85, 18, 2, C.metal0);
      r(10, -83, 14, 2, C.metal1);
      r(12, -81, 10, 7, C.gold2);
      r(13, -80, 8, 4, C.gold3);
      r(12, -74, 10, 1, C.gold1);
    }
    return cv;
  }

  /* ---------------- 小图标（8×8 / 16×16） ---------------- */

  function coinIcon() {
    var cv = newCanvas(8, 8);
    var g = cv.getContext('2d');
    rect(g, 1, 0, 6, 8, C.gold1);
    rect(g, 0, 1, 8, 6, C.gold1);
    rect(g, 1, 1, 5, 5, C.gold2);
    rect(g, 2, 2, 2, 3, C.gold3);
    rect(g, 1, 6, 6, 1, C.gold0);
    return cv;
  }

  function changeIcon() {
    var cv = newCanvas(8, 8);
    var g = cv.getContext('2d');
    rect(g, 1, 0, 6, 8, C.metal2);
    rect(g, 0, 1, 8, 6, C.metal2);
    rect(g, 2, 1, 4, 5, C.metal3);
    rect(g, 2, 6, 4, 1, C.metal1);
    return cv;
  }

  /* 交互点图标：16×16，金色「!」，1px 深色描边（ART_DIRECTION 7.2） */
  function markerIcon() {
    var cv = newCanvas(16, 16);
    var g = cv.getContext('2d');
    rect(g, 5, 1, 6, 10, C.gold0);
    rect(g, 6, 2, 4, 8, C.gold2);
    rect(g, 6, 12, 6, 3, C.gold0);
    rect(g, 7, 12, 4, 2, C.gold2);
    rect(g, 7, 3, 1, 5, C.gold3);
    rect(g, 7, 13, 1, 1, C.gold3);
    return cv;
  }

  function taskIcon() {
    var cv = newCanvas(16, 16);
    var g = cv.getContext('2d');
    rect(g, 1, 1, 14, 14, C.sys1);
    rect(g, 2, 2, 12, 12, C.sys3);
    rect(g, 4, 5, 8, 1, C.sys0);
    rect(g, 4, 8, 6, 1, C.sys0);
    rect(g, 4, 11, 7, 1, C.sys0);
    return cv;
  }

  /* ---------------- 标题图（480×270：县城黄昏校门口） ---------------- */

  function titleArt() {
    var cv = newCanvas(480, 270);
    var g = cv.getContext('2d');
    /* 天空分带 */
    var bands = ['#7E4327', C.sun0, '#C47244', C.sun1, '#E79E58', C.sun2, C.sun3];
    var hs = [0, 34, 62, 88, 112, 132, 150];
    for (var i = 0; i < bands.length - 1; i++) {
      rect(g, 0, hs[i], 480, hs[i + 1] - hs[i], bands[i]);
      dither(g, 0, hs[i], 480, hs[i + 1] - hs[i], '#FFD9A0', 2);
    }
    rect(g, 0, 150, 480, 60, C.sun3);
    /* 太阳压在地平线上 */
    rect(g, 336, 108, 44, 40, C.sun3);
    rect(g, 330, 114, 56, 28, C.sun3);
    rect(g, 344, 100, 28, 56, C.sun3);
    dither(g, 320, 96, 72, 56, '#FFF3C4', 2);

    /* 远处红砖教学楼 */
    rect(g, 10, 86, 132, 66, '#8E4A34');
    rect(g, 10, 86, 132, 3, C.brick3);
    for (var r2 = 0; r2 < 2; r2++) {
      for (var c2 = 0; c2 < 4; c2++) {
        rect(g, 20 + c2 * 32, 96 + r2 * 24, 16, 14, C.sun2);
        rect(g, 20 + c2 * 32, 96 + r2 * 24, 16, 2, C.sun3);
      }
    }
    rect(g, 60, 74, 60, 12, '#7E4327');

    /* 围墙与校门 */
    rect(g, 0, 150, 480, 36, C.brick2);
    rect(g, 0, 150, 480, 3, C.brick3);
    for (var b = 0; b < 480; b += 48) rect(g, b, 150, 1, 36, C.brick1);
    /* 门柱 */
    rect(g, 168, 118, 22, 70, C.brick1);
    rect(g, 168, 118, 22, 4, C.brick3);
    rect(g, 290, 118, 22, 70, C.brick1);
    rect(g, 290, 118, 22, 4, C.brick3);
    /* 铁栅门 */
    rect(g, 190, 138, 100, 48, C.dusk0);
    for (var gx2 = 194; gx2 < 290; gx2 += 8) {
      rect(g, gx2, 140, 2, 46, C.metal0);
    }
    rect(g, 190, 138, 100, 3, C.metal1);
    /* 门牌 */
    rect(g, 174, 132, 10, 14, C.white2);
    rect(g, 176, 135, 6, 2, C.red1);

    /* 梧桐 */
    rect(g, 64, 118, 9, 68, C.wood1);
    rect(g, 66, 118, 3, 68, C.wood2);
    rect(g, 30, 88, 74, 30, C.green1);
    rect(g, 40, 78, 54, 12, C.green2);
    rect(g, 48, 72, 34, 8, C.green3);
    dither(g, 30, 88, 74, 30, C.green0, 2);

    /* 路面 */
    rect(g, 0, 186, 480, 84, C.stone2);
    rect(g, 0, 186, 480, 3, C.stone3);
    for (var y2 = 198; y2 < 270; y2 += 12) rect(g, 0, y2, 480, 1, C.stone1);
    rect(g, 196, 186, 88, 84, C.stone3);
    rect(g, 196, 186, 3, 84, C.stone2);
    rect(g, 281, 186, 3, 84, C.stone2);
    dither(g, 0, 250, 480, 20, 'rgba(20,20,20,.35)', 2);

    /* 两个孩子（直接用角色行走图，与正片同一套像素） */
    var kidA = sprite('fangluo', 'right', 4);
    var kidB = sprite('chuhanya', 'right', 4);
    g.drawImage(kidA, 214, 176);
    g.drawImage(kidB, 246, 176);
    rect(g, 213, 222, 34, 3, 'rgba(20,18,16,.28)');
    rect(g, 245, 222, 34, 3, 'rgba(20,18,16,.28)');
    return cv;
  }

  /* 颗粒噪点（2 帧循环） */
  function noiseTile(seed) {
    var cv = newCanvas(64, 64);
    var g = cv.getContext('2d');
    var img = g.createImageData(64, 64);
    var s = seed || 1;
    for (var i = 0; i < img.data.length; i += 4) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var v = 128 + ((s >> 8) % 80) - 40;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  return {
    C: C,
    newCanvas: newCanvas,
    rect: rect,
    dither: dither,
    ditherDiag: ditherDiag,
    blurCopy: blurCopy,
    sprite: sprite,
    bust: bust,
    prop: prop,
    coinIcon: coinIcon,
    changeIcon: changeIcon,
    markerIcon: markerIcon,
    taskIcon: taskIcon,
    titleArt: titleArt,
    noiseTile: noiseTile
  };
})();
