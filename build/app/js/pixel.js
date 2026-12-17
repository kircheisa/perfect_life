'use strict';

/* HD2D 像素素材层：色板、32×48 行走图、64×64 表情胸像、道具、图标、标题图
   全部程序绘制，1px 网格对齐，不依赖任何外部图片。
   规范出处：design/ART_DIRECTION.md 第 15 节（AD-60…AD-70 角色、AD-77…AD-82 界面）。
   第 15 节样张脚本 references/samples/gen_pixel_samples.py 与本文件的行走图／胸像
   使用同一套栅格与同一份色板，数值可逐条对照。 */

var PIX = (function () {
  /* 限定色板：每类材质 4 阶（0 最暗 / 1 暗 / 2 基准 / 3 亮），描边取本族 0 阶 */
  var C = {
    ink: '#141414',
    hair0: '#141414', hair1: '#2B2B2B', hair2: '#4A423C', hair3: '#6B6156',
    skin0: '#C99B74', skin1: '#E3BC96', skin2: '#F6DCC4', skin3: '#FBEAD8',
    tan0: '#A8703F', tan1: '#C68B59', tan2: '#DA9F6B', tan3: '#EBC49E',
    white0: '#C9D2DA', white1: '#DEE6EC', white2: '#EEF2F6', white3: '#FBFDFF',
    blue0: '#1F3E6B', blue1: '#2C548C', blue2: '#3F6FB5', blue3: '#6D96CE',
    navy0: '#152238', navy1: '#1E2F4E', navy2: '#27406E', navy3: '#3C5C93',
    red0: '#8E1F1A', red1: '#C8322B', red2: '#E0564E', red3: '#EE8078',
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
    pink0: '#C97A8A', pink1: '#E7A0B0',
    ice0: '#7FA6C4', ice1: '#9FC3DC',
    khaki0: '#8A7A56', khaki1: '#ADA083', khaki2: '#CBBD9B', khaki3: '#E4D8BC',
    mouth0: '#8E5347', mouth1: '#B26A5C',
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

  /* 色板键 → RGB（同时接受 #RRGGBB），描边与导出共用 */
  var RGB = {};
  function rgb(key) {
    if (RGB[key]) return RGB[key];
    var h = C[key] || key;
    var v = [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
    RGB[key] = v;
    return v;
  }

  /* 取同族 0 阶：hair2 → hair0、mouth1 → mouth0（AD-61 L0 外轮廓） */
  function darkest(key) {
    var m = /^(.*?)([0-9])$/.exec(key);
    if (!m) return key;
    return m[1] + '0';
  }

  /* 一格一像素的作图缓冲：与样张脚本的 Grid 等价（颜色存色板键，最后统一转 canvas） */
  function Grid(w, h) {
    this.w = w;
    this.h = h;
    this.g = new Array(w * h);
    for (var i = 0; i < this.g.length; i++) this.g[i] = null;
  }

  Grid.prototype.px = function (x, y, c) {
    x = x | 0;
    y = y | 0;
    if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y * this.w + x] = c;
  };

  Grid.prototype.rect = function (x, y, w, h, c) {
    var xe = (x + w) | 0;
    var ye = (y + h) | 0;
    for (var yy = y | 0; yy < ye; yy++) {
      for (var xx = x | 0; xx < xe; xx++) this.px(xx, yy, c);
    }
  };

  Grid.prototype.hline = function (x, y, w, c) {
    this.rect(x, y, w, 1, c);
  };

  Grid.prototype.vline = function (x, y, h, c) {
    this.rect(x, y, 1, h, c);
  };

  /* L0 外轮廓：与空白相邻的像素改成同族 0 阶（AD-61） */
  Grid.prototype.outline = function () {
    var src = this.g.slice();
    var w = this.w;
    var h = this.h;
    var g = this.g;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c = src[y * w + x];
        if (!c) continue;
        var edge = (x === 0 || y === 0 || x === w - 1 || y === h - 1) ||
          !src[y * w + x - 1] || !src[y * w + x + 1] ||
          !src[(y - 1) * w + x] || !src[(y + 1) * w + x];
        if (edge) g[y * w + x] = darkest(c);
      }
    }
    return this;
  };

  Grid.prototype.canvas = function () {
    var cv = newCanvas(this.w, this.h);
    var g = cv.getContext('2d');
    var img = g.createImageData(this.w, this.h);
    var d = img.data;
    for (var i = 0; i < this.g.length; i++) {
      var c = this.g[i];
      if (!c) continue;
      var v = rgb(c);
      d[i * 4] = v[0];
      d[i * 4 + 1] = v[1];
      d[i * 4 + 2] = v[2];
      d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  };

  function paintRows(g, rows, x, y, m) {
    for (var j = 0; j < rows.length; j++) {
      for (var i = 0; i < rows[j].length; i++) {
        var c = m[rows[j].charAt(i)];
        if (c) g.px(x + i, y + j, c);
      }
    }
  }

  function centered(g, cx, y, widths, c) {
    for (var j = 0; j < widths.length; j++) {
      var w = widths[j];
      if (w > 0) g.rect(cx - Math.floor(w / 2), y + j, w, 1, c);
    }
  }

  /* ---------------- 角色设定（AD-60…AD-67、15.2.2） ---------------- */

  var SKIN_LIGHT = { base: 'skin1', light: 'skin2', hi: 'skin3', shade: 'skin0' };
  var SKIN_TAN = { base: 'tan1', light: 'tan2', hi: 'tan3', shade: 'tan0' };

  var SPECS = {
    fangluo: {
      name: '方洛', skin: SKIN_LIGHT, headW: 16, tw: 12,
      top2: 'navy2', top3: 'navy3', top1: 'navy1', top0: 'navy0', zip: 'white1',
      pants: 'navy2', pants1: 'navy1', pants0: 'navy0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'fluffy', scarf: true, build: 'slim'
    },
    zhangwei: {
      name: '张伟', skin: SKIN_LIGHT, headW: 18, tw: 18,
      top2: 'green2', top3: 'green3', top1: 'green1', top0: 'green0',
      pants: 'khaki2', pants1: 'khaki1', pants0: 'khaki0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'round'
    },
    suxiaoqing: {
      name: '苏小晴', skin: SKIN_TAN, headW: 16, tw: 14,
      top2: 'denim2', top3: 'denim3', top1: 'denim1', top0: 'denim0',
      pants: 'khaki2', pants1: 'khaki1', pants0: 'khaki0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'shaggy', scarf: false, build: 'broad'
    },
    chuhanya: {
      name: '楚涵雅', skin: SKIN_LIGHT, headW: 15, tw: 12,
      top2: 'chalk1', top3: 'white3', top1: 'khaki2', top0: 'khaki0',
      pants: 'khaki2', pants1: 'khaki1', pants0: 'khaki0',
      shoe: 'wood2', shoe0: 'wood0',
      hair: 'ponytail', scarf: false, armband: true, build: 'slim'
    },
    wenshuyao: {
      name: '温书瑶', skin: SKIN_LIGHT, headW: 16, tw: 12,
      top2: 'blue2', top3: 'blue3', top1: 'blue1', top0: 'blue0',
      pants: 'navy2', pants1: 'navy1', pants0: 'navy0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'long', scarf: false, build: 'slim'
    },
    /* 成年人与次要人物：同一套栅格，只换发型、配色与体型系数 */
    baba: {
      name: '爸爸', skin: SKIN_LIGHT, headW: 16, tw: 14,
      top2: 'metal1', top3: 'metal2', top1: 'metal0', top0: 'ink',
      pants: 'dusk2', pants1: 'dusk1', pants0: 'dusk0',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'short', scarf: false, build: 'broad'
    },
    mama: {
      name: '妈妈', skin: SKIN_LIGHT, headW: 15, tw: 12,
      top2: 'brick2', top3: 'brick3', top1: 'brick1', top0: 'brick0',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'long', ribbon: false, scarf: false, apron: true, build: 'slim'
    },
    wang: {
      name: '王建国', skin: SKIN_LIGHT, headW: 18, tw: 18,
      top2: 'glass1', top3: 'white3', top1: 'glass0', top0: 'sys0',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'bald', scarf: false, glasses: true, build: 'round'
    },
    laodaye: {
      name: '老大爷', skin: SKIN_TAN, headW: 16, tw: 14,
      hairb: ['metal3', 'white2', 'white3'],
      top2: 'sys1', top3: 'sys2', top1: 'sys0', top0: 'metal0',
      pants: 'metal1', pants1: 'metal0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'gray', scarf: false, build: 'slim'
    },
    classmate: {
      name: '同学', skin: SKIN_TAN, headW: 18, tw: 18,
      top2: 'blue2', top3: 'blue3', top1: 'blue1', top0: 'blue0',
      pants: 'wood2', pants1: 'wood1', pants0: 'wood0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'round'
    },
    /* 第二章新增：程序化占位，外形抓手取自 CHARACTERS.md 2、3 节，资产替换点保留 */
    xiaolin: {
      name: '小林老师', skin: SKIN_LIGHT, headW: 15, tw: 12,
      top2: 'pink1', top3: 'white3', top1: 'pink0', top0: 'brick1',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood2', shoe0: 'wood0',
      hair: 'bun', scarf: false, build: 'slim', floral: true
    },
    zhouwei: {
      name: '周薇', skin: SKIN_LIGHT, headW: 16, tw: 12,
      top2: 'chalk1', top3: 'white3', top1: 'khaki2', top0: 'khaki1',
      pants: 'navy2', pants1: 'navy1', pants0: 'navy0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'bob', scarf: false, build: 'slim'
    },
    letianyang: {
      name: '乐天阳', skin: SKIN_TAN, headW: 17, tw: 16,
      top2: 'green2', top3: 'green3', top1: 'green1', top0: 'green0',
      pants: 'khaki2', pants1: 'khaki1', pants0: 'khaki0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'round'
    },
    chenziang: {
      name: '陈子昂', skin: SKIN_LIGHT, headW: 18, tw: 17,
      top2: 'sys1', top3: 'sys2', top1: 'sys0', top0: 'metal0',
      pants: 'dusk2', pants1: 'dusk1', pants0: 'dusk0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, glasses: true, build: 'round'
    },
    sufu: {
      name: '苏父', skin: SKIN_TAN, headW: 17, tw: 18,
      top2: 'denim1', top3: 'denim2', top1: 'denim0', top0: 'navy0',
      pants: 'navy1', pants1: 'navy0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'short', scarf: false, build: 'broad', vest: true
    },
    jizhe: {
      name: '记者', skin: SKIN_LIGHT, headW: 16, tw: 14,
      top2: 'metal1', top3: 'metal2', top1: 'metal0', top0: 'ink',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'short', scarf: false, build: 'broad'
    },
    /* 第三章新增：程序化占位（四向 6 走 + 4 待机、64×64 胸像同源），
       外形抓手取自 design/CHARACTERS.md 2、3 节。ART_DIRECTION 20.3／20.4 出图后，
       行走图已挂到 sceneassets.js 的 CHAR、胸像挂到 bust3 图集；这里的占位只在图片加载失败时兜底。 */
    liuhuaijin: {
      name: '刘怀瑾', skin: SKIN_LIGHT, headW: 15, tw: 12,
      top2: 'navy2', top3: 'navy3', top1: 'navy1', top0: 'navy0',
      pants: 'navy2', pants1: 'navy1', pants0: 'navy0',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'short', scarf: false, glasses: true, build: 'slim'
    },
    wangyi: {
      name: '王姨', skin: SKIN_LIGHT, headW: 16, tw: 15,
      top2: 'brick2', top3: 'brick3', top1: 'brick1', top0: 'brick0',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'bun', scarf: false, build: 'round'
    },
    tiyu: {
      name: '体育老师', skin: SKIN_TAN, headW: 18, tw: 19,
      top2: 'metal1', top3: 'metal2', top1: 'metal0', top0: 'ink',
      pants: 'navy2', pants1: 'navy1', pants0: 'navy0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'broad'
    },
    xiaoyi: {
      name: '校医李老师', skin: SKIN_LIGHT, headW: 16, tw: 13,
      top2: 'white2', top3: 'white3', top1: 'white1', top0: 'white0',
      pants: 'dusk1', pants1: 'dusk0', pants0: 'ink',
      shoe: 'wood0', shoe0: 'ink',
      hair: 'bun', scarf: false, glasses: true, build: 'slim'
    },
    zhaofeiyang: {
      name: '赵飞扬', skin: SKIN_TAN, headW: 17, tw: 16,
      top2: 'red1', top3: 'red2', top1: 'red0', top0: 'ink',
      pants: 'white1', pants1: 'white0', pants0: 'metal1',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'broad'
    },
    yuzejin: {
      name: '于泽禁', skin: SKIN_TAN, headW: 18, tw: 18,
      top2: 'blue2', top3: 'blue3', top1: 'blue1', top0: 'blue0',
      pants: 'wood2', pants1: 'wood1', pants0: 'wood0',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'broad'
    },
    dongdali: {
      name: '董大力', skin: SKIN_TAN, headW: 19, tw: 21,
      top2: 'red1', top3: 'red2', top1: 'red0', top0: 'ink',
      pants: 'white1', pants1: 'white0', pants0: 'metal1',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'broad'
    },
    zhouxiaohu: {
      name: '周小虎', skin: SKIN_TAN, headW: 18, tw: 18,
      top2: 'red1', top3: 'red2', top1: 'red0', top0: 'ink',
      pants: 'white1', pants1: 'white0', pants0: 'metal1',
      shoe: 'white2', shoe0: 'white0',
      hair: 'buzz', scarf: false, build: 'round'
    },
    sunhao: {
      name: '孙浩', skin: SKIN_TAN, headW: 17, tw: 16,
      top2: 'red1', top3: 'red2', top1: 'red0', top0: 'ink',
      pants: 'white1', pants1: 'white0', pants0: 'metal1',
      shoe: 'white2', shoe0: 'white0',
      hair: 'short', scarf: false, build: 'broad'
    }
  };

  /* 32×48 纵向分区：头 0–15（含发）／脖 16／躯干 18–30／裤 31–43／鞋 44–47 */
  var Y_NECK = 16, Y_TORSO = 18, Y_LEG = 31, Y_SHOE = 44;

  function hairColors(s) {
    var b = s.hairb;
    return b ? { base: b[0], shade: b[1], light: b[2] } : { base: 'hair1', shade: 'hair2', light: 'hair3' };
  }

  /* ---------------- 32×48 行走图 ---------------- */

  function hair32(g, s, x0, hw, d) {
    var h = s.hair;
    var HC = hairColors(s);
    var HB = HC.base, H2 = HC.shade, H3 = HC.light;

    if (h === 'fluffy') {
      g.rect(x0 + 4, 0, hw - 8, 1, HB);
      g.rect(x0 + 2, 1, hw - 4, 1, HB);
      g.rect(x0 + 1, 2, hw - 2, 2, HB);
      g.rect(x0, 4, hw, 3, HB);
      g.rect(x0 + 4, 1, 4, 1, H2);
      g.px(x0 + 5, 1, H3);
      g.px(x0 + 6, 1, H3);
      g.px(x0 - 1, 4, HB); g.px(x0 - 2, 3, HB);
      g.px(x0 + hw, 3, HB); g.px(x0 + hw + 1, 4, HB);
      g.rect(x0, 5, 2, 3, HB); g.rect(x0 + hw - 2, 5, 2, 3, HB);
      /* 刘海三簇，只压到 y=6，露出额头与眉 */
      g.rect(x0 + 2, 5, 3, 2, HB);
      g.rect(x0 + 6, 5, 4, 2, HB);
      g.rect(x0 + 11, 5, 3, 2, HB);
      g.px(x0 + 7, 6, H2); g.px(x0 + 10, 6, HB);
      g.px(x0 + 3, 6, H2); g.px(x0 + 12, 6, H2);
    } else if (h === 'buzz') {
      g.rect(x0 + 2, 1, hw - 4, 1, HB);
      g.rect(x0 + 1, 2, hw - 2, 3, HB);
      g.rect(x0 + 4, 2, 5, 1, H2);
      g.px(x0 + 6, 2, H3);
      g.px(x0 + 1, 5, HB); g.px(x0 + hw - 2, 5, HB);
    } else if (h === 'shaggy') {
      g.rect(x0 + 1, 0, hw - 2, 1, HB);
      g.rect(x0, 1, hw, 4, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.px(x0 + 5, 1, H3);
      g.rect(x0 - 1, 5, 2, 5, HB);
      g.rect(x0 + hw - 1, 5, 2, 5, HB);
      g.rect(x0 - 3, 9, 2, 2, HB);
      g.rect(x0 + hw + 1, 9, 2, 2, HB);
      g.rect(x0 + 1, 5, 4, 2, HB);
      g.rect(x0 + 6, 5, 4, 3, HB);
      g.rect(x0 + 11, 5, 4, 2, HB);
    } else if (h === 'ponytail') {
      g.rect(x0 + 2, 0, hw - 4, 1, HB);
      g.rect(x0 + 1, 1, hw - 2, 3, HB);
      g.rect(x0, 2, hw, 3, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.px(x0 + 4, 1, H3);
      g.rect(x0 - 1, 5, 2, 5, HB);
      g.rect(x0 + hw - 1, 5, 2, 4, HB);
      g.rect(x0 + 2, 5, 4, 3, HB);
      g.rect(x0 + 7, 5, 3, 2, H2);
      g.rect(x0 + 11, 5, 3, 3, HB);
      g.rect(x0 + hw, 7, 2, 8, HB);
      g.rect(x0 + hw, 11, 2, 4, H2);
      g.px(x0 + 3, 2, 'pink1'); g.px(x0 + 4, 2, 'pink0');
    } else if (h === 'long') {
      g.rect(x0 + 2, 0, hw - 4, 1, HB);
      g.rect(x0 + 1, 1, hw - 2, 3, HB);
      g.rect(x0, 2, hw, 3, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.px(x0 + 4, 1, H3);
      g.rect(x0 - 2, 4, 2, 10, HB);
      g.rect(x0 + hw, 4, 2, 10, HB);
      g.rect(x0 - 2, 11, 2, 3, H2);
      g.rect(x0 + hw, 11, 2, 3, H2);
      g.rect(x0 + 1, 4, 4, 3, HB);
      g.rect(x0 + 6, 4, 4, 2, H2);
      g.rect(x0 + 11, 4, 3, 3, HB);
      if (s.ribbon !== false) g.rect(x0 + 1, 2, 2, 1, 'ice1');
    } else if (h === 'short') {
      g.rect(x0 + 2, 0, hw - 4, 1, HB);
      g.rect(x0 + 1, 1, hw - 2, 2, HB);
      g.rect(x0, 3, hw, 3, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.px(x0 + 5, 1, H3);
      g.rect(x0 + 2, 5, 4, 1, H2);
      g.px(x0 + 1, 5, HB); g.px(x0 + hw - 2, 5, HB);
    } else if (h === 'bald') {
      g.rect(x0 + 1, 3, hw - 2, 1, H2);
      g.rect(x0, 4, 2, 3, HB);
      g.rect(x0 + hw - 2, 4, 2, 3, HB);
      g.px(x0 + 3, 1, H3);
      g.px(x0 + hw - 4, 2, H2);
    } else if (h === 'gray') {
      g.rect(x0 + 2, 0, hw - 4, 1, HB);
      g.rect(x0 + 1, 1, hw - 2, 2, HB);
      g.rect(x0, 3, hw, 3, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.rect(x0 + 1, 5, 2, 1, H2);
      g.rect(x0 + hw - 3, 5, 2, 1, H2);
    } else if (h === 'bun') {
      /* 丸子头：低发髻在脑后，额前留薄刘海 */
      g.rect(x0 + 2, 0, hw - 4, 1, HB);
      g.rect(x0 + 1, 1, hw - 2, 3, HB);
      g.rect(x0, 2, hw, 3, HB);
      g.rect(x0 + 3, 1, 5, 1, H2);
      g.px(x0 + 5, 1, H3);
      g.rect(x0 - 3, 0, 3, 4, HB);
      g.rect(x0 - 4, 1, 2, 2, H2);
      g.rect(x0 + 1, 5, 4, 2, HB);
      g.rect(x0 + 6, 5, 4, 2, H2);
      g.rect(x0 + 11, 5, 3, 2, HB);
    } else if (h === 'bob') {
      /* 蘑菇头长刘海：齐耳，两侧压到下颌 */
      g.rect(x0 + 1, 0, hw - 2, 1, HB);
      g.rect(x0, 1, hw, 4, HB);
      g.rect(x0 - 1, 4, 2, 8, HB);
      g.rect(x0 + hw - 1, 4, 2, 8, HB);
      g.rect(x0 + 2, 5, 5, 3, HB);
      g.rect(x0 + 7, 5, 5, 2, H2);
      g.rect(x0 + 12, 5, 3, 3, HB);
      g.px(x0 + 4, 1, H3);
    }

    /* 侧视：后脑补一块，避免「正面脸贴侧面」 */
    if (d === 'left' || d === 'right') {
      g.rect(x0 - 1, 2, 4, 10, HB);
      g.rect(x0, 8, 2, 4, H2);
      g.px(x0, 3, H3);
    }
  }

  function face32(g, s, x0, hw, d, blink) {
    var sk = s.skin;
    var widths = [6, 8, 10, 11, 11, 11, 11, 11, 10, 8, 5];
    var cx = x0 + Math.floor(hw / 2);
    if (d === 'left' || d === 'right') cx += 1;
    centered(g, cx, 5, widths, sk.base);
    for (var j = 0; j < widths.length; j++) {
      var w = widths[j];
      var y = 5 + j;
      g.px(cx - Math.floor(w / 2), y, sk.light);
      g.px(cx + Math.floor(w / 2) - 1, y, sk.shade);
    }
    g.hline(cx - 3, 14, 6, sk.shade);
    g.px(x0 + 1, 9, sk.shade); g.px(x0 + 1, 10, sk.shade);
    g.px(x0 + hw - 2, 9, sk.shade); g.px(x0 + hw - 2, 10, sk.shade);

    if (d === 'up') return;

    if (d === 'down') {
      var eyesD = [cx - 5, cx + 3];
      for (var i = 0; i < eyesD.length; i++) {
        var ex = eyesD[i];
        if (blink) {
          g.hline(ex, 10, 2, sk.base);
          g.hline(ex, 11, 2, sk.shade);
        } else {
          g.rect(ex, 10, 2, 2, 'hair0');
          g.px(ex, 10, 'white3');
        }
        g.hline(ex - 1, 8, 3, 'hair1');
      }
      g.px(cx - 6, 12, sk.shade); g.px(cx + 5, 12, sk.shade);
      g.hline(cx - 1, 13, 2, 'mouth1');
      if (s.hair === 'shaggy' || s.hair === 'ponytail' || s.hair === 'long') {
        g.px(cx - 4, 12, 'pink1'); g.px(cx + 3, 12, 'pink1');
      }
    } else {
      var exS = cx + 2;
      if (blink) {
        g.hline(exS, 10, 2, sk.base);
        g.hline(exS, 11, 2, sk.shade);
      } else {
        g.rect(exS, 10, 2, 2, 'hair0');
        g.px(exS, 10, 'white3');
      }
      g.hline(exS - 1, 8, 3, 'hair1');
      g.px(cx + 5, 11, sk.shade);
      g.hline(cx + 2, 13, 2, 'mouth1');
    }
  }

  function drawWalk(key, d, frame) {
    var s = SPECS[key] || SPECS.classmate;
    var g = new Grid(32, 48);
    var cx = 16;
    /* AD-120／121：0–5 行走，6–9 待机（呼吸起／落／眨眼／回正） */
    var walking = frame < 6;
    var f = walking ? frame : 0;
    var side = d === 'left' || d === 'right';
    var bob = walking ? [0, 1, 0, 0, 1, 0][f] : (frame === 7 ? 1 : 0);

    var tw = s.tw - (side ? 3 : 0);
    var tx = cx - Math.floor(tw / 2);
    var sk = s.skin;

    /* ---- 腿与鞋（44–47 是接触带，不画图案） */
    var lift = walking ? [[0, 0], [0, 0], [1, 0], [0, 1], [0, 0], [0, 0]][f] : [0, 0];
    if (side) {
      var swingSide = walking ? [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]][f] : [0, 0];
      var legs = [
        { lx: cx - 3, sw: swingSide[0], col: s.pants1, shd: s.shoe0 },
        { lx: cx - 1, sw: swingSide[1], col: s.pants, shd: s.shoe }
      ];
      for (var li = 0; li < legs.length; li++) {
        var lg = legs[li];
        var lx = lg.lx + lg.sw;
        g.rect(lx, Y_LEG, 4, 12, lg.col);
        g.vline(lx + 3, Y_LEG, 12, s.pants0);
        g.rect(lx - 1, Y_SHOE - 1, 6, 3, lg.shd);
        g.hline(lx - 1, Y_SHOE + 2, 6, s.shoe0);
      }
    } else {
      var legW = s.tw < 16 ? 5 : 6;
      var legsF = [{ lx: cx - 1 - legW, lf: lift[0] }, { lx: cx + 1, lf: lift[1] }];
      for (var lj = 0; lj < legsF.length; lj++) {
        var lf2 = legsF[lj];
        g.rect(lf2.lx, Y_LEG - lf2.lf, legW, 12, s.pants);
        g.vline(lf2.lx + (lf2.lx > cx ? legW - 1 : 0), Y_LEG - lf2.lf, 12, s.pants1);
        g.hline(lf2.lx, Y_LEG, legW, s.pants1);
        g.rect(lf2.lx - 1, Y_SHOE - lf2.lf, legW + 1, 3, s.shoe);
        g.hline(lf2.lx - 1, Y_SHOE + 2 - lf2.lf, legW + 1, s.shoe0);
      }
    }

    /* ---- 躯干（18–30）：3 阶 + 下摆 1px 0 阶（AD-65） */
    var tTop = Y_TORSO - bob;
    var tH = Y_LEG - tTop;
    g.rect(tx, tTop, tw, tH, s.top2);
    g.vline(tx, tTop, tH, s.top3);
    g.vline(tx + tw - 1, tTop, tH, s.top1);
    g.hline(tx, tTop + tH - 1, tw, s.top0);
    if (s.build === 'round') {
      var bellyH = Math.max(1, tH - 6);
      g.rect(tx - 1, tTop + 6, tw + 2, bellyH, s.top2);
      g.vline(tx - 1, tTop + 6, bellyH, s.top3);
      g.vline(tx + tw, tTop + 6, bellyH, s.top1);
    }
    if (s.zip) g.rect(cx, tTop + 4, 1, tH - 6, s.zip);
    if (s.hair === 'shaggy') {                 /* 牛仔马甲 + 白 T 蓝星 */
      g.rect(tx, tTop, 3, tH, 'denim2');
      g.rect(tx + tw - 3, tTop, 3, tH, 'denim1');
      g.vline(tx + 2, tTop, tH, 'denim0');
      g.vline(tx + tw - 3, tTop, tH, 'denim3');
      g.rect(tx + 3, tTop, tw - 6, tH, 'white2');
      g.rect(cx - 1, tTop + 4, 2, 2, 'blue2');
    }
    if (s.hair === 'ponytail') {               /* 米白衬衫 + 卡其格纹背心裙 */
      g.rect(tx, tTop, tw, 3, 'white2');
      g.rect(tx, tTop + 3, tw, tH - 3, 'khaki2');
      for (var gi = 2; gi < tw; gi += 3) g.vline(tx + gi, tTop + 3, tH - 3, 'khaki1');
      g.rect(tx + 1, tTop, 2, 5, 'khaki1');
      g.rect(tx + tw - 3, tTop, 2, 5, 'khaki1');
    }
    if (s.apron) {
      g.rect(tx + 2, tTop + 3, tw - 4, tH - 3, 'white2');
      g.vline(tx + 2, tTop + 3, tH - 3, 'white0');
    }
    if (s.floral) {                            /* 碎花衬衫：小点，不铺满 */
      for (var fy = tTop + 3; fy < tTop + tH - 2; fy += 4) {
        for (var fx = tx + 2; fx < tx + tw - 1; fx += 4) g.px(fx, fy, 'pink0');
      }
    }
    if (s.vest) {                              /* 深蓝工装马甲：两侧各压一条 */
      g.rect(tx, tTop, 3, tH, 'navy1');
      g.rect(tx + tw - 3, tTop, 3, tH, 'navy1');
      g.vline(tx + 2, tTop, tH, 'navy0');
      g.vline(tx + tw - 3, tTop, tH, 'navy0');
    }

    /* ---- 手臂：袖比躯干暗一阶 + 内侧 1px 最深阶（L1 分离线） */
    var swing = walking ? [1, -1, 0, -1, 1, 0][f] : 0;
    if (side) {
      var axS = tx + tw - 1;
      g.rect(axS, tTop + 2 + swing, 3, 10, s.top1);
      g.vline(axS, tTop + 2 + swing, 10, s.top0);
      g.rect(axS, tTop + 12 + swing, 3, 3, sk.base);
      g.px(axS + 2, tTop + 5 + swing, 'white2');
    } else {
      var arms = [tx - 3, tx + tw];
      for (var ai = 0; ai < arms.length; ai++) {
        var ax2 = arms[ai];
        var dy = ai === 0 ? swing : -swing;
        g.rect(ax2, tTop + 1 + dy, 3, 10, ai === 0 ? s.top2 : s.top1);
        g.vline(ax2 + (ai === 0 ? 2 : 0), tTop + 1 + dy, 10, s.top0);
        g.rect(ax2, tTop + 11 + dy, 3, 3, sk.base);
        g.px(ax2, tTop + 13 + dy, sk.shade);
        g.px(ax2 + 1, tTop + 3 + dy, 'white2');   /* 袖侧单条 1px 白条 */
      }
      if (s.armband) {
        g.rect(tx + tw + 1, tTop + 4, 2, 3, 'red1');
        g.px(tx + tw + 1, tTop + 6, 'white2');
      }
    }

    /* ---- 领口 / 红领巾（小面积，避免变成红围兜） */
    if (s.hair === 'buzz') {
      g.rect(27, 33, 10, 2, s.skin.shade);
      g.hline(28, 35, 8, 'green1');
    }
    if (s.scarf) {
      g.rect(tx + 2, tTop, tw - 4, 1, 'white2');
      g.rect(tx + 3, tTop + 1, tw - 6, 1, 'red1');
      g.rect(cx - 1, tTop + 1, 2, 2, 'red1');
      g.px(cx - 1, tTop + 1, 'red2');
      g.rect(cx - 1, tTop + 3, 2, 2, 'red0');
      g.px(cx, tTop + 5, 'red0');
    } else {
      g.rect(cx - 2, tTop - 1, 4, 1, sk.shade);
      g.rect(cx - 2, tTop, 4, 1, s.hair === 'buzz' ? 'green1' : 'white2');
    }

    /* ---- 脖（16–17） */
    g.rect(cx - 2, Y_NECK, 4, 1, sk.shade);
    g.rect(cx - 1, Y_NECK, 2, 1, sk.base);

    /* ---- 头 */
    var hw = s.headW;
    var x0 = cx - Math.floor(hw / 2);
    face32(g, s, x0, hw, d, frame === 8);
    if (d === 'up') {
      var HC = hairColors(s);
      var back = [hw - 6, hw - 4, hw - 2, hw - 1, hw, hw, hw, hw, hw - 1, hw - 2, hw - 4, hw - 6];
      for (var bj = 0; bj < back.length; bj++) {
        var bw = back[bj];
        g.rect(cx - Math.floor(bw / 2), 1 + bj, bw, 1, HC.base);
      }
      g.hline(x0 + 3, 2, 5, HC.shade);
      g.px(x0 + 5, 3, HC.light);
      g.vline(x0, 5, 5, HC.shade);
      g.rect(x0 + 2, 13, hw - 4, 1, sk.shade);
      g.rect(x0 + 3, 14, hw - 6, 1, sk.base);
    } else {
      hair32(g, s, x0, hw, d);
    }

    return g.outline().canvas();
  }

  var SPRITE = {};

  function flipH(src) {
    var cv = newCanvas(src.width, src.height);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return cv;
  }

  var CH2_ROWS = { xiaolin: 0, zhouwei: 1, letianyang: 2, chenziang: 3, sufu: 4, jizhe: 5 };
  var CH2_PAL = {};

  function assetSheet(key) {
    return window.SceneAssets && SceneAssets.sheet ? SceneAssets.sheet(key) : null;
  }

  function cellCanvas(img, sx, sy) {
    var cv = newCanvas(32, 48);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, sx, sy, 32, 48, 0, 0, 32, 48);
    return cv;
  }

  /* AD-123：按整行统计颜色，取最常见的 10 色，其余就近合并，保证单人 ≤10 色 */
  function rowPalette(img, row) {
    if (CH2_PAL[row]) return CH2_PAL[row];
    var cv = newCanvas(384, 48);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, row * 48, 384, 48, 0, 0, 384, 48);
    var data = g.getImageData(0, 0, 384, 48).data;
    var count = {}, order = [];
    for (var i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      var k = data[i] + ',' + data[i + 1] + ',' + data[i + 2];
      if (!count[k]) { count[k] = 0; order.push(k); }
      count[k]++;
    }
    order.sort(function (a, b) { return count[b] - count[a]; });
    var pal = order.slice(0, 10).map(function (k) {
      var p = k.split(',');
      return [parseInt(p[0], 10), parseInt(p[1], 10), parseInt(p[2], 10)];
    });
    CH2_PAL[row] = pal;
    return pal;
  }

  function quantize(cv, pal) {
    var g = cv.getContext('2d');
    var img = g.getImageData(0, 0, 32, 48);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      var best = null, bd = 1 << 30;
      for (var j = 0; j < pal.length; j++) {
        var dr = d[i] - pal[j][0], dg = d[i + 1] - pal[j][1], db = d[i + 2] - pal[j][2];
        var dd = dr * dr + dg * dg + db * db;
        if (dd < bd) { bd = dd; best = pal[j]; }
      }
      if (best) { d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  function topPalette(cvs, n) {
    var count = {}, order = [];
    for (var c = 0; c < cvs.length; c++) {
      var im = cvs[c].getContext('2d').getImageData(0, 0, 32, 48).data;
      for (var i = 0; i < im.length; i += 4) {
        if (!im[i + 3]) continue;
        var k = im[i] + ',' + im[i + 1] + ',' + im[i + 2];
        if (!count[k]) { count[k] = 0; order.push(k); }
        count[k]++;
      }
    }
    order.sort(function (a, b) { return count[b] - count[a]; });
    return order.slice(0, n).map(function (k) {
      var p = k.split(',');
      return [parseInt(p[0], 10), parseInt(p[1], 10), parseInt(p[2], 10)];
    });
  }

  var KEY_PAL = {};
  function keyPalette(key) {
    if (KEY_PAL[key]) return KEY_PAL[key];
    var cvs = ['down', 'up', 'right'].map(function (d) { return innerLight(drawWalk(key, d, 0)); });
    KEY_PAL[key] = topPalette(cvs, 10);
    return KEY_PAL[key];
  }

  /* AD-120：3 帧源图扩成 6 帧；后 3 帧只镜像腿脚区，形成另一条腿在前的半周期 */
  function mirrorLegs(src) {
    var cv = newCanvas(32, 48);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0);
    g.save();
    g.translate(32, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 31, 32, 17, 0, 31, 32, 17);
    g.restore();
    return cv;
  }

  function breathDown(src) {
    var cv = newCanvas(32, 48);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, 32, 44, 0, 1, 32, 44);
    g.drawImage(src, 0, 44, 32, 4, 0, 44, 32, 4);
    return cv;
  }

  /* AD-121：只盖眼部 2×2，不动身体；下向两只眼，侧向单眼，背向不处理 */
  function blink(src, dir) {
    var cv = newCanvas(32, 48);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0);
    var base = g.getImageData(16, 14, 1, 1).data;
    var lid = 'rgb(' + Math.round(base[0] * 0.86) + ',' + Math.round(base[1] * 0.86) + ',' + Math.round(base[2] * 0.86) + ')';
    g.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')';
    g.fillRect(dir === 'down' ? 12 : 18, 8, 2, 1);
    if (dir === 'down') g.fillRect(18, 8, 2, 1);
    g.fillStyle = lid;
    g.fillRect(dir === 'down' ? 12 : 18, 9, 2, 1);
    if (dir === 'down') g.fillRect(18, 9, 2, 1);
    return cv;
  }

  function ch2Sprite(key, dir, frame) {
    var img = assetSheet('walk');
    if (!img) return null;
    var row = CH2_ROWS[key];
    if (row === undefined) return null;
    var dd = dir === 'up' ? 1 : (dir === 'right' ? 2 : 0);
    var idx = frame % 3;
    var cv;
    if (frame < 6) {
      cv = cellCanvas(img, (dd * 3 + idx) * 32, row * 48);
      if (frame >= 3) cv = mirrorLegs(cv);
    } else {
      cv = cellCanvas(img, dd * 3 * 32, row * 48);
      if (frame === 7) cv = breathDown(cv);
      else if (frame === 8) cv = blink(cv, dir);
    }
    return quantize(cv, rowPalette(img, row));
  }

  /* 方洛样张：10 列 = 6 走 + 4 待机，4 行 = 下／上／右／左 */
  var FANG_PAL = null;
  function fangluoPalette(img) {
    if (FANG_PAL) return FANG_PAL;
    var cvs = [0, 1, 2, 3].map(function (row) { return cellCanvas(img, 0, row * 48); });
    FANG_PAL = topPalette(cvs, 10);
    return FANG_PAL;
  }

  function fangluoSprite(dir, frame) {
    var img = assetSheet('fangluo');
    if (!img) return null;
    var row = dir === 'up' ? 1 : (dir === 'right' ? 2 : 0);
    return quantize(cellCanvas(img, frame * 32, row * 48), fangluoPalette(img));
  }

  var PALETTE = null;
  function paletteList() {
    if (PALETTE) return PALETTE;
    PALETTE = Object.keys(C).map(function (k) { return { v: rgb(k), k: k }; });
    return PALETTE;
  }

  /* AD-122：外描边保留，在头肩与外侧手臂的内侧加 1px 亮边（同板 3 阶，不新增颜色） */
  function innerLight(cv) {
    var g = cv.getContext('2d');
    var img = g.getImageData(0, 0, 32, 48);
    var d = img.data;
    var pal = paletteList();

    function lighter(x, y) {
      var i = (y * 32 + x) * 4;
      if (!d[i + 3]) return;
      var tr = d[i] * 0.78 + 255 * 0.22;
      var tg = d[i + 1] * 0.78 + 255 * 0.22;
      var tb = d[i + 2] * 0.78 + 255 * 0.22;
      var best = null, bd = 1 << 30;
      for (var j = 0; j < pal.length; j++) {
        var v = pal[j].v;
        var dd = (tr - v[0]) * (tr - v[0]) + (tg - v[1]) * (tg - v[1]) + (tb - v[2]) * (tb - v[2]);
        if (dd < bd) { bd = dd; best = v; }
      }
      if (!best) return;
      if (best[0] + best[1] + best[2] < d[i] + d[i + 1] + d[i + 2] + 18) return;
      d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2];
    }

    var x, y;
    for (x = 0; x < 32; x++) {
      for (y = 0; y < 20; y++) {
        if (d[(y * 32 + x) * 4 + 3]) {
          if (y + 1 < 20) lighter(x, y + 1);
          break;
        }
      }
    }
    for (y = 18; y < 31; y++) {
      var minx = -1, maxx = -1;
      for (x = 0; x < 32; x++) {
        if (d[(y * 32 + x) * 4 + 3]) { if (minx < 0) minx = x; maxx = x; }
      }
      if (minx >= 0) { lighter(minx + 1, y); lighter(maxx - 1, y); }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  /* 19.1：11 人各 320×192，10 列 = 6 走 + 4 待机，4 行 = 下／上／右／左 */
  /* 21.8：通用冬季外套叠层只给次要角色，主角色用整套冬装行走图（sceneassets 的 WINTER_CHAR） */
  var COAT_FOR = { wang: 'navy', classmate: 'green', zhouwei: 'stone', letianyang: 'stone' };

  function charSheetSprite(key, dir, frame) {
    var img = window.SceneAssets && SceneAssets.char ? SceneAssets.char(key) : null;
    if (!img) return null;
    var row = dir === 'up' ? 1 : (dir === 'right' ? 2 : (dir === 'left' ? 3 : 0));
    var cv = cellCanvas(img, frame * 32, row * 48);
    if (cv && COAT_FOR[key] && SceneAssets.winterMode && SceneAssets.winterMode() && SceneAssets.coat) {
      var coat = SceneAssets.coat(COAT_FOR[key]);
      if (coat) {
        var g = cv.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(coat, frame * 32, row * 48, 32, 48, 0, 0, 32, 48);
      }
    }
    return cv;
  }

  function sprite(key, dir, frame) {
    var wm = (window.SceneAssets && SceneAssets.winterMode && SceneAssets.winterMode()) ? 'w' : 'a';
    var id = key + '|' + dir + '|' + frame + '|' + wm;
    if (SPRITE[id]) return SPRITE[id];
    var cv = charSheetSprite(key, dir, frame);
    if (!cv && key === 'fangluo') {
      cv = fangluoSprite(dir === 'left' ? 'right' : dir, frame);
      if (cv && dir === 'left') cv = flipH(cv);
    }
    if (!cv && CH2_ROWS[key] !== undefined) {
      cv = ch2Sprite(key, dir === 'left' ? 'right' : dir, frame);
      if (cv && dir === 'left') cv = flipH(cv);
    }
    if (!cv) {
      cv = dir === 'left' ? flipH(sprite(key, 'right', frame))
        : quantize(innerLight(drawWalk(key, dir, frame)), keyPalette(key));
    }
    SPRITE[id] = cv;
    return cv;
  }

  /* ---------------- 64×64 表情胸像（AD-68…AD-70） ---------------- */

  var FACE_Y = 8;
  var FACE_W = [12, 18, 24, 29, 33, 36, 38, 39, 40, 40, 40, 40, 40, 40, 40,
    40, 39, 38, 37, 35, 33, 30, 26, 20, 14];
  var FACE_SCALE = { zhangwei: 1.07, chuhanya: 0.95, wenshuyao: 0.97 };

  var EYE_OPEN = ['.kkkkk.', 'kwwkkkk', 'kwwkkkk', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '..sss..'];
  var EYE_SMILE = ['..kkk..', '.k...k.', 'k.....k', '.......', '.......', '..kkk..', '..sss..'];
  var EYE_CRY = ['.kkkkk.', 'kwwkkkk', 'kwkkkkk', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '..sss..'];
  var EYE_MAP = { k: 'hair0', w: 'white3', s: 'skin0' };

  function bustFace(g, s, key) {
    var sk = s.skin;
    var k = FACE_SCALE[key] || 1;
    for (var j = 0; j < FACE_W.length; j++) {
      var w = Math.round(FACE_W[j] * k);
      var y = FACE_Y + j;
      g.rect(32 - Math.floor(w / 2), y, w, 1, sk.base);
      g.rect(32 - Math.floor(w / 2), y, 3, 1, sk.light);
      g.rect(32 + Math.floor(w / 2) - 3, y, 3, 1, sk.shade);
    }
    g.hline(26, 32, 12, sk.shade);
    g.rect(10, 20, 3, 8, sk.base);
    g.rect(51, 20, 3, 8, sk.base);
    g.vline(10, 20, 8, sk.shade);
    g.vline(53, 20, 8, sk.shade);
  }

  function bustEyes(g, s, mood) {
    var sk = s.skin;
    var eye = mood === 'smile' ? EYE_SMILE : (mood === 'cry' ? EYE_CRY : EYE_OPEN);
    var m = { k: EYE_MAP.k, w: EYE_MAP.w, s: sk.shade };
    var xs = [19, 39];
    for (var i = 0; i < xs.length; i++) {
      paintRows(g, eye, xs[i], 16, m);
      if (mood === 'cry') {
        g.rect(xs[i] + 3, 23, 1, 4, 'ice1');
        g.px(xs[i] + 2, 24, 'ice1');
      }
    }
    if (mood === 'angry') {
      paintRows(g, ['.bbbbb.', 'bb.....'], 19, 12, { b: 'hair1' });
      paintRows(g, ['.bbbbb.', '.....bb'], 39, 12, { b: 'hair1' });
    } else if (mood === 'cry') {
      paintRows(g, ['bb.....', '.bbbbb.'], 19, 12, { b: 'hair1' });
      paintRows(g, ['.....bb', '.bbbbb.'], 39, 12, { b: 'hair1' });
    } else {
      paintRows(g, ['.bbbbb.'], 19, 13, { b: 'hair1' });
      paintRows(g, ['.bbbbb.'], 39, 13, { b: 'hair1' });
    }
  }

  function bustMouth(g, s, mood) {
    var mm = { m: 'mouth1', M: 'mouth0' };
    if (mood === 'smile') {
      /* 苏小晴露一颗虎牙 */
      paintRows(g, ['m.....m', '.mmmmm.'], 28, 27, mm);
      if (s.skin === SKIN_TAN) g.px(34, 27, 'white3');
    } else if (mood === 'angry') {
      paintRows(g, ['.MMMMM.'], 28, 28, mm);
    } else if (mood === 'cry') {
      paintRows(g, ['..mmm..', '.MMMMM.', '.MMMMM.'], 28, 26, mm);
    } else {
      paintRows(g, ['..mmm..'], 28, 27, mm);
    }
  }

  function bustBody(g, s) {
    var widths = [34, 42, 50, 56, 60];
    for (var j = 0; j < widths.length; j++) {
      g.rect(32 - Math.floor(widths[j] / 2), 34 + j, widths[j], 1, s.top2);
    }
    g.rect(2, 39, 60, 25, s.top2);
    g.rect(2, 39, 2, 25, s.top3);
    g.rect(60, 39, 2, 25, s.top1);
    g.hline(2, 63, 60, s.top1);
    if (s.hair === 'shaggy') {
      g.rect(2, 39, 12, 25, 'denim2');
      g.rect(50, 39, 12, 25, 'denim1');
      g.vline(13, 39, 25, 'denim0');
      g.vline(50, 39, 25, 'denim3');
      g.rect(14, 38, 36, 26, 'white2');
      g.rect(28, 44, 7, 6, 'blue2');
      g.rect(30, 42, 3, 1, 'blue2');
    }
    if (s.hair === 'ponytail') {
      g.rect(10, 34, 44, 7, 'white2');
      g.rect(12, 41, 40, 23, 'khaki2');
      for (var x = 14; x < 50; x += 5) g.vline(x, 41, 23, 'khaki1');
      g.hline(12, 46, 40, 'khaki1');
      g.rect(15, 34, 5, 7, 'khaki1');
      g.rect(44, 34, 5, 7, 'khaki1');
    }
    if (s.apron) {
      g.rect(16, 39, 32, 25, 'white2');
      g.vline(16, 39, 25, 'white0');
      g.rect(27, 39, 10, 4, 'white1');
    }
    if (s.floral) {
      for (var fy2 = 42; fy2 < 62; fy2 += 5) {
        for (var fx2 = 8; fx2 < 56; fx2 += 6) g.px(fx2, fy2, 'pink0');
      }
    }
    if (s.vest) {
      g.rect(2, 39, 10, 25, 'navy1');
      g.rect(52, 39, 10, 25, 'navy1');
      g.vline(11, 39, 25, 'navy0');
      g.vline(52, 39, 25, 'navy0');
    }
    if (s.armband) {
      g.rect(52, 44, 8, 4, 'red1');
      g.hline(52, 45, 8, 'white2');
    }
  }

  function bustHair(g, s, mood) {
    var h = s.hair;
    var HC = hairColors(s);
    var HB = HC.base, H2 = HC.shade, H3 = HC.light;
    var domeMap = {
      fluffy: [18, 26, 34, 40, 44, 46, 46, 46, 46, 46],
      buzz: [18, 26, 34, 40, 44, 46, 46, 46],
      shaggy: [18, 26, 34, 42, 46, 48, 48, 48, 48],
      ponytail: [18, 26, 34, 40, 44, 46, 46, 46, 46],
      long: [18, 26, 34, 40, 44, 46, 46, 46, 46],
      short: [18, 26, 34, 40, 44, 46, 46, 46],
      bald: [18, 26, 32, 36, 38, 38],
      gray: [18, 26, 34, 40, 44, 46, 46, 46, 46],
      bun: [18, 26, 34, 40, 44, 46, 46, 46, 46],
      bob: [18, 26, 34, 42, 46, 48, 48, 48, 48]
    };
    var dome = domeMap[h] || domeMap.short;
    var top = (h === 'buzz' || h === 'bald') ? 2 : 0;
    for (var j = 0; j < dome.length; j++) {
      g.rect(32 - Math.floor(dome[j] / 2), top + j, dome[j], 1, HB);
    }
    /* 左上高光：两段阶梯，落在发顶而不是横贯一条线 */
    g.hline(21, top + 4, 13, H2);
    g.hline(24, top + 5, 8, H3);
    g.hline(17, top + 2, 6, H2);
    g.px(16, top + 3, H3);
    g.vline(32 - Math.floor(dome[3] / 2), top + 3, 7, H2);

    if (h === 'fluffy') {
      var sides = [[13, -1], [47, 1]];
      for (var i = 0; i < sides.length; i++) {
        var sx = sides[i][0], sgn = sides[i][1];
        g.rect(sx, 8, 3, 8, HB);
        g.px(sx + (sgn < 0 ? 2 : 0), 16, HB);
      }
      g.rect(6, 4, 3, 5, HB); g.px(5, 3, HB);
      g.rect(55, 5, 3, 6, HB); g.px(58, 7, HB);
      g.rect(13, 9, 10, 3, HB);
      g.rect(22, 9, 9, 2, H2);
      g.rect(29, 9, 11, 4, HB);
      g.rect(16, 12, 3, 2, HB);
      g.rect(34, 13, 3, 2, HB);
      g.px(26, 11, HB); g.px(28, 10, H2);
    } else if (h === 'buzz') {
      g.rect(11, 9, 3, 7, HB); g.rect(50, 9, 3, 7, HB);
      g.hline(19, top + 4, 15, H2);
      g.hline(23, top + 5, 9, H3);
    } else if (h === 'shaggy') {
      var sh = [[9, -1], [50, 1]];
      for (var si = 0; si < sh.length; si++) {
        var hx2 = sh[si][0], sg = sh[si][1];
        g.rect(hx2, 8, 4, 14, HB);
        g.vline(hx2 + (sg < 0 ? 3 : 0), 8, 14, H2);
        g.rect(hx2 + (sg < 0 ? -1 : 1), 21, 5, 4, HB);
        g.px(hx2 + (sg < 0 ? -2 : 2), 24, HB);
      }
      g.rect(13, 9, 11, 3, HB);
      g.rect(23, 9, 9, 2, H2);
      g.rect(31, 9, 10, 4, HB);
      g.rect(17, 12, 3, 2, HB);
      g.rect(36, 13, 3, 2, HB);
    } else if (h === 'ponytail') {
      g.rect(12, 8, 3, 9, HB); g.rect(49, 8, 3, 9, HB);
      g.rect(14, 9, 10, 3, HB);
      g.rect(23, 9, 9, 2, H2);
      g.rect(30, 9, 10, 3, HB);
      /* 低马尾垂到肩前，末端收尖 */
      g.rect(50, 12, 5, 26, HB);
      g.rect(51, 24, 4, 12, H2);
      g.rect(50, 36, 4, 3, HB);
      g.px(53, 39, 'hair0');
      g.rect(41, 5, 4, 3, 'pink1');
      g.px(43, 4, 'pink1'); g.px(40, 7, 'pink0'); g.px(45, 7, 'pink0');
    } else if (h === 'long') {
      var lg = [[8, -1], [51, 1]];
      for (var gi2 = 0; gi2 < lg.length; gi2++) {
        var lx2 = lg[gi2][0], lsg = lg[gi2][1];
        g.rect(lx2, 8, 4, 32, HB);
        g.vline(lx2 + (lsg < 0 ? 3 : 0), 8, 32, H2);
        g.rect(lx2 + (lsg < 0 ? 1 : 0), 38, 3, 2, H2);
      }
      g.rect(13, 9, 11, 3, HB);
      g.rect(24, 9, 8, 2, H2);
      g.rect(32, 9, 10, 3, HB);
      if (s.ribbon !== false) {
        g.rect(39, 5, 6, 3, 'ice1');
        g.px(41, 8, 'ice0'); g.px(37, 8, 'ice1');
      }
    } else if (h === 'short') {
      g.rect(12, 8, 3, 7, HB); g.rect(49, 8, 3, 7, HB);
      g.rect(14, 9, 10, 3, HB);
      g.rect(24, 9, 10, 2, H2);
      g.rect(32, 9, 8, 3, HB);
      g.rect(10, 13, 3, 3, HB); g.rect(51, 13, 3, 3, HB);
    } else if (h === 'bald') {
      g.rect(11, 10, 2, 8, HB); g.rect(51, 10, 2, 8, HB);
      g.rect(9, 14, 3, 6, HB); g.rect(52, 14, 3, 6, HB);
      g.hline(20, 7, 12, H3);
      g.px(24, 6, H3);
    } else if (h === 'gray') {
      g.rect(12, 8, 3, 9, HB); g.rect(49, 8, 3, 9, HB);
      g.rect(14, 9, 10, 3, HB);
      g.rect(24, 9, 9, 2, H2);
      g.rect(32, 9, 8, 3, HB);
      g.rect(11, 15, 3, 5, HB); g.rect(50, 15, 3, 5, HB);
    } else if (h === 'bun') {
      g.rect(12, 8, 3, 8, HB); g.rect(49, 8, 3, 8, HB);
      g.rect(14, 9, 10, 3, HB);
      g.rect(24, 9, 9, 2, H2);
      g.rect(32, 9, 8, 3, HB);
      /* 脑后发髻 */
      g.rect(28, 0, 8, 5, HB);
      g.rect(29, 1, 5, 3, H2);
      g.px(31, 2, H3);
    } else if (h === 'bob') {
      g.rect(9, 8, 4, 16, HB);
      g.rect(51, 8, 4, 16, HB);
      g.vline(12, 8, 16, H2);
      g.vline(51, 8, 16, H2);
      g.rect(13, 9, 11, 3, HB);
      g.rect(23, 9, 9, 2, H2);
      g.rect(31, 9, 10, 4, HB);
      g.px(41, 12, 'pink1');
    }
  }

  function drawBust(key, mood) {
    var s = SPECS[key] || SPECS.classmate;
    var g = new Grid(64, 64);
    var sk = s.skin;
    bustBody(g, s);
    g.rect(27, 28, 10, 8, sk.shade);
    g.rect(29, 29, 6, 6, sk.base);
    bustFace(g, s, key);
    bustEyes(g, s, mood);
    bustMouth(g, s, mood);
    g.px(31, 24, sk.shade); g.px(32, 24, sk.shade);
    g.px(31, 25, sk.light);
    if (key === 'suxiaoqing' || key === 'chuhanya' || key === 'wenshuyao' || mood === 'smile') {
      g.hline(17, 25, 4, 'pink1');
      g.hline(43, 25, 4, 'pink1');
    }
    if (mood === 'angry') {
      g.hline(16, 24, 5, 'red3');
      g.hline(43, 24, 5, 'red3');
    }
    bustHair(g, s, mood);
    if (s.hair === 'buzz') {
      g.rect(27, 33, 10, 2, sk.shade);
      g.hline(28, 35, 8, 'green1');
    }
    if (s.scarf) {
      g.rect(20, 31, 24, 2, 'white2');
      g.rect(26, 33, 12, 1, 'white2');
      g.rect(29, 33, 6, 2, 'red1');
      g.hline(23, 33, 4, 'red1'); g.hline(37, 33, 4, 'red1');
      g.rect(28, 34, 8, 5, 'red1');
      g.rect(28, 34, 3, 5, 'red2');
      g.rect(28, 39, 6, 5, 'red0');
      g.px(34, 39, 'red1'); g.px(34, 42, 'red1');
    }
    if (s.glasses) {
      /* 金丝边眼镜：两圈 1px 方框 + 鼻梁 */
      g.rect(17, 14, 11, 1, 'metal2');
      g.rect(17, 21, 11, 1, 'metal2');
      g.rect(17, 14, 1, 8, 'metal2');
      g.rect(27, 14, 1, 8, 'metal2');
      g.rect(37, 14, 11, 1, 'metal2');
      g.rect(37, 21, 11, 1, 'metal2');
      g.rect(37, 14, 1, 8, 'metal2');
      g.rect(47, 14, 1, 8, 'metal2');
      g.hline(28, 17, 9, 'metal2');
    }
    return g.outline().canvas();
  }

  var BUSTS = {};
  var BUST_ROWS = { xiaolin: 0, zhouwei: 1, letianyang: 2, chenziang: 3, sufu: 4 };
  /* 第三章胸像图集（ART_DIRECTION 20.4）：5 列 × 4 行，出图 key pe／doc 对应游戏 key tiyu／xiaoyi */
  var BUST3_ROWS = { liuhuaijin: 0, wangyi: 1, tiyu: 2, xiaoyi: 3, zhaofeiyang: 4 };
  var BUST_MOODS = { calm: 0, smile: 1, angry: 2, cry: 3 };
  /* 第四章冬季胸像（ART_DIRECTION 21.7）：5 列人物 × 4 行表情 */
  var BUST4_COLS = { fangluo: 0, chuhanya: 1, suxiaoqing: 2, wenshuyao: 3, zhangwei: 4 };

  function bustSprite(key, mood) {
    var row = -1, col = -1, img;
    var m = BUST_MOODS[mood] === undefined ? 0 : BUST_MOODS[mood];
    var winter = window.SceneAssets && SceneAssets.winterMode && SceneAssets.winterMode();
    if (winter && BUST4_COLS[key] !== undefined) {
      img = assetSheet('bust4');
      row = m;
      col = BUST4_COLS[key];
    } else if (BUST_ROWS[key] !== undefined) {
      /* 第二章图集：4 列表情 × 5 行人物 */
      img = assetSheet('bust');
      row = BUST_ROWS[key];
      col = m;
    } else if (BUST3_ROWS[key] !== undefined) {
      /* 第三章图集：5 列人物 × 4 行表情（ART_DIRECTION 20.4） */
      img = assetSheet('bust3');
      row = m;
      col = BUST3_ROWS[key];
    }
    if (!img || row < 0) return null;
    var cv = newCanvas(64, 64);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
    return cv;
  }

  function bust(key, mood) {
    var wm = (window.SceneAssets && SceneAssets.winterMode && SceneAssets.winterMode()) ? 'w' : 'a';
    var id = key + '|' + (mood || 'calm') + '|' + wm;
    if (!BUSTS[id]) BUSTS[id] = bustSprite(key, mood || 'calm') || drawBust(key, mood || 'calm');
    return BUSTS[id];
  }

  /* ---------------- 道具（脚点为锚，底部中心对齐） ---------------- */

  /* 17.5：15 件 48×48 等格；按用途缩到 16–34px 再入包 */
  var PROP_SHEET = {
    report: [0, 26, 20], notebook: [1, 24, 18], mug: [2, 14, 12], helmet: [3, 20, 16],
    melon: [4, 24, 18], watermelon: [5, 26, 16], newspaper: [6, 26, 14], note: [7, 16, 12],
    redlist: [8, 34, 24], papers: [9, 24, 18], number: [10, 16, 12], trash: [11, 18, 26],
    duty: [12, 26, 20], seatmap: [13, 20, 14], camera: [14, 18, 14]
  };

  function propSprite(id) {
    var img = assetSheet('prop'), spec = PROP_SHEET[id];
    if (spec && img) {
      var idx = spec[0], w = spec[1], h = spec[2];
      var cv = newCanvas(w + 8, h + 8);
      var g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(img, (idx % 4) * 48, Math.floor(idx / 4) * 48, 48, 48, 4, 4, w, h);
      return cv;
    }
    /* 第三章图集：格内已是 5.3 的原生尺寸，按 1:1 取格；锚点仍是格底中点 (24,44) */
    img = assetSheet('prop3');
    var idx3 = PROP3_SHEET[id];
    if (idx3 === undefined || !img) {
      var cv4 = prop4Sprite(id);
      if (cv4) return cv4;
      return null;
    }
    var cv3 = newCanvas(56, 48);
    var g3 = cv3.getContext('2d');
    g3.imageSmoothingEnabled = false;
    g3.drawImage(img, (idx3 % 5) * 48, Math.floor(idx3 / 5) * 48, 48, 48, 4, 0, 48, 48);
    return cv3;
  }

  /* 第四章 18 格道具与贴件（ART_DIRECTION 21.4）：5 列 × 4 行、96×48 等格，
     每格按包围盒水平居中、底边对齐 y=44。这里按 alpha 包围盒裁一次再入包，
     锚点仍是「底边中点」，小件不会带上整格的空白。 */
  var PROP4_SHEET = {
    pencilbox: 0, envelope: 1, candybottle: 2, sweetpotato: 5, newsp: 6, mitten: 7,
    board48: 8, stamp: 9, award: 11, homework: 12, answerpage: 13, gum: 14, snowball: 15
  };

  function prop4Sprite(id) {
    var idx = PROP4_SHEET[id];
    var img = assetSheet('prop4');
    if (idx === undefined || !img) return null;
    var cell = newCanvas(96, 48);
    var cg = cell.getContext('2d');
    cg.imageSmoothingEnabled = false;
    cg.drawImage(img, (idx % 5) * 96, Math.floor(idx / 5) * 48, 96, 48, 0, 0, 96, 48);
    var data = cg.getImageData(0, 0, 96, 48).data;
    var minx = 96, maxx = -1, miny = 48, maxy = -1;
    for (var y = 0; y < 48; y++) {
      for (var x = 0; x < 96; x++) {
        if (data[(y * 96 + x) * 4 + 3]) {
          if (x < minx) minx = x;
          if (x > maxx) maxx = x;
          if (y < miny) miny = y;
          if (y > maxy) maxy = y;
        }
      }
    }
    if (maxx < 0) return null;
    var w = maxx - minx + 1;
    var h = maxy - miny + 1;
    var cv = newCanvas(w + 8, h + 8);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(cell, minx, miny, w, h, 4, 4, w, h);
    return cv;
  }

  /* 第三章 19 格道具图集（ART_DIRECTION 20.4）：5 列 × 4 行，锚点是格底中点；
     16 件新增落成 19 格（水煮蛋／蛋壳、两块钱／一块五、纱布／棉签分格）。 */
  var PROP3_SHEET = {
    egg: 0, eggshell: 1, signup: 2, bao: 3, wrist: 4, shoes: 5, tissue: 6, money: 7,
    money15: 8, soymilk: 9, stopwatch: 10, flag: 11, iodine: 12, gauze: 13, cotton: 14,
    cheerpaper: 15, plum: 16, baton: 17, rope: 18
  };

  /* 第三章道具（CHAPTER3_DESIGN 5.3）：已接入 ART_DIRECTION 20.4 的 19 格图集
     （见 PROP3_SHEET）；未出图的场景件（记分牌、病床、主席台等）仍用下面的程序化占位。 */
  var NEW_PROP = {
    signup:      { w: 18, h: 14, s: 'paper', a: 'white2', b: 'sys2' },
    backwindow:  { w: 40, h: 44, s: 'window', a: 'glass0', b: 'wood2' },
    egg:         { w: 12, h: 10, s: 'dome', a: 'white2', b: 'white3' },
    bao:         { w: 16, h: 10, s: 'dome', a: 'white1', b: 'white3' },
    wrist:       { w: 12, h: 6, s: 'band', a: 'blue1', b: 'blue3' },
    shoes:       { w: 18, h: 12, s: 'shoe', a: 'blue2', b: 'white1' },
    tissue:      { w: 10, h: 8, s: 'paper', a: 'white3', b: 'white1' },
    money:       { w: 14, h: 6, s: 'paper', a: 'green3', b: 'green1' },
    soymilk:     { w: 10, h: 16, s: 'bag', a: 'white1', b: 'white3' },
    stopwatch:   { w: 10, h: 12, s: 'watch', a: 'metal1', b: 'white2' },
    flag:        { w: 14, h: 12, s: 'flag', a: 'red2', b: 'wood2' },
    iodine:      { w: 8, h: 14, s: 'bottle', a: 'brick1', b: 'white2' },
    gauze:       { w: 14, h: 8, s: 'paper', a: 'white3', b: 'white0' },
    cheerpaper:  { w: 16, h: 14, s: 'paper', a: 'white1', b: 'red2' },
    plum:        { w: 8, h: 8, s: 'dome', a: 'dusk0', b: 'dusk2' },
    baton:       { w: 18, h: 4, s: 'stick', a: 'wood3', b: 'gold2' },
    rope:        { w: 48, h: 6, s: 'rope', a: 'khaki1', b: 'red2' },
    scoreboard:  { w: 34, h: 22, s: 'board', a: 'board1', b: 'chalk1' },
    rostrum:     { w: 44, h: 22, s: 'rostrum', a: 'wood3', b: 'red1' },
    startline:   { w: 22, h: 4, s: 'stick', a: 'white2', b: 'white0' },
    camp:        { w: 48, h: 30, s: 'tent', a: 'blue2', b: 'white2' },
    bench3:      { w: 44, h: 14, s: 'bench', a: 'wood3', b: 'wood1' },
    cabinet:     { w: 40, h: 44, s: 'cabinet', a: 'white2', b: 'glass0' },
    tray:        { w: 18, h: 8, s: 'tray', a: 'white3', b: 'metal1' },
    sickbed:     { w: 56, h: 18, s: 'bed', a: 'white2', b: 'sys2' },
    gatepost:    { w: 16, h: 44, s: 'post', a: 'brick2', b: 'brick0' },
    fenceparent: { w: 16, h: 30, s: 'post', a: 'metal1', b: 'metal0' },
    willow:      { w: 40, h: 62, s: 'tree', a: 'green1', b: 'wood1' },
    slope:       { w: 60, h: 10, s: 'slope', a: 'green2', b: 'green0' },
    railing:     { w: 48, h: 14, s: 'fence', a: 'metal1', b: 'metal2' },
    stall:       { w: 44, h: 30, s: 'stall', a: 'wood3', b: 'white2' },
    records:     { w: 16, h: 10, s: 'paper', a: 'white1', b: 'sys0' },
    /* 第四章道具（CHAPTER4_DESIGN 5.3）：先用程序化占位，出图后按 id 接图集 */
    frostwindow: { w: 40, h: 44, s: 'window', a: 'glass0', b: 'wood2' },
    pianostand:  { w: 22, h: 30, s: 'post', a: 'wood3', b: 'wood1' },
    radiator:    { w: 28, h: 16, s: 'fence', a: 'white2', b: 'metal1' },
    wisteria:    { w: 40, h: 50, s: 'tree', a: 'khaki2', b: 'wood1' },
    wall:        { w: 44, h: 34, s: 'post', a: 'brick2', b: 'brick0' },
    envelope:    { w: 14, h: 10, s: 'paper', a: 'white1', b: 'brick1' },
    pencilbox:   { w: 18, h: 8, s: 'band', a: 'blue2', b: 'gold2' },
    candybottle: { w: 10, h: 18, s: 'bottle', a: 'gold2', b: 'wood3' },
    sweetpotato: { w: 14, h: 8, s: 'dome', a: 'khaki1', b: 'brick1' },
    newsp:       { w: 18, h: 8, s: 'paper', a: 'white0', b: 'sys1' },
    mitten:      { w: 10, h: 10, s: 'dome', a: 'red1', b: 'red0' },
    board48:     { w: 72, h: 44, s: 'board', a: 'board1', b: 'chalk1' },
    stamp:       { w: 8, h: 10, s: 'band', a: 'wood3', b: 'red1' },
    award:       { w: 16, h: 12, s: 'paper', a: 'red1', b: 'gold3' },
    homework:    { w: 16, h: 12, s: 'paper', a: 'white1', b: 'blue1' },
    answerpage:  { w: 10, h: 14, s: 'paper', a: 'white2', b: 'sys1' },
    gum:         { w: 6, h: 6, s: 'dome', a: 'pink1', b: 'pink0' },
    snowball:    { w: 8, h: 8, s: 'dome', a: 'white3', b: 'white1' },
    piggy:       { w: 12, h: 12, s: 'dome', a: 'pink1', b: 'brick1' }
  };

  function newProp(id) {
    var d = NEW_PROP[id];
    var W = d.w;
    var H = d.h;
    var cv = newCanvas(W + 8, H + 8);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(4 + W / 2, H + 4);
    var a = C[d.a] || C.sys1;
    var b = C[d.b] || C.ink;
    function r(x, y, w, h, c) { rect(g, x, y, w, h, c); }

    if (d.s === 'paper') {
      r(-W / 2, -H, W, H, a);
      r(-W / 2, -H, W, 1, b);
      r(-W / 2 + 2, -H + 3, W - 4, 1, b);
      r(-W / 2 + 2, -H + 6, W - 7, 1, b);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'dome') {
      var rows = Math.max(3, H);
      for (var i = 0; i < rows; i++) {
        var wdt = Math.round(W * Math.sqrt((i + 1) / rows));
        r(-wdt / 2, -H + i, wdt, 1, i < 2 ? b : a);
      }
      r(-W / 2 + 1, -1, W - 2, 1, C.ink);
    } else if (d.s === 'band') {
      r(-W / 2, -H, W, H, a);
      r(-W / 2, -H, W, 1, b);
      r(-W / 2, -2, W, 1, C.ink);
      for (var bx = -W / 2 + 2; bx < W / 2 - 1; bx += 3) r(bx, -H + 2, 1, H - 3, b);
    } else if (d.s === 'shoe') {
      r(-W / 2 + 1, -H + 2, W - 3, H - 4, a);
      r(-W / 2 + 3, -H + 4, W - 8, H - 9, b);
      r(-W / 2, -3, W, 3, C.white2);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'bag') {
      r(-W / 2 + 1, -H + 6, W - 2, H - 7, a);
      r(-W / 2 + 1, -H + 6, W - 2, 1, b);
      r(-W / 2 + 2, -H + 1, 2, 5, b);
      r(W / 2 - 4, -H + 1, 2, 5, b);
      r(-W / 2 + 1, -2, W - 2, 1, C.ink);
    } else if (d.s === 'watch') {
      r(-W / 2, -H, W, H, a);
      r(-W / 2 + 1, -H + 2, W - 2, H - 4, b);
      r(-W / 2 + 1, -H + 2, W - 2, 1, C.ink);
      r(-1, -H + 4, 1, 4, C.ink);
      r(W / 2 - 2, -H, 2, 2, C.metal0);
      r(-W / 2 + 1, -1, W - 2, 1, C.ink);
    } else if (d.s === 'flag') {
      r(-W / 2 + 1, -H, 2, H, b);
      r(-W / 2 + 3, -H + 1, W - 5, 7, a);
      r(-W / 2 + 3, -H + 1, W - 5, 1, C.gold2);
      r(-W / 2 + 3, -H + 1, 1, 7, C.gold2);
    } else if (d.s === 'bottle') {
      r(-2, -H, 4, 5, b);
      r(-W / 2, -H + 4, W, H - 5, a);
      r(-W / 2, -H + 7, W, 4, b);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'stick') {
      r(-W / 2, -H, W, H, a);
      r(-W / 2, -H, 2, H, b);
      r(W / 2 - 2, -H, 2, H, b);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'rope') {
      r(-W / 2, -3, W, 3, a);
      r(-W / 2, -3, W, 1, C.khaki3);
      r(-W / 2, -1, W, 1, C.ink);
      r(-4, -4, 8, 5, b);
    } else if (d.s === 'board') {
      r(-W / 2, -H, W, H, C.wood2);
      r(-W / 2 + 1, -H + 1, W - 2, H - 2, a);
      r(-W / 2 + 3, -H + 4, 8, 1, b);
      r(-W / 2 + 3, -H + 7, 5, 1, b);
      r(-W / 2 + 3, -H + 10, 8, 1, b);
      r(6, -H + 4, 6, 1, b);
      r(6, -H + 7, 4, 1, b);
      r(-W / 2 - 2, -4, 2, 4, C.wood1);
      r(W / 2, -4, 2, 4, C.wood1);
    } else if (d.s === 'rostrum') {
      r(-W / 2, -H + 6, W, 6, C.wood3);
      r(-W / 2, -H + 12, W, 2, C.wood1);
      r(-W / 2 + 4, -H + 14, 4, 8, C.wood2);
      r(W / 2 - 8, -H + 14, 4, 8, C.wood2);
      r(-W / 2 + 2, -H, W - 4, 6, b);
      r(-W / 2 + 4, -H + 2, 8, 2, C.gold3);
      r(W / 2 - 8, -H + 1, 6, 5, C.metal2);
    } else if (d.s === 'tent') {
      for (var ty = 0; ty < H - 6; ty++) {
        var tw = Math.round(W * (ty + 1) / (H - 6));
        r(-tw / 2, -H + ty, tw, 1, (ty % 6 < 3) ? a : b);
      }
      r(-W / 2, -7, 2, 7, C.wood1);
      r(W / 2 - 2, -7, 2, 7, C.wood1);
    } else if (d.s === 'bench') {
      r(-W / 2, -H, W, 4, a);
      r(-W / 2, -H, W, 1, C.wood4);
      r(-W / 2 + 2, -H + 4, 2, H - 4, b);
      r(W / 2 - 4, -H + 4, 2, H - 4, b);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'cabinet') {
      r(-W / 2, -H, W, H, C.wood2);
      r(-W / 2 + 2, -H + 2, W - 4, H - 4, a);
      r(-W / 2 + 2, -H + 14, W - 4, 3, C.wood3);
      r(-W / 2 + 2, -H + 27, W - 4, 3, C.wood3);
      r(-W / 2 + 5, -H + 6, 4, 8, C.brick2);
      r(-W / 2 + 11, -H + 6, 4, 8, C.white3);
      r(-W / 2 + 17, -H + 6, 4, 8, C.glass1);
      r(-W / 2 + 5, -H + 19, 6, 6, b);
    } else if (d.s === 'tray') {
      r(-W / 2, -H + 3, W, H - 4, a);
      r(-W / 2, -H + 3, W, 1, b);
      r(-W / 2 + 2, -H + 5, W - 4, 2, C.glass1);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'bed') {
      r(-W / 2, -H + 6, W, 6, a);
      r(-W / 2, -H + 6, W, 1, C.white3);
      r(-W / 2 + 2, -H + 1, 14, 5, C.white3);
      r(-W / 2 + 2, -H + 12, 3, 6, C.metal1);
      r(W / 2 - 5, -H + 12, 3, 6, C.metal1);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'post') {
      r(-W / 2, -H, W, H, a);
      r(-W / 2, -H, 1, H, b);
      r(W / 2 - 1, -H, 1, H, b);
      for (var py = -H + 4; py < -4; py += 6) r(-W / 2 + 2, py, W - 4, 1, b);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'tree') {
      r(-3, -H + 26, 6, H - 26, b);
      r(-3, -H + 26, 2, H - 26, C.wood2);
      r(-W / 2 + 4, -H, W - 8, 22, a);
      r(-W / 2 + 10, -H - 4, W - 20, 8, C.green2);
      r(-W / 2 + 8, -H + 18, W - 16, 6, C.green0);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'slope') {
      for (var sy = 0; sy < H; sy++) {
        var sw = Math.round(W * (sy + 1) / H);
        r(-sw / 2, -H + sy, sw, 1, sy < 2 ? b : a);
      }
      r(-W / 2, -1, W, 1, C.green0);
    } else if (d.s === 'fence') {
      r(-W / 2, -H, W, 2, b);
      r(-W / 2, -H + 5, W, 2, a);
      for (var fx = -W / 2; fx < W / 2; fx += 8) r(fx, -H, 2, H, a);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'stall') {
      r(-W / 2, -H + 8, W, 4, a);
      r(-W / 2, -H + 8, W, 1, C.wood4);
      r(-W / 2 + 2, -H + 12, 3, H - 12, C.wood1);
      r(W / 2 - 5, -H + 12, 3, H - 12, C.wood1);
      r(-W / 2 + 4, -H + 2, W - 8, 6, b);
      r(-W / 2 + 8, -H - 3, 6, 5, C.white3);
      r(-W / 2 + 16, -H - 5, 6, 7, C.white2);
      r(-W / 2, -1, W, 1, C.ink);
    } else if (d.s === 'window') {
      r(-W / 2, -H, W, H, b);
      r(-W / 2 + 3, -H + 3, W - 6, H - 6, a);
      r(-1, -H + 3, 2, H - 6, b);
      r(-W / 2 + 3, -H + H / 2, W - 6, 2, b);
    } else {
      r(-W / 2, -H, W, H, a);
    }
    return cv;
  }

  function prop(id, variant) {
    var assetProp = propSprite(id);
    if (assetProp) return assetProp;
    if (NEW_PROP[id]) return newProp(id);
    var W = { podium: 80, table: 84, desk: 76, counter: 140, lamp: 40, chart: 40, backdoor: 60, hoop: 76, bench: 76, shelf: 96, bed: 88,
      tv: 36, centerline: 24, watermelon: 26, duty: 26, trash: 18, seatmap: 20, notice2: 38, sign501: 18, gate: 60 }[id] || 64;
    var H = { podium: 46, table: 40, desk: 40, counter: 96, lamp: 100, chart: 46, backdoor: 84, hoop: 96, bench: 24, shelf: 104, bed: 36,
      tv: 30, centerline: 6, watermelon: 14, duty: 20, trash: 26, seatmap: 14, notice2: 28, sign501: 14, gate: 60 }[id] || 48;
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
      /* 田字格作业本（牛皮纸书皮） */
      r(-20, -28, 34, 4, C.white2);
      r(-20, -28, 34, 1, C.white0);
      r(-18, -30, 30, 2, C.white1);
      r(-20, -27, 34, 1, C.khaki1);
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
      /* 纸条与桶底旧价签 */
      r(18, -22, 12, 8, C.white1);
      r(19, -20, 10, 1, C.sys0);
      r(19, -18, 8, 1, C.sys0);
      r(19, -16, 10, 1, C.sys0);
    } else if (id === 'lamp') {
      r(-2, -86, 4, 86, C.metal1);
      r(-1, -86, 1, 86, C.metal2);
      r(-7, -4, 16, 4, C.metal0);
      r(-7, -6, 16, 2, C.metal1);
      r(0, -89, 20, 4, C.metal1);
      r(0, -89, 20, 1, C.metal2);
      r(8, -85, 18, 2, C.metal0);
      r(10, -83, 14, 2, C.metal1);
      r(12, -81, 10, 7, C.gold2);
      r(13, -80, 8, 4, C.gold3);
      r(12, -74, 10, 1, C.gold1);
    } else if (id === 'chart') {
      /* 课程表：一张贴在墙上的纸 */
      r(-18, -44, 36, 44, C.white1);
      r(-18, -44, 36, 2, C.white0);
      r(-16, -40, 32, 2, C.blue2);
      for (var cy = 0; cy < 7; cy++) {
        r(-16, -35 + cy * 5, 32, 1, C.white0);
        r(-16, -35 + cy * 5, 12, 1, C.sys2);
      }
      r(-16, -35, 1, 36, C.sys2);
      r(1, -35, 1, 36, C.sys2);
    } else if (id === 'backdoor') {
      /* 后门：门框 + 门框上一道粉笔灰 */
      r(-30, -84, 60, 84, C.wood1);
      r(-26, -80, 52, 80, C.wood3);
      r(-22, -76, 44, 34, C.wood2);
      r(-22, -38, 44, 32, C.wood2);
      r(-22, -76, 44, 1, C.wood4);
      r(18, -34, 4, 4, C.gold2);
      r(26, -72, 4, 6, C.wood0);
      r(-26, -2, 52, 2, C.wood0);
    } else if (id === 'hoop') {
      /* 篮球架：立柱 + 篮板 + 铁圈（铁圈有点歪，底图里就是这么画的） */
      r(-3, -78, 6, 78, C.metal1);
      r(-2, -78, 2, 78, C.metal2);
      r(-24, -86, 48, 30, C.white2);
      r(-24, -86, 48, 2, C.white3);
      r(-24, -86, 2, 30, C.white1);
      r(-14, -78, 28, 14, C.white1);
      r(-10, -76, 20, 10, C.glass1);
      r(-8, -58, 16, 2, C.red2);
      r(-9, -56, 18, 2, C.red1);
      r(-2, -54, 4, 8, C.white1);
      r(-6, -46, 12, 2, C.white1);
    } else if (id === 'bench') {
      /* 长椅：两条腿 + 三块板 */
      r(-34, -18, 68, 5, C.wood3);
      r(-34, -13, 68, 3, C.wood2);
      r(-34, -22, 68, 3, C.wood4);
      r(-30, -8, 5, 8, C.wood1);
      r(25, -8, 5, 8, C.wood1);
      r(-22, -14, 44, 1, C.wood1);
    } else if (id === 'shelf') {
      /* 书架：四层，书脊高低不齐 */
      r(-44, -96, 88, 96, C.wood1);
      r(-40, -92, 80, 88, C.wood2);
      r(-40, -92, 80, 2, C.wood3);
      for (var sr = 0; sr < 4; sr++) {
        r(-40, -70 + sr * 21, 80, 2, C.wood1);
        var cols = [C.red1, C.blue2, C.green1, C.gold1, C.brick2, C.denim2];
        for (var sb = 0; sb < 7; sb++) {
          var bw = 5 + (sb % 3) * 2;
          var bh = 12 + (sb % 4) * 2;
          r(-36 + sb * 10, -70 + sr * 21 - bh, bw, bh, cols[(sb + sr) % cols.length]);
          r(-36 + sb * 10, -70 + sr * 21 - bh, bw, 1, C.white1);
        }
      }
    } else if (id === 'bed') {
      /* 诊床：白布单 + 铁架 + 一只枕头 */
      r(-40, -26, 80, 8, C.white2);
      r(-40, -26, 80, 2, C.white3);
      r(-38, -18, 76, 4, C.metal1);
      r(-36, -14, 4, 14, C.metal1);
      r(32, -14, 4, 14, C.metal1);
      r(-34, -32, 22, 7, C.white1);
      r(-34, -32, 22, 2, C.white3);
      r(10, -30, 24, 4, C.white0);
    } else if (id === 'tv') {
      /* 老电视：木壳 + 灰屏 + 两根天线 */
      r(-17, -28, 34, 24, C.wood1);
      r(-15, -26, 30, 20, C.metal0);
      r(-12, -23, 24, 14, C.glass1);
      r(-12, -23, 24, 2, C.glass2);
      r(-6, -4, 12, 4, C.wood0);
      r(-14, 0, 28, 2, C.wood0);
      r(-2, -34, 1, 7, C.metal2);
      r(1, -33, 1, 6, C.metal1);
      r(-8, -36, 12, 2, C.metal2);
    } else if (id === 'centerline') {
      /* 球场中线：地面白漆，四段断开 */
      for (var cl = 0; cl < 4; cl++) r(-12 + cl * 7, -2, 4, 2, C.white2);
    } else if (id === 'watermelon') {
      /* 冰西瓜：半个瓜 + 报纸垫底 */
      r(-13, -6, 26, 6, C.white1);
      r(-12, -6, 24, 1, C.ink);
      r(-9, -11, 18, 6, C.green2);
      r(-9, -11, 18, 1, C.green3);
      r(-7, -13, 14, 2, C.red1);
      r(-5, -13, 2, 1, C.ink);
    } else if (id === 'duty') {
      /* 值日表：一张纸，格子与擦痕 */
      r(-13, -20, 26, 20, C.white1);
      r(-13, -20, 26, 2, C.white0);
      r(-11, -16, 22, 1, C.sys2);
      for (var dy = 0; dy < 4; dy++) r(-11, -12 + dy * 3, 22, 1, C.metal1);
      r(-9, -13, 6, 1, C.red2);
    } else if (id === 'trash') {
      /* 垃圾桶：铁皮桶 + 桶沿一圈灰 */
      r(-9, -22, 18, 22, C.metal1);
      r(-9, -22, 18, 2, C.metal2);
      r(-11, -24, 22, 3, C.metal2);
      r(-11, -24, 22, 1, C.metal3);
      r(-7, -18, 14, 1, C.metal0);
      r(-7, -10, 14, 1, C.metal0);
      r(-2, -26, 4, 2, C.metal0);
    } else if (id === 'seatmap') {
      /* 座位表：小纸片，两列格子 */
      r(-10, -14, 20, 14, C.white1);
      r(-10, -14, 20, 1, C.white0);
      for (var sy = 0; sy < 3; sy++) {
        for (var sx = 0; sx < 2; sx++) r(-8 + sx * 8, -11 + sy * 3, 6, 2, C.sys2);
      }
    } else if (id === 'notice2') {
      /* 公告栏：木框 + 贴纸 */
      r(-19, -28, 38, 28, C.wood2);
      r(-17, -26, 34, 24, C.wood4);
      r(-14, -23, 14, 10, C.white2);
      r(2, -23, 12, 8, C.white1);
      r(-14, -10, 28, 7, C.red1);
      r(-12, -8, 24, 1, C.white3);
      r(-12, -6, 18, 1, C.white3);
    } else if (id === 'sign501') {
      /* 501 门牌：掉漆缺一笔 */
      r(-9, -14, 18, 14, C.metal2);
      r(-7, -12, 14, 10, C.white1);
      r(-4, -9, 2, 5, C.ink);
      r(0, -9, 3, 1, C.ink);
      r(0, -4, 3, 1, C.ink);
      r(4, -9, 1, 5, C.wood3);
      r(-9, -14, 6, 2, C.wood2);
    } else if (id === 'gate') {
      /* 传达室窗口：半开的木窗 + 窗台 */
      r(-30, -58, 60, 46, C.wallS2);
      r(-26, -54, 52, 38, C.glass1);
      r(-26, -54, 52, 2, C.glass2);
      r(-2, -54, 2, 38, C.wood3);
      r(-26, -34, 52, 2, C.wood3);
      r(-30, -12, 60, 4, C.wood2);
      r(-30, -8, 60, 2, C.wood1);
      r(-18, -50, 14, 10, C.white1);
      r(-18, -50, 14, 1, C.white0);
    }
    return cv;
  }

  /* ---------------- 小图标（8×8 / 12×12 / 16×16） ---------------- */

  /* 硬币：12×12，系统金面 + 深金边 + 2×2 高光（AD-78） */
  function coinIcon() {
    var cv = newCanvas(12, 12);
    var g = cv.getContext('2d');
    rect(g, 2, 0, 8, 12, C.gold1);
    rect(g, 0, 2, 12, 8, C.gold1);
    rect(g, 3, 1, 6, 10, C.gold2);
    rect(g, 1, 3, 10, 6, C.gold2);
    rect(g, 3, 3, 3, 3, C.gold3);
    rect(g, 2, 10, 8, 1, C.gold0);
    rect(g, 9, 2, 1, 8, C.gold0);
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

  /* 任务图标：12×12，金色方块 + 三行字（AD-77） */
  function taskIcon() {
    var cv = newCanvas(12, 12);
    var g = cv.getContext('2d');
    rect(g, 0, 0, 12, 12, C.gold0);
    rect(g, 1, 1, 10, 10, C.gold2);
    rect(g, 1, 1, 10, 1, C.gold3);
    rect(g, 3, 3, 6, 1, C.gold0);
    rect(g, 3, 6, 4, 1, C.gold0);
    rect(g, 3, 9, 5, 1, C.gold0);
    return cv;
  }

  /* 系统面板角标：12×12 词典灰蓝，方形硬边（AD-79/80） */
  function hintIcon() {
    var cv = newCanvas(8, 8);
    var g = cv.getContext('2d');
    rect(g, 1, 1, 6, 6, C.red1);
    rect(g, 2, 2, 4, 4, C.chalk1);
    rect(g, 3, 3, 2, 2, C.red1);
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

    /* 旗杆：旗面单独一帧，由 main.js 做 1px 摆动（AD-82） */
    rect(g, 126, 88, 2, 62, C.metal1);
    rect(g, 126, 88, 1, 62, C.metal2);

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
    var kidA = sprite('fangluo', 'right', 6);
    var kidB = sprite('chuhanya', 'right', 6);
    g.drawImage(kidA, 198, 200);
    g.drawImage(kidB, 232, 200);
    rect(g, 197, 246, 34, 3, 'rgba(20,18,16,.28)');
    rect(g, 231, 246, 34, 3, 'rgba(20,18,16,.28)');
    return cv;
  }

  /* 旗面：sway = -1 / 0 / 1，逐帧 1px 摆动，6 秒循环 */
  function titleFlag(sway) {
    var cv = newCanvas(14, 8);
    var g = cv.getContext('2d');
    var s = sway || 0;
    for (var y = 0; y < 8; y++) {
      var w = 12 - Math.abs(y - 4);
      var off = Math.round(s * ((4 - Math.abs(y - 4)) / 4));
      rect(g, 0, y, w + off, 1, y % 3 === 1 ? C.red0 : C.red1);
    }
    rect(g, 0, 0, 12, 1, C.red2);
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
    hintIcon: hintIcon,
    titleArt: titleArt,
    titleFlag: titleFlag,
    noiseTile: noiseTile
  };
})();
