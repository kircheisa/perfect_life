'use strict';

/* 第一章灰盒 · 舞台层
   2.5D 舞台式：固定背景 + 画面下部地面带；角色四向走动，按脚点 y 排序。
   输入三态：键盘（WASD／方向键／E／数字键）、鼠标（点击地面与人物）、触屏（点按）。 */

var Stage = (function () {
  var W = 960;
  var H = 540;
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');

  var world = {
    sceneId: 'classroom',
    variant: 'day',
    player: { x: 300, y: 470, dir: 'down', walk: 0, moving: false },
    entities: [],
    moveTarget: null,
    pendingId: null,
    awaitId: null,
    awaitResolve: null,
    locked: true,
    keys: Object.create(null),
    time: 0,
    touch: false
  };

  var lastTs = 0;
  var hintCache = '';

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

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pill(text, x, y, opts) {
    opts = opts || {};
    var font = (opts.font || 13) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.font = font;
    var w = ctx.measureText(text).width + 16;
    var h = (opts.font || 13) + 12;
    var bx = x - w / 2;
    var by = y - h;
    ctx.fillStyle = opts.bg || 'rgba(247,244,236,.92)';
    roundRect(bx, by, w, h, 4);
    ctx.fill();
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = opts.color || '#2B2B2B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, by + h / 2 + 1);
  }

  /* ---------------- 场景背景 ---------------- */

  function drawWalkable() {
    var f = floorDef();
    ctx.save();
    ctx.strokeStyle = 'rgba(60,50,36,.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(f.x0, f.y0);
    ctx.lineTo(f.x1, f.y0);
    ctx.moveTo(f.x0, f.y0);
    ctx.lineTo(f.x0, f.y1);
    ctx.moveTo(f.x1, f.y0);
    ctx.lineTo(f.x1, f.y1);
    ctx.stroke();
    ctx.restore();
  }

  function paintClassroom() {
    var g = ctx.createLinearGradient(0, 0, 0, 366);
    g.addColorStop(0, PALETTE.wall);
    g.addColorStop(1, PALETTE.wallDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 366);

    // 左侧排窗
    ctx.fillStyle = '#BFD8E6';
    ctx.fillRect(18, 78, 188, 196);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 7;
    ctx.strokeRect(18, 78, 188, 196);
    ctx.beginPath();
    ctx.moveTo(112, 78); ctx.lineTo(112, 274);
    ctx.moveTo(18, 176); ctx.lineTo(206, 176);
    ctx.stroke();
    ctx.fillStyle = 'rgba(110,139,87,.5)';
    ctx.beginPath();
    ctx.arc(66, 140, 34, 0, Math.PI * 2);
    ctx.arc(168, 132, 28, 0, Math.PI * 2);
    ctx.fill();

    // 窗光带
    var beam = ctx.createLinearGradient(210, 100, 520, 366);
    beam.addColorStop(0, 'rgba(242,179,91,.34)');
    beam.addColorStop(1, 'rgba(242,179,91,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(206, 96); ctx.lineTo(330, 96); ctx.lineTo(540, 366); ctx.lineTo(300, 366);
    ctx.closePath();
    ctx.fill();

    // 黑板与板书
    ctx.fillStyle = PALETTE.board;
    ctx.fillRect(330, 96, 372, 164);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 8;
    ctx.strokeRect(330, 96, 372, 164);
    ctx.strokeStyle = 'rgba(244,241,230,.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(368, 150); ctx.lineTo(500, 150);
    ctx.moveTo(368, 180); ctx.lineTo(556, 180);
    ctx.moveTo(368, 210); ctx.lineTo(452, 210);
    ctx.stroke();

    // 讲台与书堆
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(414, 300, 148, 58);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(414, 300, 148, 9);
    ctx.fillStyle = '#EEE6D2';
    ctx.fillRect(452, 280, 68, 20);
    ctx.strokeStyle = '#B9A888';
    ctx.lineWidth = 2;
    ctx.strokeRect(452, 280, 68, 20);

    // 课桌
    var desks = [[172, 300], [318, 300], [652, 300], [798, 300], [206, 352], [346, 352], [658, 352], [802, 352]];
    desks.forEach(function (p) { drawDesk(p[0], p[1]); });

    // 地面
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 366, W, H - 366);
    ctx.fillStyle = '#B7A88A';
    ctx.fillRect(0, 358, W, 10);
    ctx.strokeStyle = 'rgba(120,105,80,.16)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      var y = 386 + i * 22;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    drawWalkable();
  }

  function drawDesk(x, y) {
    ctx.fillStyle = '#B08F63';
    ctx.beginPath();
    ctx.moveTo(x - 34, y); ctx.lineTo(x + 34, y); ctx.lineTo(x + 28, y - 11); ctx.lineTo(x - 28, y - 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x - 29, y, 6, 20);
    ctx.fillRect(x + 23, y, 6, 20);
  }

  function paintHome() {
    var night = world.variant === 'night';
    var wallG = ctx.createLinearGradient(0, 0, 0, 376);
    wallG.addColorStop(0, night ? '#6E6252' : '#EDE0C6');
    wallG.addColorStop(1, night ? '#4E4740' : '#D8C9AB');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, W, 376);

    // 窗
    ctx.fillStyle = night ? '#26324A' : '#B7CBDD';
    ctx.fillRect(640, 96, 180, 130);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 6;
    ctx.strokeRect(640, 96, 180, 130);

    // 门
    ctx.fillStyle = night ? '#5A4632' : '#9A7B52';
    ctx.fillRect(84, 176, 108, 200);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 5;
    ctx.strokeRect(84, 176, 108, 200);
    ctx.fillStyle = '#D8C48A';
    ctx.beginPath();
    ctx.arc(176, 282, 5, 0, Math.PI * 2);
    ctx.fill();

    // 电视柜与电视
    ctx.fillStyle = '#7C6244';
    ctx.fillRect(300, 232, 190, 16);
    ctx.fillStyle = '#3A3A3A';
    ctx.fillRect(330, 160, 128, 74);
    ctx.fillStyle = night ? '#5D6C7E' : '#8FA8B8';
    ctx.fillRect(338, 168, 112, 58);

    // 挂历
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(566, 130, 58, 76);
    ctx.strokeStyle = '#B9A888';
    ctx.lineWidth = 2;
    ctx.strokeRect(566, 130, 58, 76);
    ctx.strokeStyle = PALETTE.scarf;
    ctx.beginPath();
    ctx.arc(595, 168, 15, 0, Math.PI * 2);
    ctx.stroke();

    // 沙发
    ctx.fillStyle = night ? '#5C4A46' : '#8E6A5C';
    roundRect(742, 214, 150, 118, 12);
    ctx.fill();
    ctx.fillStyle = night ? '#6E5A55' : '#A58172';
    roundRect(752, 238, 130, 56, 8);
    ctx.fill();

    // 饭桌
    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.ellipse(432, 392, 78, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(416, 392, 10, 40);
    ctx.fillRect(440, 392, 10, 40);
    ctx.fillStyle = '#F2EEDF';
    ctx.beginPath();
    ctx.ellipse(432, 388, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6E8B57';
    ctx.beginPath();
    ctx.arc(428, 386, 7, 0, Math.PI * 2);
    ctx.arc(438, 390, 5, 0, Math.PI * 2);
    ctx.fill();

    // 书桌与摊开的田字格
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(252, 366, 136, 26);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(252, 366, 136, 8);
    ctx.fillRect(264, 392, 10, 14);
    ctx.fillRect(366, 392, 10, 14);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(286, 350, 64, 22);
    ctx.strokeStyle = 'rgba(120,105,80,.5)';
    ctx.lineWidth = 1;
    for (var g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(286, 354 + g * 6);
      ctx.lineTo(350, 354 + g * 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(232,195,90,.9)';
    ctx.fillRect(356, 344, 8, 20);

    // 地面
    ctx.fillStyle = night ? '#7C7264' : '#CBBEA3';
    ctx.fillRect(0, 376, W, H - 376);
    ctx.fillStyle = night ? '#5C544A' : '#B7A88A';
    ctx.fillRect(0, 368, W, 10);
    ctx.strokeStyle = 'rgba(90,78,58,.16)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 6; i++) {
      var y = 398 + i * 24;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    if (night) {
      var dark = ctx.createLinearGradient(0, 0, W, H);
      dark.addColorStop(0, 'rgba(38,48,74,.40)');
      dark.addColorStop(1, 'rgba(26,32,52,.52)');
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, W, H);
      var lamp = ctx.createRadialGradient(320, 378, 10, 320, 378, 250);
      lamp.addColorStop(0, 'rgba(242,179,91,.42)');
      lamp.addColorStop(1, 'rgba(242,179,91,0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(60, 120, 620, H - 120);
    } else {
      var dusk = ctx.createLinearGradient(0, 0, W, H);
      dusk.addColorStop(0, 'rgba(242,179,91,.20)');
      dusk.addColorStop(1, 'rgba(181,84,59,.12)');
      ctx.fillStyle = dusk;
      ctx.fillRect(0, 0, W, H);
    }

    drawWalkable();
  }

  function paintStreet() {
    var sky = ctx.createLinearGradient(0, 0, 0, 386);
    sky.addColorStop(0, '#F2B35B');
    sky.addColorStop(0.55, '#E39A5C');
    sky.addColorStop(1, '#B5543B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 386);

    // 远处教学楼
    ctx.fillStyle = 'rgba(181,84,59,.55)';
    ctx.fillRect(0, 150, 300, 140);
    ctx.fillStyle = 'rgba(255,246,224,.45)';
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < 4; c++) {
        ctx.fillRect(24 + c * 64, 178 + r * 52, 34, 30);
      }
    }

    // 小卖部
    ctx.fillStyle = '#C9B79A';
    ctx.fillRect(372, 96, 316, 200);
    ctx.fillStyle = PALETTE.brick;
    ctx.fillRect(372, 96, 316, 22);
    ctx.fillStyle = '#8B6F49';
    ctx.fillRect(392, 124, 276, 26);
    ctx.fillStyle = PALETTE.chalk;
    ctx.font = '16px "Kaiti SC","STKaiti",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('小 卖 部', 530, 138);

    // 玻璃柜台
    ctx.fillStyle = 'rgba(214,236,240,.85)';
    ctx.fillRect(404, 296, 264, 88);
    ctx.strokeStyle = '#7C6244';
    ctx.lineWidth = 4;
    ctx.strokeRect(404, 296, 264, 88);
    // 棒棒糖桶
    ctx.fillStyle = '#D6DEE3';
    ctx.beginPath();
    ctx.ellipse(470, 300, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    var candy = ['#E7A0B0', '#E8C35A', '#E58A3A'];
    for (var i = 0; i < 3; i++) {
      ctx.strokeStyle = '#F4F1E6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(456 + i * 14, 300);
      ctx.lineTo(462 + i * 14, 264);
      ctx.stroke();
      ctx.fillStyle = candy[i];
      ctx.beginPath();
      ctx.arc(462 + i * 14, 258, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // 柜台里的糖
    for (var j = 0; j < 8; j++) {
      ctx.fillStyle = candy[j % 3];
      ctx.beginPath();
      ctx.arc(548 + (j % 4) * 24, 332 + Math.floor(j / 4) * 26, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 篮球场栅栏与球架
    ctx.strokeStyle = 'rgba(60,60,60,.55)';
    ctx.lineWidth = 3;
    for (var k = 0; k < 9; k++) {
      ctx.beginPath();
      ctx.moveTo(720 + k * 26, 214);
      ctx.lineTo(720 + k * 26, 330);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(716, 220); ctx.lineTo(950, 220);
    ctx.moveTo(716, 326); ctx.lineTo(950, 326);
    ctx.stroke();
    ctx.strokeStyle = '#4A4A4A';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(868, 330); ctx.lineTo(868, 190);
    ctx.stroke();
    ctx.fillStyle = '#F4F1E6';
    ctx.fillRect(836, 178, 64, 42);
    ctx.strokeStyle = '#C8322B';
    ctx.strokeRect(846, 196, 30, 22);

    // 路灯
    ctx.strokeStyle = '#4A4A4A';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(150, 400); ctx.lineTo(150, 210);
    ctx.moveTo(150, 214); ctx.lineTo(196, 214);
    ctx.stroke();
    ctx.fillStyle = 'rgba(242,179,91,.95)';
    ctx.beginPath();
    ctx.arc(202, 216, 12, 0, Math.PI * 2);
    ctx.fill();
    var glow = ctx.createRadialGradient(202, 216, 6, 202, 216, 110);
    glow.addColorStop(0, 'rgba(242,179,91,.34)');
    glow.addColorStop(1, 'rgba(242,179,91,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(202, 216, 110, 0, Math.PI * 2);
    ctx.fill();

    // 地面
    ctx.fillStyle = '#B9B2A4';
    ctx.fillRect(0, 386, W, H - 386);
    ctx.fillStyle = '#948C7E';
    ctx.fillRect(0, 378, W, 10);
    ctx.strokeStyle = 'rgba(70,64,54,.18)';
    ctx.lineWidth = 2;
    for (var m = 0; m < 5; m++) {
      var gy = 404 + m * 26;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    drawWalkable();
  }

  var PAINTERS = {
    classroom: paintClassroom,
    home: paintHome,
    street: paintStreet
  };

  /* ---------------- 角色 ---------------- */

  function drawQChar(x, y, charKey, dir, walk) {
    var ch = CHARS[charKey] || CHARS.classmate;
    var bob = Math.sin(walk * 1.1) * 1.8;
    var swing = Math.sin(walk * 1.1) * 5;

    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y + bob);

    // 腿
    ctx.strokeStyle = '#3A3A3A';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -20); ctx.lineTo(-6 + swing, -2);
    ctx.moveTo(6, -20); ctx.lineTo(6 - swing, -2);
    ctx.stroke();

    // 身体
    ctx.fillStyle = ch.body;
    roundRect(-16, -54, 32, 35, 9);
    ctx.fill();

    // 红领巾
    ctx.fillStyle = ch.scarf;
    ctx.beginPath();
    ctx.moveTo(-9, -54); ctx.lineTo(9, -54); ctx.lineTo(0, -43);
    ctx.closePath();
    ctx.fill();

    // 手臂
    ctx.strokeStyle = ch.body;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-15, -47); ctx.lineTo(-20, -30 + swing * 0.6);
    ctx.moveTo(15, -47); ctx.lineTo(20, -30 - swing * 0.6);
    ctx.stroke();

    // 头
    ctx.fillStyle = ch.skin;
    ctx.beginPath();
    ctx.arc(0, -68, 16, 0, Math.PI * 2);
    ctx.fill();

    // 头发
    ctx.fillStyle = ch.hair;
    if (dir === 'up') {
      ctx.beginPath();
      ctx.arc(0, -68, 16.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -71, 16.5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fill();
      // 眼睛
      ctx.fillStyle = '#2B2B2B';
      var eyeDx = dir === 'left' ? -3 : (dir === 'right' ? 3 : 0);
      ctx.beginPath();
      ctx.arc(-6 + eyeDx, -66, 2, 0, Math.PI * 2);
      ctx.arc(6 + eyeDx, -66, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 班长袖章
    if (ch.accent) {
      ctx.fillStyle = ch.accent;
      ctx.fillRect(11, -50, 8, 5);
    }

    ctx.restore();
  }

  function drawNpc(e) {
    drawQChar(e.x, e.y, e.char || 'classmate', e.dir || 'down', e.walk || 0);
    pill(e.label, e.x, e.y - 92, { font: 12, border: 'rgba(63,111,181,.45)' });
    if (e.id === world.awaitId) drawMarker(e.x, e.y, e.y - 122);
  }

  function drawPropMarker(e) {
    var isTarget = e.id === world.awaitId;
    if (!isTarget) {
      if (dist(world.player.x, world.player.y, e.x, e.y) > 150) return;
      pill(e.label, e.x, e.y - 58, { font: 12, bg: 'rgba(247,244,236,.66)', color: '#6B6B6B' });
      return;
    }
    pill(e.label, e.x, e.y - 58, { font: 13, border: '#E8C35A', color: '#2B2B2B' });
    drawMarker(e.x, e.y, e.y - 104);
  }

  function drawMarker(x, baseY, bangY) {
    var pulse = 0.5 + 0.5 * Math.sin(world.time * 4);
    ctx.save();
    ctx.strokeStyle = 'rgba(232,195,90,' + (0.35 + pulse * 0.5) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, baseY - 4, 26 + pulse * 8, 9 + pulse * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#E8C35A';
    ctx.font = 'bold 20px "PingFang SC",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('!', x, bangY - pulse * 6);
    ctx.restore();
  }

  /* ---------------- 渲染 ---------------- */

  function render() {
    ctx.clearRect(0, 0, W, H);
    var painter = PAINTERS[world.sceneId] || paintClassroom;
    painter();

    var list = [];
    for (var i = 0; i < world.entities.length; i++) {
      list.push({ e: world.entities[i], y: world.entities[i].y });
    }
    list.push({ player: true, y: world.player.y });
    list.sort(function (a, b) { return a.y - b.y; });

    for (var j = 0; j < list.length; j++) {
      var item = list[j];
      if (item.player) {
        drawQChar(world.player.x, world.player.y, 'fangluo', world.player.dir, world.player.walk);
      } else if (item.e.kind === 'npc') {
        drawNpc(item.e);
      } else {
        drawPropMarker(item.e);
      }
    }

    // 舞台四周轻微压暗，模拟布景
    var vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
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
    p.walk = p.moving ? p.walk + dt * 11 : p.walk * 0.6;

    for (var i = 0; i < world.entities.length; i++) {
      var e = world.entities[i];
      if (!e.tween) continue;
      var tw = e.tween;
      tw.t += dt;
      var k = Math.min(1, tw.t / (tw.dur / 1000));
      e.x = tw.x0 + (tw.x1 - tw.x0) * k;
      e.y = tw.y0 + (tw.y1 - tw.y0) * k;
      e.dir = tw.x1 >= tw.x0 ? 'right' : 'left';
      e.walk = (e.walk || 0) + dt * 11;
      if (k >= 1) {
        e.tween = null;
        e.walk = 0;
        if (tw.resolve) tw.resolve();
      }
    }
  }

  /* ---------------- 输入 ---------------- */

  function toLogical(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H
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
        text = t.kind === 'npc' ? ('与 ' + t.label + ' 交谈') : ('查看 ' + t.label);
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
    update(dt);
    render();
    updateHint();
    window.requestAnimationFrame(loop);
  }

  /* ---------------- 对外接口 ---------------- */

  function loadScene(sceneId, opts) {
    opts = opts || {};
    var def = SCENES[sceneId];
    if (!def) return;
    world.sceneId = sceneId;
    world.variant = opts.variant || 'day';
    world.entities = def.props.map(function (p) {
      return {
        id: p.id, kind: 'prop', label: p.label, look: p.look,
        x: p.x, y: p.y, walk: 0
      };
    });
    world.moveTarget = null;
    world.pendingId = null;
    world.awaitId = null;
    world.awaitResolve = null;
    var spawn = opts.spawn || def.spawn;
    world.player.x = spawn.x;
    world.player.y = spawn.y;
    world.player.dir = 'down';
    world.player.walk = 0;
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
    if (objective) setObjective(objective);
    return new Promise(function (resolve) {
      world.awaitResolve = resolve;
    });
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

  window.requestAnimationFrame(loop);

  return {
    loadScene: loadScene,
    add: add,
    remove: remove,
    walkTo: walkTo,
    awaitTarget: awaitTarget,
    setObjective: setObjective,
    setLocked: setLocked,
    playerPos: playerPos
  };
})();
