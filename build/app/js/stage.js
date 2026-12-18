'use strict';

/* 第一章灰盒 · 舞台层（HD2D）
   内部分辨率 480×270，只做整数倍放大（image-rendering: pixelated）。
   玩法坐标仍沿用 960×540，渲染时除以 2 落到像素网格。
   画面结构：远景（景深）→ 中景 → 地面带 → 道具与角色（不模糊）→ 前景遮挡（景深）
   → 体积光 → 辉光 → 色调分级 → 暗角 → 颗粒。规范见 design/ART_DIRECTION.md 第 5、7 节。
   输入三态：键盘（WASD／方向键／E／数字键）、鼠标（点击地面与人物）、触屏（点按）。 */

var Stage = (function () {
  var W = 960;          /* 玩法坐标宽度 */
  var H = 540;
  var PW = 480;         /* 像素缓冲尺寸 */
  var PH = 270;

  var app = document.getElementById('app');
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var fx = document.getElementById('fx');
  var fxctx = fx.getContext('2d');
  var fxScale = 1;

  var world = {
    sceneId: 'classroom',
    variant: 'day',
    player: { x: 300, y: 470, dir: 'down', walk: 0, moving: false, idle: 0 },
    entities: [],
    moveTarget: null,
    pendingId: null,
    awaitId: null,
    awaitResolve: null,
    awaitOptional: false,
    skipOptional: false,
    locked: true,
    keys: Object.create(null),
    time: 0,
    touch: false
  };

  var art = null;              /* 当前场景的五张层 */
  var props = {};              /* 道具像素图缓存 */
  var noise = null;
  var noisePattern = null;
  var lastTs = 0;
  var hintCache = '';
  var beamPhase = 0;
  var flash = null;          /* 成功反馈：交互物外环 0.15 秒（AD-87） */

  /* 渲染档位（AD-15.4.3）：0 全开 → 5 最低；桌面从 0 起，触屏从 1 起，掉帧自动降 */
  var quality = 0;
  var fpsAccum = 0;
  var fpsFrames = 0;
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var FLOOR_PROP = { podium: 1, table: 1, desk: 1, counter: 1, lamp: 1, chart: 1, backdoor: 1, hoop: 1, bench: 1, shelf: 1, bed: 1,
    tv: 1, centerline: 1, watermelon: 1, duty: 1, trash: 1, seatmap: 1, notice2: 1, sign501: 1, gate: 1,
    report: 1, notebook: 1, mug: 1, helmet: 1, melon: 1, newspaper: 1, note: 1, redlist: 1, papers: 1, number: 1, camera: 1,
    /* 第三章新增道具与场景件（CHAPTER3_DESIGN 5.3） */
    signup: 1, backwindow: 1, egg: 1, bao: 1, wrist: 1, shoes: 1, tissue: 1, money: 1, soymilk: 1, stopwatch: 1,
    flag: 1, iodine: 1, gauze: 1, cheerpaper: 1, plum: 1, baton: 1, rope: 1, scoreboard: 1, rostrum: 1, startline: 1,
    camp: 1, bench3: 1, cabinet: 1, tray: 1, sickbed: 1, gatepost: 1, fenceparent: 1, willow: 1, slope: 1, railing: 1,
    stall: 1, records: 1,
    /* 第四章新增场景件与道具（CHAPTER4_DESIGN 5.3） */
    frostwindow: 1, pianostand: 1, radiator: 1, wisteria: 1, wall: 1, envelope: 1, pencilbox: 1,
    candybottle: 1, sweetpotato: 1, newsp: 1, mitten: 1, board48: 1, stamp: 1, award: 1,
    homework: 1, answerpage: 1, gum: 1, snowball: 1, piggy: 1 };
  /* 道具标签离脚点的高度（按各自轮廓高度给，避免压住物件本身） */
  var LABEL_DY = { counter: 76, podium: 56, table: 40, desk: 44, lamp: 100, chart: 48, backdoor: 90, hoop: 86, bench: 34, shelf: 92, bed: 40,
    tv: 56, centerline: 22, watermelon: 26, duty: 42, trash: 40, seatmap: 30, notice2: 50, sign501: 30, gate: 72,
    report: 30, notebook: 28, mug: 22, helmet: 26, melon: 28, newspaper: 22, note: 20, redlist: 38, papers: 30, number: 22, camera: 26,
    signup: 26, backwindow: 50, egg: 16, bao: 18, wrist: 14, shoes: 20, tissue: 14, money: 12, soymilk: 24, stopwatch: 20,
    flag: 24, iodine: 22, gauze: 14, cheerpaper: 26, plum: 14, baton: 12, rope: 14, scoreboard: 34, rostrum: 32, startline: 10,
    camp: 40, bench3: 22, cabinet: 52, tray: 16, sickbed: 26, gatepost: 50, fenceparent: 40, willow: 70, slope: 16, railing: 26,
    stall: 38, records: 16,
    frostwindow: 56, pianostand: 44, radiator: 20, wisteria: 40, wall: 50, envelope: 16, pencilbox: 18,
    candybottle: 26, sweetpotato: 18, newsp: 16, mitten: 14, board48: 56, stamp: 16, award: 24,
    homework: 22, answerpage: 20, gum: 12, snowball: 12, piggy: 20 };

  /* ---------------- 布局：整数倍缩放 + 高清叠层 ---------------- */

  function layout() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    /* 桌面按整数倍放大保持像素网格；窄屏（手机竖屏）按比例缩到 1 以下，避免 480 宽被裁掉 */
    var raw = Math.min(vw / PW, vh / PH);
    var s = raw >= 1 ? Math.floor(raw) : Math.max(0.4, raw);
    app.style.width = (PW * s) + 'px';
    app.style.height = (PH * s) + 'px';
    app.style.setProperty('--u', s + 'px');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = Math.round(PW * s * dpr);
    fx.height = Math.round(PH * s * dpr);
    fxScale = fx.width / W;
    fxctx.imageSmoothingEnabled = false;
    fxctx.setTransform(fxScale, 0, 0, fxScale, 0, 0);
  }

  window.addEventListener('resize', layout);

  /* ---------------- 基础工具 ---------------- */

  function floorDef() {
    return SCENES[world.sceneId].floor;
  }

  function clampFloor(x, y) {
    var f = floorDef();
    return {
      x: Math.max(f.x0, Math.min(f.x1, x)),
      y: Math.max(f.y0, Math.min(f.y1, y))
    };
  }

  function dist(ax, ay, bx, by) {
    return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
  }

  function entityById(id) {
    for (var i = 0; i < world.entities.length; i++) {
      if (world.entities[i].id === id) return world.entities[i];
    }
    return null;
  }

  function propArt(id) {
    if (!FLOOR_PROP[id]) return null;
    if (!props[id]) props[id] = PIX.prop(id, world.variant);
    return props[id];
  }

  /* ---------------- 像素层绘制 ---------------- */

  /* 接触阴影：12×4、30% 黑，边缘用 1px dither 软化（ART_DIRECTION 5.1） */
  function drawShade(x, y, w) {
    var cw = w || 12;
    ctx.fillStyle = 'rgba(20,18,16,.30)';
    ctx.fillRect((x - cw / 2) | 0, (y - 3) | 0, cw, 4);
    ctx.fillStyle = 'rgba(20,18,16,.15)';
    ctx.fillRect((x - cw / 2 - 1) | 0, (y - 2) | 0, 1, 2);
    ctx.fillRect((x + cw / 2) | 0, (y - 2) | 0, 1, 2);
  }

  function drawPropSprite(e) {
    if (e.ghost) return;
    var a = propArt(e.id);
    if (!a) return;
    var px = Math.round(e.x / 2);
    var py = Math.round((e.drawY || e.y) / 2);
    var ax = Math.round(a.width / 2);
    var ay = a.height - 4;
    drawShade(px, py, Math.min(a.width - 24, 46));
    ctx.drawImage(a, px - ax, py - ay);
  }

  function spriteFrame(e, moving) {
    if (moving) return Math.floor(e.walk) % 6;
    return 6 + (Math.floor(world.time / 0.6) % 4);
  }

  function drawCharSprite(x, y, key, dir, frame) {
    var cv = PIX.sprite(key, dir || 'down', frame);
    var px = Math.round(x / 2);
    var py = Math.round(y / 2);
    drawShade(px, py, 12);
    ctx.drawImage(cv, px - 16, py - 47);
  }

  function drawWalkable() {
    var f = floorDef();
    ctx.fillStyle = 'rgba(74,56,38,.13)';
    var y0 = Math.round(f.y0 / 2);
    var x0 = Math.round(f.x0 / 2);
    var x1 = Math.round(f.x1 / 2);
    for (var x = x0; x < x1; x += 4) {
      ctx.fillRect(x, y0, 2, 1);
      ctx.fillRect(x, Math.round(f.y1 / 2) - 1, 2, 1);
    }
    for (var y = y0; y < Math.round(f.y1 / 2); y += 4) {
      ctx.fillRect(x0, y, 1, 2);
      ctx.fillRect(x1 - 1, y, 1, 2);
    }
  }

  /* ---------------- 后处理 ---------------- */

  /* 光尘：24 个 1px 点、6 秒循环，只给开了 dust 的场景（AD-15.4.1） */
  var DUST = [];
  (function initDust() {
    var s = 12345;
    for (var i = 0; i < 24; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var x = (s >> 8) % 480;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var y = 30 + ((s >> 8) % 168);
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      DUST.push({ x: x, y: y, sp: 6 + ((s >> 8) % 8), ph: (s % 628) / 100 });
    }
  })();

  function drawBeams() {
    if (quality >= 5 || !art.beams) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var drift = reduced ? 0 : Math.sin(beamPhase) * 4;
    var n = quality >= 2 ? Math.min(2, art.beams.length) : art.beams.length;
    for (var i = 0; i < n; i++) {
      var b = art.beams[i];
      ctx.fillStyle = 'rgba(255,243,196,' + b.a + ')';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + b.w, b.y);
      ctx.lineTo(b.x + b.w + b.dx + drift, b.y + b.h + b.dy);
      ctx.lineTo(b.x + b.dx + drift, b.y + b.h + b.dy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDust() {
    if (!art.dust || quality >= 2 || reduced) return;
    ctx.fillStyle = 'rgba(255,243,196,.55)';
    for (var i = 0; i < DUST.length; i++) {
      var d = DUST[i];
      var t = (world.time / 6 + d.ph) % 1;
      var x = d.x + Math.sin(t * Math.PI * 2 + d.ph) * 6;
      var y = d.y - t * d.sp * 2;
      if (y < 24) y += 168;
      ctx.fillRect(x | 0, y | 0, 1, 1);
    }
  }

  /* 雪天轻粒子：只在操场与校门两屏（AD-30），24 个 1px 点、4 秒一轮 */
  var SNOW = [];
  (function initSnow() {
    var s = 777;
    for (var i = 0; i < 24; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var x = (s >> 7) % 480;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      var ph = (s % 1000) / 1000;
      SNOW.push({ x: x, ph: ph, sp: 26 + ((s >> 4) % 14) });
    }
  })();

  function drawSnow() {
    if (!art.snow || quality >= 2 || reduced) return;
    ctx.fillStyle = 'rgba(244,249,255,.72)';
    for (var i = 0; i < SNOW.length; i++) {
      var s = SNOW[i];
      var t = (world.time / 4 + s.ph) % 1;
      var x = s.x + Math.sin((world.time / 2 + s.ph) * Math.PI * 2) * 4;
      var y = t * s.sp * 9;
      ctx.fillRect(x | 0, y | 0, 1, 1);
    }
  }

  function drawBloom() {
    if (!art.emitSmall) return;
    var base = art.bloom || 0.30;
    var breath = reduced ? 0 : Math.sin(world.time * Math.PI / 2) * 0.03;   /* 4 秒 ±0.03 */
    var src = (quality >= 3 && art.emitSmall3) ? art.emitSmall3 : art.emitSmall;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.max(0, base + breath);
    ctx.drawImage(src, 0, 0, PW, PH);
    ctx.restore();
  }

  function drawGrade() {
    ctx.save();
    /* 分离色调：暖高光 12% / 冷阴影 9%（AD-15.4.1）；饱和度与对比走 CSS 滤镜 */
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255,217,160,.12)';
    ctx.fillRect(0, 0, PW, PH);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(42,53,80,.09)';
    ctx.fillRect(0, 0, PW, PH);
    ctx.restore();

    /* AD-126：窗侧逆光场景把主光挪到右上，左缘压冷、右缘留暖，不新增光源精灵 */
    if (art.mainLight === 'right') {
      var lg = ctx.createLinearGradient(0, 0, PW, 0);
      lg.addColorStop(0, 'rgba(20,28,48,.10)');
      lg.addColorStop(0.55, 'rgba(20,28,48,0)');
      lg.addColorStop(1, 'rgba(255,232,180,.10)');
      ctx.save();
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, PW, PH);
      ctx.restore();
    }

    if (quality >= 5) return;
    /* 暗角分时段：上午 0.16 / 傍晚 0.18 / 夜 0.22，四角加 1px dither */
    var v = art.vignette === undefined ? 0.18 : art.vignette;
    var vig = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.34, PW / 2, PH / 2, PH * 0.92);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12,10,14,' + v + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, PW, PH);

    ctx.fillStyle = 'rgba(12,10,14,' + Math.min(1, v + 0.06) + ')';
    var corners = [[0, 0], [PW - 12, 0], [0, PH - 12], [PW - 12, PH - 12]];
    for (var c = 0; c < corners.length; c++) {
      for (var yy = 0; yy < 12; yy += 2) {
        for (var xx = (yy / 2) % 2; xx < 12; xx += 4) {
          ctx.fillRect(corners[c][0] + xx, corners[c][1] + yy, 1, 1);
        }
      }
    }
  }

  function drawGrain() {
    if (!noisePattern || quality >= 1 || world.touch) return;   /* 手机档直接关（降级第 1 档） */
    ctx.save();
    ctx.globalAlpha = 0.012;
    ctx.fillStyle = noisePattern;
    var ox = Math.floor(world.time * 6) % 2;
    ctx.translate(-ox, ox);
    ctx.fillRect(0, 0, PW + 2, PH + 2);
    ctx.restore();
  }

  /* ---------------- 高清叠层：名牌、标记、提示 ---------------- */

  function pill(text, x, y, opts) {
    opts = opts || {};
    var font = (opts.font || 13) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    fxctx.font = font;
    var w = Math.ceil(fxctx.measureText(text).width) + 16;
    var h = (opts.font || 13) + 10;
    var bx = Math.round(x - w / 2);
    var by = Math.round(y - h);
    fxctx.fillStyle = opts.bg || '#F4F1E6';
    fxctx.fillRect(bx, by, w, h);
    fxctx.fillStyle = opts.border || '#3F6FB5';
    fxctx.fillRect(bx, by, w, 2);
    fxctx.fillRect(bx, by + h - 2, w, 2);
    fxctx.fillRect(bx, by, 2, h);
    fxctx.fillRect(bx + w - 2, by, 2, h);
    fxctx.fillStyle = opts.color || '#2B2B2B';
    fxctx.textAlign = 'center';
    fxctx.textBaseline = 'middle';
    fxctx.fillText(text, bx + w / 2, by + h / 2 + 1);
  }

  var markerCv = null;

  /* 叠层是 960 空间（与玩法坐标一致）：16×16 图标等于 32×32，像素帧轻闪 */
  function drawMarker(x, baseY, labelY, showRing) {
    if (!markerCv) markerCv = PIX.markerIcon();
    var t = Math.floor(world.time * 2) % 4;
    var on = t !== 3;
    var bob = t === 1 ? 2 : 0;
    if (showRing) {
      /* 角色脚下的地面像素环：2px（1 像素）描边，不发光 */
      fxctx.fillStyle = 'rgba(232,195,90,.85)';
      fxctx.fillRect(x - 16, baseY - 4, 32, 2);
      fxctx.fillRect(x - 16, baseY + 4, 32, 2);
      fxctx.fillRect(x - 16, baseY - 4, 2, 10);
      fxctx.fillRect(x + 14, baseY - 4, 2, 10);
    }
    /* 图标挂在地点标签上方，避免压住标签文字 */
    var bottom = (labelY || baseY - 56) - 30;
    fxctx.globalAlpha = on ? 1 : 0.5;
    fxctx.drawImage(markerCv, x - 16, bottom - 32 - bob, 32, 32);
    fxctx.globalAlpha = 1;
  }

  /* 出口高亮：脚点带边缘的 1px 金色门框 + 呼吸箭头，不遮挡人物（I-03） */
  function drawExits() {
    var def = SCENES[world.sceneId];
    if (!def || !def.exits) return;
    var pulse = 0.55 + 0.35 * Math.abs(Math.sin(world.time * 2.2));
    def.exits.forEach(function (ex) {
      var x = Math.round(ex.x);
      var y = Math.round(ex.y);
      fxctx.save();
      fxctx.globalAlpha = pulse;
      fxctx.fillStyle = '#E8C35A';
      fxctx.fillRect(x - 22, y - 46, 44, 2);
      fxctx.fillRect(x - 22, y - 46, 2, 46);
      fxctx.fillRect(x + 20, y - 46, 2, 46);
      /* 向下的箭头 */
      fxctx.fillRect(x - 8, y - 54, 16, 3);
      fxctx.fillRect(x - 5, y - 51, 10, 3);
      fxctx.fillRect(x - 2, y - 48, 4, 3);
      fxctx.restore();
    });
  }

  function drawOverlayLabels() {
    drawExits();
    /* 只给最近的一个道具挂标签，避免并排物件互相压字 */
    var nearProp = null;
    var nearD = 1e9;
    for (var k = 0; k < world.entities.length; k++) {
      var p = world.entities[k];
      if (p.kind !== 'prop') continue;
      var pd = dist(world.player.x, world.player.y, p.x, p.y);
      if (pd < nearD) { nearD = pd; nearProp = p.id; }
    }

    for (var i = 0; i < world.entities.length; i++) {
      var e = world.entities[i];
      var isTarget = e.id === world.awaitId;
      if (e.kind === 'npc') {
        var npcLabelY = e.y - 78;
        pill(e.label, e.x, npcLabelY, {
          font: 12,
          bg: 'rgba(238,242,246,.92)',
          border: isTarget ? '#C8322B' : '#8FA8B8'
        });
        if (isTarget) drawMarker(e.x, e.y, npcLabelY, true);
      } else {
        var near = nearD < 200 && e.id === nearProp;
        if (!isTarget && !near) continue;
        var propLabelY = e.y - (LABEL_DY[e.id] || 52);
        pill(e.label, e.x, propLabelY, {
          font: isTarget ? 13 : 12,
          bg: isTarget ? '#FBFDFF' : 'rgba(244,241,230,.88)',
          border: isTarget ? '#E8C35A' : '#B8C9D4',
          color: isTarget ? '#2B2B2B' : '#5A5044'
        });
        if (isTarget) drawMarker(e.x, e.y, propLabelY);
      }
    }
  }

  /* ---------------- 渲染 ---------------- */

  function render() {
    if (!art) return;
    ctx.clearRect(0, 0, PW, PH);

    ctx.drawImage(quality >= 4 ? art.far : art.farBlur, 0, 0);
    ctx.drawImage(quality >= 2 ? art.mid : art.midBlur, 0, 0);
    ctx.drawImage(art.floor, 0, 0);
    drawWalkable();

    var list = [];
    for (var i = 0; i < world.entities.length; i++) {
      list.push({ e: world.entities[i], y: world.entities[i].y });
    }
    list.push({ player: true, y: world.player.y });
    list.sort(function (a, b) { return a.y - b.y; });

    for (var j = 0; j < list.length; j++) {
      var item = list[j];
      if (item.player) {
        var p = world.player;
        drawCharSprite(p.x, p.y, 'fangluo', p.dir, spriteFrame(p, p.moving));
      } else if (item.e.kind === 'npc') {
        drawCharSprite(item.e.x, item.e.y, item.e.char || 'classmate', item.e.dir || 'down',
          spriteFrame(item.e, !!item.e.tween));
      } else {
        drawPropSprite(item.e);
      }
    }

    /* 成功反馈：交互物外环扩 1px，0.15 秒（AD-87） */
    if (flash) {
      if (world.time > flash.until) {
        flash = null;
      } else {
        var fx2 = Math.round(flash.x / 2);
        var fy2 = Math.round(flash.y / 2);
        var fw = flash.w || 22;
        var fh = flash.h || 46;
        ctx.fillStyle = PIX.C.gold2;
        ctx.fillRect(fx2 - fw / 2, fy2 - fh, fw, 1);
        ctx.fillRect(fx2 - fw / 2, fy2 - 2, fw, 1);
        ctx.fillRect(fx2 - fw / 2, fy2 - fh, 1, fh);
        ctx.fillRect(fx2 + fw / 2 - 1, fy2 - fh, 1, fh);
      }
    }

    ctx.drawImage(art.foreBlur, 0, 0);
    drawBeams();
    drawDust();
    drawSnow();
    drawBloom();
    drawGrade();
    drawGrain();

    fxctx.clearRect(0, 0, W, H);
    drawOverlayLabels();
  }

  /* ---------------- 更新 ---------------- */

  function update(dt) {
    var p = world.player;
    var dx = 0;
    var dy = 0;

    if (!world.locked) {
      if (world.keys['arrowleft'] || world.keys['a']) dx -= 1;
      if (world.keys['arrowright'] || world.keys['d']) dx += 1;
      if (world.keys['arrowup'] || world.keys['w']) dy -= 1;
      if (world.keys['arrowdown'] || world.keys['s']) dy += 1;
    }

    if (dx || dy) {
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var sp = 168;
      p.x += (dx / len) * sp * dt;
      p.y += (dy / len) * sp * dt;
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      p.moving = true;
      world.moveTarget = null;
      world.pendingId = null;
    } else if (world.moveTarget && !world.locked) {
      var tx = world.moveTarget.x;
      var ty = world.moveTarget.y;
      var d = dist(p.x, p.y, tx, ty);
      if (d < 4) {
        p.moving = false;
        world.moveTarget = null;
        if (world.pendingId) {
          var target = entityById(world.pendingId);
          world.pendingId = null;
          if (target) interact(target);
        }
      } else {
        var step = Math.min(d, 168 * dt);
        p.x += ((tx - p.x) / d) * step;
        p.y += ((ty - p.y) / d) * step;
        p.dir = Math.abs(tx - p.x) > Math.abs(ty - p.y) ? (tx > p.x ? 'right' : 'left') : (ty > p.y ? 'down' : 'up');
        p.moving = true;
      }
    } else {
      p.moving = false;
    }

    var c = clampFloor(p.x, p.y);
    p.x = c.x;
    p.y = c.y;
    p.walk = p.moving ? p.walk + dt * 12 : 0;
    if (p.moving && window.GameAudio) GameAudio.step();

    for (var i = 0; i < world.entities.length; i++) {
      var e = world.entities[i];
      if (!e.tween) continue;
      var tw = e.tween;
      tw.t += dt;
      var k = Math.min(1, tw.t / (tw.dur / 1000));
      e.x = tw.x0 + (tw.x1 - tw.x0) * k;
      e.y = tw.y0 + (tw.y1 - tw.y0) * k;
      e.dir = tw.x1 >= tw.x0 ? 'right' : 'left';
      e.walk += dt * 12;
      if (k >= 1) {
        e.tween = null;
        e.walk = 0;
        if (tw.resolve) tw.resolve();
      }
    }
  }

  /* ---------------- 输入 ---------------- */

  function toLogical(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * W,
      y: ((ev.clientY - r.top) / r.height) * H
    };
  }

  function hitTest(pt) {
    var sorted = world.entities.slice().sort(function (a, b) { return b.y - a.y; });
    for (var i = 0; i < sorted.length; i++) {
      var e = sorted[i];
      var halfW = e.kind === 'npc' ? 26 : 46;
      if (Math.abs(pt.x - e.x) < halfW && pt.y > e.y - 96 && pt.y < e.y + 18) return e;
    }
    return null;
  }

  function approach(e) {
    if (world.locked) return;
    if (dist(world.player.x, world.player.y, e.x, e.y) < 104) {
      interact(e);
      return;
    }
    var f = floorDef();
    world.moveTarget = {
      x: Math.max(f.x0, Math.min(f.x1, e.x)),
      y: Math.min(f.y1, Math.max(f.y0, e.y + 46))
    };
    world.pendingId = e.id;
  }

  function interact(e) {
    if (world.awaitId === e.id && world.awaitResolve) {
      var r = world.awaitResolve;
      world.awaitResolve = null;
      world.awaitId = null;
      world.awaitOptional = false;
      world.moveTarget = null;
      world.pendingId = null;
      r();
      return;
    }
    if (e.look && window.UI) UI.toast(e.look);
  }

  function nearestInteractable() {
    if (world.awaitId) {
      var t = entityById(world.awaitId);
      if (t && dist(world.player.x, world.player.y, t.x, t.y) < 106) return t;
    }
    var best = null;
    var bd = 1e9;
    for (var i = 0; i < world.entities.length; i++) {
      var e = world.entities[i];
      if (!e.look) continue;
      var d = dist(world.player.x, world.player.y, e.x, e.y);
      if (d < 82 && d < bd) { bd = d; best = e; }
    }
    return best;
  }

  window.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
      ev.preventDefault();
    }
    world.keys[k] = true;
    if ((k === 'e' || k === 'enter' || k === ' ') && !world.locked) {
      var target = nearestInteractable();
      if (target) interact(target);
    }
  });

  window.addEventListener('keyup', function (ev) {
    world.keys[ev.key.toLowerCase()] = false;
  });

  window.addEventListener('blur', function () {
    world.keys = Object.create(null);
  });

  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'touch') {
      world.touch = true;
      document.body.classList.add('touch');
    }
    if (world.locked) return;
    ev.preventDefault();
    var pt = toLogical(ev);
    var hit = hitTest(pt);
    if (hit && (hit.id === world.awaitId || hit.look)) {
      approach(hit);
      return;
    }
    world.pendingId = null;
    world.moveTarget = clampFloor(pt.x, pt.y);
  });

  /* ---------------- 提示 ---------------- */

  function updateHint() {
    var text = '';
    if (!world.locked) {
      var t = nearestInteractable();
      if (t && t.id === world.awaitId) {
        text = (t.kind === 'npc' ? ('与 ' + t.label + ' 交谈') : ('查看 ' + t.label)) +
          (world.awaitOptional ? ' · Esc 跳过' : '');
      }
    }
    if (text === hintCache) return;
    hintCache = text;
    var box = document.getElementById('hint');
    document.getElementById('hinttext').textContent = text;
    box.classList.toggle('hidden', !text);
  }

  /* ---------------- 主循环 ---------------- */

  function loop(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    world.time = ts / 1000;
    beamPhase = (ts / 8000) * Math.PI * 2;
    update(dt);
    render();
    updateHint();

    /* 帧率监测：连续 2 秒低于 25fps 降一档（AD-15.4.3） */
    if (!reduced && dt > 0) {
      fpsAccum += dt;
      fpsFrames++;
      if (fpsAccum >= 2) {
        var fps = fpsFrames / fpsAccum;
        if (fps < 25 && quality < 5) quality++;
        fpsAccum = 0;
        fpsFrames = 0;
      }
    }
    window.requestAnimationFrame(loop);
  }

  /* ---------------- 对外接口 ---------------- */

  function loadScene(sceneId, opts) {
    opts = opts || {};
    var def = SCENES[sceneId];
    if (!def) return;
    world.sceneId = sceneId;
    world.variant = opts.variant || def.artVariant || 'day';
    /* 第四章冬季五屏：冬装行走与冬季底图一起切换；其余章回落到常规行走 */
    if (window.SceneAssets && SceneAssets.setWinter) SceneAssets.setWinter(!!def.winter);
    /* 第一章新增场景复用现有三张底图（def.art），不改四层结构 */
    art = SceneArt.build(def.art || sceneId, world.variant, !!def.winter);
    props = {};
    world.entities = def.props.map(function (p) {
      return {
        id: p.id, kind: 'prop', label: p.label, look: p.look,
        ghost: !!p.ghost, drawY: p.drawY, x: p.x, y: p.y, walk: 0
      };
    });
    world.moveTarget = null;
    world.pendingId = null;
    world.awaitId = null;
    world.awaitResolve = null;
    world.awaitOptional = false;
    flash = null;
    var spawn = opts.spawn || def.spawn;
    world.player.x = spawn.x;
    world.player.y = spawn.y;
    world.player.dir = 'down';
    world.player.walk = 0;
    if (window.GameAudio) GameAudio.scene(sceneId);
  }

  function add(spec) {
    world.entities.push({
      id: spec.id,
      kind: spec.kind || 'npc',
      char: spec.char,
      label: spec.label,
      look: spec.look,
      x: spec.x,
      y: spec.y,
      dir: spec.dir || 'down',
      walk: 0
    });
  }

  function remove(id) {
    world.entities = world.entities.filter(function (e) { return e.id !== id; });
    if (world.awaitId === id) {
      world.awaitId = null;
      world.awaitResolve = null;
    }
  }

  function walkTo(id, x, y, ms) {
    var e = entityById(id);
    if (!e) return Promise.resolve();
    return new Promise(function (resolve) {
      e.tween = { x0: e.x, y0: e.y, x1: x, y1: y, t: 0, dur: Math.max(120, ms || 700), resolve: resolve };
      e.walk = 0;
    });
  }

  function awaitTarget(id, objective) {
    world.awaitId = id;
    world.awaitOptional = false;
    if (objective) setObjective(objective);
    return new Promise(function (resolve) {
      world.awaitResolve = resolve;
    });
  }

  /* 可选交互窗口：走近点一下即可触发；Esc、超时或「跳过增补」都不留痕迹。
     返回 true 表示玩家真的点了交互点。 */
  function optionalTarget(id, objective, ms) {
    if (world.skipOptional) return Promise.resolve(false);
    world.awaitId = id;
    world.awaitOptional = true;
    if (objective) setObjective('（可选）' + objective);
    return new Promise(function (resolve) {
      var done = false;
      var timer = null;

      function finish(hit) {
        if (done) return;
        done = true;
        if (timer) clearTimeout(timer);
        window.removeEventListener('keydown', onKey, true);
        if (world.awaitId === id) {
          world.awaitId = null;
          world.awaitResolve = null;
          world.awaitOptional = false;
        }
        resolve(!!hit);
      }

      function onKey(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          finish(false);
        }
      }

      world.awaitResolve = function () { finish(true); };
      timer = setTimeout(function () { finish(false); }, ms || 12000);
      window.addEventListener('keydown', onKey, true);
    });
  }

  function flashTarget(id) {
    var e = entityById(id);
    if (!e) return;
    var w = 22, h = 46;
    if (e.kind === 'prop') {
      var a = propArt(e.id);
      if (a) {
        w = Math.min(64, Math.round(a.width / 2) + 2);
        h = Math.min(64, Math.round(a.height / 2) + 2);
      }
    }
    flash = { x: e.x, y: e.y, w: w, h: h, until: world.time + 0.15 };
    if (window.UI && UI.ding) UI.ding();
  }

  function setOptionalEnabled(v) {
    world.skipOptional = !v;
  }

  function setObjective(text) {
    if (window.UI && UI.objective) UI.objective(text);
  }

  function setLocked(v) {
    world.locked = !!v;
    if (v) {
      world.moveTarget = null;
      world.pendingId = null;
      world.player.moving = false;
    }
  }

  function playerPos() {
    return { x: world.player.x, y: world.player.y };
  }

  layout();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) quality = 1;
  noise = PIX.noiseTile(7);
  noisePattern = ctx.createPattern(noise, 'repeat');
  window.requestAnimationFrame(loop);

  return {
    loadScene: loadScene,
    add: add,
    remove: remove,
    walkTo: walkTo,
    awaitTarget: awaitTarget,
    optionalTarget: optionalTarget,
    flashTarget: flashTarget,
    setOptionalEnabled: setOptionalEnabled,
    setObjective: setObjective,
    setLocked: setLocked,
    playerPos: playerPos,
    /* 验收脚本用：直接触发当前等待中的交互点，避免测试依赖画布点按坐标 */
    qaResolveAwait: function () {
      var e = entityById(world.awaitId);
      if (e) interact(e);
      return !!e;
    },
    qaAwaitId: function () { return world.awaitId; },
    qaScene: function () { return world.sceneId; },
    /* 验收脚本用：当前实体快照（含 look），用于按 2.6.1 统计可交互点 */
    qaEntities: function () {
      return world.entities.map(function (e) {
        return { id: e.id, kind: e.kind, look: e.look || '' };
      });
    }
  };
})();
