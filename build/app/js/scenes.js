'use strict';

/* HD2D 场景层：每屏 480×270，拆成远景 / 中景 / 地面带 / 前景遮挡 / 自发光 五张，
   供 stage.js 按景深合成。砖块对齐 16px，接缝用 dither 收边（ART_DIRECTION 7.1–7.2）。
   所有坐标是 480×270 空间；角色的玩法坐标仍是 960×540，运行时除以 2 对齐。 */

var SceneArt = (function () {
  var C = PIX.C;
  var rect = PIX.rect;
  var dither = PIX.dither;
  var newCanvas = PIX.newCanvas;

  function layer() {
    var cv = newCanvas(480, 270);
    return { cv: cv, g: cv.getContext('2d') };
  }

  /* 课桌连椅子：桌面 40×3，前面板与两条腿，椅子在桌后 */
  function desk(g, x, yBase) {
    var w = 40;
    rect(g, x - 7, yBase - 18, 15, 7, C.wood2);
    rect(g, x - 7, yBase - 18, 15, 1, C.wood3);
    rect(g, x - 7, yBase - 11, 15, 2, C.wood1);
    rect(g, x - w / 2, yBase - 12, w, 3, C.wood4);
    rect(g, x - w / 2, yBase - 9, w, 2, C.wood3);
    rect(g, x - w / 2 + 2, yBase - 7, w - 4, 6, C.wood2);
    rect(g, x - w / 2 + 2, yBase - 7, w - 4, 1, C.wood3);
    rect(g, x - w / 2 + 3, yBase - 1, 3, 1, C.wood1);
    rect(g, x + w / 2 - 6, yBase - 1, 3, 1, C.wood1);
  }

  /* ---------- 教室 ---------- */

  function classroom(variant) {
    var evening = variant === 'evening' || variant === 'autumn';
    var seated = variant === 'seated';
    var training = variant === 'training';
    var autumn = variant === 'autumn';
    var far = layer();
    var mid = layer();
    var floor = layer();
    var fore = layer();
    var emit = layer();

    /* 远景：窗外（只在窗洞里露出来） */
    var fg = far.g;
    rect(fg, 0, 0, 480, 270, C.glass1);
    /* 天空 */
    rect(fg, 0, 0, 480, 44, C.white2);
    rect(fg, 0, 44, 480, 20, C.glass1);
    dither(fg, 0, 0, 480, 64, C.white3, 4);
    /* 对面教学楼 */
    rect(fg, 0, 64, 480, 62, C.brick1);
    rect(fg, 0, 64, 480, 3, C.brick3);
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < 6; c++) {
        rect(fg, 8 + c * 40, 74 + r * 26, 22, 16, C.dusk2);
        rect(fg, 8 + c * 40, 74 + r * 26, 22, 2, C.white2);
        rect(fg, 8 + c * 40, 74 + r * 26, 2, 16, C.white1);
      }
    }
    rect(fg, 0, 126, 480, 60, C.brick0);
    /* 梧桐树冠 */
    rect(fg, -14, 96, 140, 76, C.green1);
    rect(fg, -4, 84, 104, 16, C.green2);
    rect(fg, 14, 74, 66, 12, C.green3);
    dither(fg, -14, 96, 140, 76, C.green0, 2);
    rect(fg, 34, 150, 10, 70, C.wood1);
    rect(fg, 37, 150, 3, 70, C.wood2);
    if (evening) dither(fg, 0, 0, 480, 270, 'rgba(242,179,91,.45)', 2);

    /* 中景：墙、窗框、黑板、公告栏、吊灯 */
    var mg = mid.g;
    rect(mg, 0, 0, 480, 181, C.wallS3);
    dither(mg, 0, 0, 480, 70, C.wallS2, 6);
    dither(mg, 0, 100, 480, 40, C.wallS2, 4);
    /* 卫生墙 */
    rect(mg, 0, 150, 480, 31, C.board2);
    rect(mg, 0, 148, 480, 2, C.board1);
    dither(mg, 0, 152, 480, 26, C.board1, 4);
    /* 吊顶与日光灯 */
    rect(mg, 0, 0, 480, 8, C.wallS1);
    rect(mg, 0, 8, 480, 1, C.wallS0);
    [96, 248, 400].forEach(function (lx) {
      rect(mg, lx - 32, 13, 64, 4, C.white2);
      rect(mg, lx - 30, 17, 60, 2, C.sys2);
      rect(mg, lx - 2, 8, 4, 5, C.metal1);
    });

    /* 窗洞（clearRect 露出远景） */
    mg.clearRect(8, 40, 96, 100);
    rect(mg, 4, 36, 104, 4, C.wood3);
    rect(mg, 4, 140, 104, 4, C.wood3);
    rect(mg, 4, 36, 4, 108, C.wood2);
    rect(mg, 104, 36, 4, 108, C.wood2);
    rect(mg, 54, 40, 4, 100, C.wood2);
    rect(mg, 8, 88, 96, 4, C.wood2);
    rect(mg, 6, 40, 2, 100, C.wood4);
    rect(mg, 2, 140, 108, 3, C.wood4);
    rect(mg, 2, 143, 108, 2, C.wood1);
    /* 窗帘（暖色，冷色只留给系统面板） */
    rect(mg, 0, 34, 14, 90, C.wallS1);
    rect(mg, 0, 34, 14, 2, C.wallS2);
    rect(mg, 100, 34, 12, 90, C.wallS1);

    /* 黑板 */
    rect(mg, 144, 22, 212, 102, C.wood2);
    rect(mg, 144, 22, 212, 3, C.wood3);
    rect(mg, 148, 26, 204, 94, C.board1);
    dither(mg, 148, 26, 204, 34, C.board0, 2);
    /* 板书：日期与作业 */
    rect(mg, 160, 38, 34, 2, C.chalk0);
    rect(mg, 198, 38, 16, 2, C.chalk0);
    rect(mg, 160, 44, 62, 1, C.chalk0);
    rect(mg, 160, 48, 44, 1, C.chalk0);
    rect(mg, 160, 58, 74, 1, C.chalk0);
    rect(mg, 160, 62, 52, 1, C.chalk0);
    rect(mg, 160, 66, 66, 1, C.chalk0);
    /* 数学题（32.8 × 25） */
    rect(mg, 274, 40, 16, 1, C.chalk1);
    rect(mg, 274, 45, 22, 1, C.chalk1);
    rect(mg, 274, 50, 5, 1, C.chalk1);
    rect(mg, 282, 50, 7, 1, C.chalk1);
    rect(mg, 292, 48, 5, 5, C.chalk1);
    rect(mg, 276, 58, 26, 1, C.chalk0);
    rect(mg, 276, 63, 16, 1, C.chalk0);
    /* 值日生 */
    rect(mg, 160, 84, 18, 1, C.chalk0);
    rect(mg, 184, 84, 12, 1, C.chalk0);
    /* 501：黑板换成集训名单／十六进二（CHAPTER2_DESIGN 3.4.4） */
    if (training) {
      rect(mg, 160, 78, 72, 2, C.chalk1);
      rect(mg, 160, 84, 40, 1, C.chalk0);
      rect(mg, 160, 88, 56, 1, C.chalk0);
      rect(mg, 160, 92, 32, 1, C.chalk0);
    }
    /* 粉笔槽 */
    rect(mg, 148, 120, 204, 4, C.wood3);
    rect(mg, 148, 120, 204, 1, C.wood4);
    rect(mg, 166, 118, 10, 2, C.chalk1);
    rect(mg, 180, 118, 8, 2, C.chalk0);
    rect(mg, 196, 118, 6, 2, C.red2);

    /* 公告栏 */
    rect(mg, 364, 38, 94, 60, C.wood2);
    rect(mg, 366, 40, 90, 56, C.wood4);
    dither(mg, 366, 40, 90, 56, C.wood3, 4);
    rect(mg, 372, 46, 26, 18, C.white2);
    rect(mg, 372, 46, 26, 1, C.white0);
    rect(mg, 404, 48, 22, 14, C.white1);
    rect(mg, 434, 46, 16, 20, C.red2);
    rect(mg, 374, 70, 34, 14, C.white2);
    rect(mg, 414, 72, 30, 12, C.white1);
    rect(mg, 374, 74, 26, 1, C.sys2);
    rect(mg, 374, 78, 20, 1, C.sys2);
    /* 墙上的时钟（放在窗上方的空墙，避免压住窗框） */
    rect(mg, 120, 14, 20, 20, C.wood2);
    rect(mg, 122, 16, 16, 16, C.white2);
    rect(mg, 123, 17, 14, 14, C.white1);
    rect(mg, 121, 15, 18, 1, C.wood3);
    /* 表盘：12 / 3 / 6 / 9 四个刻度，时针分针从圆心出发 */
    rect(mg, 129, 17, 2, 1, C.metal2);
    rect(mg, 136, 23, 1, 2, C.metal2);
    rect(mg, 129, 30, 2, 1, C.metal2);
    rect(mg, 123, 23, 1, 2, C.metal2);
    rect(mg, 130, 18, 1, 6, C.ink);
    rect(mg, 131, 24, 4, 1, C.ink);
    rect(mg, 129, 23, 2, 2, C.red1);

    /* 地面带：水磨石大砖，直缝 */
    var gg = floor.g;
    rect(gg, 0, 181, 480, 89, C.floor3);
    for (var ty = 181; ty < 270; ty += 24) rect(gg, 0, ty, 480, 1, C.floor2);
    for (var tx = 0; tx < 480; tx += 32) rect(gg, tx, 181, 1, 89, C.floor2);
    /* 窗光落地：2px 阶梯，不用满屏散点 */
    rect(gg, 12, 181, 206, 66, 'rgba(255,217,160,.10)');
    rect(gg, 20, 185, 190, 58, 'rgba(255,217,160,.10)');
    rect(gg, 30, 190, 172, 50, 'rgba(255,217,160,.12)');
    rect(gg, 44, 196, 146, 42, 'rgba(255,217,160,.10)');
    /* 墙根接触阴影与接缝收边：8px 暗色 + dither（ART_DIRECTION 7.2） */
    rect(gg, 0, 181, 480, 8, C.floor1);
    dither(gg, 0, 183, 480, 8, C.floor0, 2);
    dither(gg, 0, 205, 480, 65, C.floor2, 6);
    /* 后墙一排课桌（贴着墙根，走道留空）；换座后改成两排同桌布局 */
    if (training) {
      /* 501 集训室：三人桌 4 张 + 双人桌 2 张（CHAPTER2_DESIGN 3.4.4，列 x=96/232/368） */
      function deskN(gx, colX, rowY, n) {
        for (var di = 0; di < n; di++) desk(gx, colX + (di - (n - 1) / 2) * 40, rowY);
      }
      [206, 228].forEach(function (rowY) {
        deskN(gg, 96, rowY, 3);
        deskN(gg, 232, rowY, 3);
        deskN(gg, 368, rowY, 2);
      });
    } else if (seated) {
      [92, 172, 252, 332, 412, 492].forEach(function (x) {
        desk(gg, x, 202);
        desk(gg, x + 40, 202);
      });
      [112, 192, 272, 352, 432].forEach(function (x) {
        desk(gg, x, 226);
        desk(gg, x + 40, 226);
      });
    } else {
      [56, 120, 184, 304, 368, 432].forEach(function (x) { desk(gg, x, 204); });
    }

    /* 前景：近处桌角 */
    var og = fore.g;
    rect(og, -12, 236, 112, 40, C.wood2);
    rect(og, -12, 236, 112, 4, C.wood4);
    rect(og, -12, 240, 112, 2, C.wood3);
    rect(og, 96, 236, 4, 40, C.wood1);
    rect(og, 6, 226, 64, 10, C.wood3);
    rect(og, 8, 226, 60, 2, C.wood4);
    rect(og, 8, 231, 60, 1, C.wood2);
    rect(og, 376, 242, 124, 34, C.wood2);
    rect(og, 376, 242, 124, 4, C.wood4);
    rect(og, 376, 246, 124, 2, C.wood3);
    /* 深秋变体（CHAPTER2_DESIGN 5.1 允许 LUT + 落叶前景顶替）：只换色与前景，不改透视 */
    if (autumn) {
      rect(og, 0, 0, 480, 270, 'rgba(242,179,91,.10)');
      var leaves = [[34, 248], [58, 262], [92, 252], [126, 266], [300, 250], [336, 258], [404, 264], [438, 252]];
      for (var lf = 0; lf < leaves.length; lf++) {
        rect(og, leaves[lf][0], leaves[lf][1], 3, 2, lf % 2 ? C.gold2 : C.brick2);
        rect(og, leaves[lf][0] + 2, leaves[lf][1] + 1, 2, 1, C.brick1);
      }
    }

    /* 自发光：窗光、灯管 */
    var eg = emit.g;
    rect(eg, 8, 40, 96, 100, C.sun3);
    [96, 248, 400].forEach(function (lx) { rect(eg, lx - 32, 13, 64, 4, C.white3); });
    dither(eg, 0, 181, 480, 44, C.sun3, 4);

    return {
      far: far.cv, mid: mid.cv, floor: floor.cv, fore: fore.cv, emit: emit.cv,
      /* 体积光：3 层 30° 斜向（水平偏移 = 总落差 × tan30），叠加 12%–14%（AD-15.4.1） */
      beams: [{ x: 40, y: 44, w: 96, h: 96, dx: 130, dy: 130, a: 0.14 },
              { x: 28, y: 60, w: 62, h: 80, dx: 118, dy: 124, a: 0.13 },
              { x: 62, y: 40, w: 58, h: 92, dx: 134, dy: 140, a: 0.12 }],
      dust: true,
      vignette: evening ? 0.18 : 0.16,
      bloom: 0.30
    };
  }

  /* ---------- 家 · 客厅 ---------- */

  function home(variant) {
    var night = variant === 'night';
    var far = layer();
    var mid = layer();
    var floor = layer();
    var fore = layer();
    var emit = layer();

    /* 远景：窗外街道（只在窗洞里可见） */
    var fg = far.g;
    if (night) {
      rect(fg, 0, 0, 480, 270, C.dusk0);
      rect(fg, 0, 0, 480, 60, C.dusk1);
      rect(fg, 0, 60, 480, 70, C.dusk0);
      /* 月亮 */
      rect(fg, 356, 52, 16, 16, C.white2);
      rect(fg, 352, 56, 24, 8, C.white2);
      rect(fg, 360, 48, 8, 24, C.white2);
      dither(fg, 344, 44, 40, 40, 'rgba(238,242,246,.45)', 2);
      /* 对面楼的窗灯 */
      rect(fg, 0, 130, 480, 80, C.dusk0);
      var lit = [[18, 136], [52, 148], [96, 134], [140, 152], [186, 138], [232, 150], [268, 136]];
      lit.forEach(function (p) { rect(fg, p[0], p[1], 7, 6, C.gold2); });
    } else {
      rect(fg, 0, 0, 480, 270, C.sun2);
      rect(fg, 0, 0, 480, 46, C.sun3);
      rect(fg, 0, 46, 480, 40, C.sun2);
      rect(fg, 0, 86, 480, 46, C.sun1);
      rect(fg, 0, 132, 480, 138, C.sun0);
      dither(fg, 0, 0, 480, 120, C.sun3, 2);
      /* 对面砖楼与屋顶 */
      rect(fg, 6, 96, 150, 60, C.brick1);
      rect(fg, 6, 96, 150, 3, C.brick2);
      for (var r = 0; r < 2; r++) {
        for (var c = 0; c < 4; c++) rect(fg, 16 + c * 36, 104 + r * 24, 16, 12, C.sun2);
      }
      rect(fg, 170, 110, 90, 46, C.brick0);
      rect(fg, 176, 110, 20, 6, C.brick1);
      /* 电线与树 */
      rect(fg, 0, 88, 480, 1, C.metal0);
      rect(fg, 280, 84, 70, 44, C.green0);
      rect(fg, 292, 76, 46, 12, C.green1);
      dither(fg, 280, 84, 70, 44, C.green1, 4);
    }

    var wall = night ? C.wallH1 : C.wallH3;

    /* 中景：墙、窗、门、电视、挂历、沙发 */
    var mg = mid.g;
    rect(mg, 0, 0, 480, 187, wall);
    dither(mg, 0, 0, 480, 60, night ? C.wallH0 : C.wallH2, 4);
    rect(mg, 0, 0, 480, 7, night ? C.wallH0 : C.wallH2);
    rect(mg, 0, 183, 480, 4, night ? C.wallH0 : C.wallH1);
    rect(mg, 0, 150, 480, 2, night ? C.wood0 : C.wood2);

    /* 窗 */
    mg.clearRect(320, 44, 90, 68);
    rect(mg, 314, 38, 102, 6, C.wood2);
    rect(mg, 314, 108, 102, 6, C.wood2);
    rect(mg, 314, 38, 6, 76, C.wood2);
    rect(mg, 410, 38, 6, 76, C.wood2);
    rect(mg, 362, 44, 4, 64, C.wood2);
    rect(mg, 320, 74, 90, 4, C.wood2);
    rect(mg, 312, 110, 106, 4, C.wood3);
    rect(mg, 310, 114, 110, 2, C.wood1);
    /* 窗帘 */
    rect(mg, 298, 32, 18, 86, night ? C.brick0 : C.red2);
    rect(mg, 298, 32, 18, 2, night ? C.brick1 : C.red1);
    rect(mg, 414, 32, 18, 86, night ? C.brick0 : C.red2);
    rect(mg, 414, 32, 18, 2, night ? C.brick1 : C.red1);

    /* 门 */
    rect(mg, 38, 88, 62, 99, C.wood1);
    rect(mg, 42, 92, 54, 91, night ? C.wood1 : C.wood3);
    rect(mg, 46, 100, 46, 34, night ? C.wood0 : C.wood2);
    rect(mg, 46, 140, 46, 34, night ? C.wood0 : C.wood2);
    rect(mg, 84, 132, 4, 4, C.gold2);
    rect(mg, 36, 84, 66, 5, C.wood2);
    rect(mg, 36, 86, 66, 2, C.wood3);

    /* 电视柜与电视 */
    rect(mg, 142, 126, 104, 8, C.wood2);
    rect(mg, 142, 126, 104, 2, C.wood3);
    rect(mg, 148, 134, 92, 14, C.wood1);
    rect(mg, 156, 134, 2, 14, C.wood0);
    rect(mg, 230, 134, 2, 14, C.wood0);
    rect(mg, 158, 74, 78, 52, C.metal0);
    rect(mg, 162, 78, 70, 44, night ? C.dusk1 : C.dusk2);
    for (var sl = 80; sl < 122; sl += 4) rect(mg, 164, sl, 66, 1, night ? C.dusk0 : C.dusk1);
    rect(mg, 196, 66, 2, 9, C.metal1);
    rect(mg, 180, 62, 32, 2, C.metal1);
    rect(mg, 174, 62, 2, 4, C.metal1);
    rect(mg, 216, 62, 2, 4, C.metal1);
    /* 搪瓷缸与遥控器 */
    rect(mg, 236, 118, 11, 8, C.white2);
    rect(mg, 237, 120, 9, 3, C.red1);
    rect(mg, 150, 121, 12, 3, C.metal1);

    /* 挂历 */
    rect(mg, 286, 128, 34, 48, C.white2);
    rect(mg, 286, 128, 34, 7, C.red1);
    rect(mg, 290, 139, 26, 30, C.white1);
    for (var gd = 0; gd < 5; gd++) {
      for (var gw = 0; gw < 4; gw++) rect(mg, 293 + gw * 6, 142 + gd * 6, 2, 2, C.sys2);
    }
    /* 红圈：月考 */
    rect(mg, 290, 164, 26, 1, C.red1);
    rect(mg, 290, 170, 26, 1, C.red1);
    rect(mg, 290, 164, 1, 7, C.red1);
    rect(mg, 315, 164, 1, 7, C.red1);

    /* 沙发 */
    var sofaBase = night ? C.brick0 : C.brick1;
    var sofaLit = night ? C.brick1 : C.brick2;
    var sofaTop = night ? C.brick1 : C.brick3;
    rect(mg, 350, 122, 126, 58, sofaBase);
    rect(mg, 350, 106, 126, 18, sofaLit);
    rect(mg, 350, 106, 126, 3, sofaTop);
    rect(mg, 358, 124, 110, 32, sofaLit);
    dither(mg, 358, 124, 110, 32, night ? C.brick0 : C.brick1, 4);
    rect(mg, 342, 122, 10, 58, C.wood1);
    rect(mg, 474, 122, 10, 58, C.wood1);
    rect(mg, 342, 122, 10, 3, C.wood2);
    rect(mg, 474, 122, 10, 3, C.wood2);
    rect(mg, 350, 172, 126, 8, C.wood1);
    /* 靠垫 */
    rect(mg, 366, 128, 20, 14, night ? C.brick1 : C.gold2);
    rect(mg, 366, 128, 20, 2, night ? C.brick2 : C.gold3);
    rect(mg, 440, 130, 20, 12, night ? C.sys0 : C.sys1);
    /* 墙上的相框 */
    rect(mg, 96, 60, 30, 22, C.wood2);
    rect(mg, 98, 62, 26, 18, night ? C.sys0 : C.glass1);
    rect(mg, 104, 68, 8, 10, C.green1);

    /* 地面带：水磨石 */
    var gg = floor.g;
    var fbase = night ? C.floor1 : C.floor3;
    rect(gg, 0, 187, 480, 83, fbase);
    for (var gy = 187; gy < 270; gy += 24) rect(gg, 0, gy, 480, 1, night ? C.floor0 : C.floor2);
    for (var gx = 0; gx < 480; gx += 32) rect(gg, gx, 187, 1, 83, night ? C.floor0 : C.floor2);
    var spots = [[30, 200], [64, 214], [110, 196], [150, 230], [196, 210], [240, 244],
                 [286, 202], [330, 228], [376, 198], [420, 236], [462, 210], [90, 250], [268, 258]];
    spots.forEach(function (s) {
      rect(gg, s[0], s[1], 2, 2, night ? C.floor0 : C.floor1);
      rect(gg, s[0] + 3, s[1] + 2, 1, 1, night ? C.floor0 : C.floor2);
    });
    rect(gg, 0, 187, 480, 8, night ? C.floor0 : C.floor2);
    dither(gg, 0, 189, 480, 8, night ? C.dusk0 : C.floor1, 2);

    /* 前景：椅背一角 */
    var og = fore.g;
    rect(og, -10, 230, 76, 40, night ? C.wood1 : C.wood2);
    rect(og, -10, 230, 76, 4, night ? C.wood2 : C.wood3);
    rect(og, 2, 222, 52, 10, night ? C.wood1 : C.wood3);
    rect(og, 2, 222, 52, 2, C.wood4);
    rect(og, 406, 244, 90, 26, night ? C.wood1 : C.wood2);
    rect(og, 406, 244, 90, 3, C.wood3);

    /* 自发光 */
    var eg = emit.g;
    if (night) {
      rect(eg, 320, 44, 90, 68, C.sys2);
      rect(eg, 162, 78, 70, 44, C.ice1);
      dither(eg, 162, 78, 70, 44, C.white2, 8);
      dither(eg, 130, 200, 200, 50, C.gold2, 8);
    } else {
      rect(eg, 320, 44, 90, 68, C.sun3);
      dither(eg, 162, 78, 70, 44, C.glass0, 8);
    }

    /* 时段氛围：夜色压暗，傍晚加暖 */
    if (night) {
      mg.fillStyle = 'rgba(30,38,62,.42)';
      mg.fillRect(0, 0, 480, 187);
      gg.fillStyle = 'rgba(30,38,62,.40)';
      gg.fillRect(0, 187, 480, 83);
      /* 灯下的一块地面光：2px 阶梯而不是渐变 */
      rect(gg, 120, 193, 240, 70, 'rgba(242,179,91,.10)');
      rect(gg, 134, 197, 212, 62, 'rgba(242,179,91,.10)');
      rect(gg, 150, 201, 180, 54, 'rgba(242,179,91,.12)');
      rect(gg, 172, 206, 136, 44, 'rgba(242,179,91,.12)');
    } else {
      mg.fillStyle = 'rgba(242,179,91,.10)';
      mg.fillRect(0, 0, 480, 187);
      gg.fillStyle = 'rgba(242,179,91,.08)';
      gg.fillRect(0, 187, 480, 83);
    }

    return {
      far: far.cv, mid: mid.cv, floor: floor.cv, fore: fore.cv, emit: emit.cv,
      beams: night ? null : [{ x: 320, y: 44, w: 90, h: 68, dx: -126, dy: 150, a: 0.12 }],
      dust: false,
      vignette: night ? 0.22 : 0.18,
      bloom: night ? 0.24 : 0.28
    };
  }

  /* ---------- 街道 · 校门口 ---------- */

  function street(variant) {
    var far = layer();
    var mid = layer();
    var floor = layer();
    var fore = layer();
    var emit = layer();

    var fg = far.g;
    /* 夕阳天空 */
    rect(fg, 0, 0, 480, 196, C.sun2);
    rect(fg, 0, 0, 480, 34, C.sun3);
    rect(fg, 0, 34, 480, 34, C.sun2);
    rect(fg, 0, 68, 480, 40, '#E7A158');
    rect(fg, 0, 108, 480, 40, C.sun1);
    rect(fg, 0, 148, 480, 48, C.sun0);
    dither(fg, 0, 40, 480, 80, C.sun3, 2);
    /* 云 */
    rect(fg, 60, 40, 60, 8, C.sun3);
    rect(fg, 74, 34, 36, 8, C.sun3);
    rect(fg, 300, 62, 72, 7, '#FFE7B8');
    /* 太阳贴地平线 */
    rect(fg, 348, 104, 40, 34, C.sun3);
    rect(fg, 342, 110, 52, 24, C.sun3);
    rect(fg, 356, 96, 24, 48, C.sun3);
    dither(fg, 330, 92, 76, 52, '#FFF3C4', 2);
    /* 远处教学楼与树 */
    rect(fg, 0, 118, 158, 78, C.brick0);
    rect(fg, 0, 118, 158, 3, C.brick1);
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 4; c++) {
        rect(fg, 8 + c * 36, 128 + r * 22, 18, 12, C.sun2);
        rect(fg, 8 + c * 36, 128 + r * 22, 18, 1, C.sun3);
      }
    }
    rect(fg, 116, 92, 82, 30, C.green0);
    rect(fg, 128, 84, 58, 12, C.green1);
    rect(fg, 46, 100, 56, 24, C.green0);
    rect(fg, 52, 94, 42, 8, C.green1);
    rect(fg, 448, 112, 40, 88, C.green0);
    dither(fg, 448, 112, 40, 88, C.green1, 4);

    /* 中景：小卖部、球场围栏、电线杆 */
    var mg = mid.g;
    /* 小卖部楼体 */
    rect(mg, 182, 42, 168, 152, C.wallS2);
    rect(mg, 182, 42, 168, 6, C.brick2);
    rect(mg, 182, 42, 168, 2, C.brick3);
    dither(mg, 182, 48, 168, 40, C.wallS1, 4);
    /* 招牌 */
    rect(mg, 196, 56, 140, 26, C.wood1);
    rect(mg, 198, 58, 136, 22, C.wood2);
    rect(mg, 198, 58, 136, 2, C.wood3);
    rect(mg, 206, 66, 24, 7, C.chalk1);
    rect(mg, 224, 68, 6, 3, C.chalk1);
    rect(mg, 242, 66, 24, 7, C.chalk1);
    rect(mg, 260, 68, 6, 3, C.chalk1);
    rect(mg, 278, 66, 24, 7, C.chalk1);
    rect(mg, 296, 68, 6, 3, C.chalk1);
    rect(mg, 322, 64, 8, 10, C.red2);
    /* 卷帘门 */
    rect(mg, 194, 94, 62, 78, C.metal1);
    for (var sl = 98; sl < 170; sl += 6) rect(mg, 194, sl, 62, 1, C.metal0);
    rect(mg, 194, 94, 62, 2, C.metal2);
    rect(mg, 194, 94, 2, 78, C.metal2);
    /* 窗 */
    rect(mg, 266, 94, 72, 42, C.glass0);
    rect(mg, 266, 94, 72, 2, C.white2);
    rect(mg, 300, 94, 2, 42, C.wood2);
    rect(mg, 266, 114, 72, 2, C.wood2);
    rect(mg, 264, 92, 76, 3, C.wood1);
    rect(mg, 264, 136, 76, 3, C.wood1);
    /* 楼体与地面的接触阴影 */
    rect(mg, 182, 182, 168, 5, C.wood0);
    dither(mg, 182, 184, 168, 5, C.wood0, 2);

    /* 篮球场围栏 */
    rect(mg, 356, 74, 124, 3, C.metal1);
    rect(mg, 356, 166, 124, 3, C.metal1);
    for (var fx = 360; fx < 480; fx += 14) {
      rect(mg, fx, 76, 2, 90, C.metal1);
      rect(mg, fx, 76, 1, 90, C.metal2);
    }
    /* 球架 */
    rect(mg, 430, 88, 4, 82, C.metal0);
    rect(mg, 414, 82, 40, 24, C.white2);
    rect(mg, 414, 82, 40, 2, C.white0);
    rect(mg, 424, 94, 18, 10, C.red2);
    rect(mg, 428, 104, 10, 2, C.red1);

    /* 电线杆与电线 */
    rect(mg, 30, 30, 9, 168, C.wood1);
    rect(mg, 32, 30, 3, 168, C.wood2);
    rect(mg, 14, 44, 42, 3, C.wood1);
    rect(mg, 18, 52, 34, 2, C.wood1);
    rect(mg, 0, 46, 30, 1, C.metal0);
    rect(mg, 76, 48, 108, 1, C.metal0);

    /* 地面：水泥路 */
    var gg = floor.g;
    rect(gg, 0, 190, 480, 80, C.stone2);
    rect(gg, 0, 190, 480, 3, C.stone3);
    for (var gy = 202; gy < 270; gy += 22) rect(gg, 0, gy, 480, 1, C.stone1);
    for (var gx = 0; gx < 480; gx += 48) rect(gg, gx, 190, 1, 80, C.stone1);
    dither(gg, 0, 190, 480, 20, C.stone3, 2);
    /* 路缘与人行道砖 */
    rect(gg, 0, 186, 480, 4, C.stone1);
    rect(gg, 0, 186, 480, 1, C.stone3);
    for (var px = 0; px < 480; px += 16) rect(gg, px, 190, 1, 10, C.stone1);
    /* 店门口暖光地面 */
    dither(gg, 190, 194, 150, 30, 'rgba(242,179,91,.55)', 2);
    /* 楼体与路面接缝：8px 暗色收边 + dither（ART_DIRECTION 7.2） */
    rect(gg, 0, 186, 480, 8, C.stone1);
    dither(gg, 0, 188, 480, 8, C.stone0, 2);

    /* 前景：垃圾桶与栏杆一角 */
    var og = fore.g;
    rect(og, 338, 216, 42, 54, C.green1);
    rect(og, 336, 212, 46, 6, C.green2);
    rect(og, 342, 224, 34, 2, C.green0);
    rect(og, 342, 232, 34, 2, C.green0);
    rect(og, -8, 240, 118, 30, C.stone1);
    rect(og, -8, 240, 118, 3, C.stone3);
    for (var px2 = -6; px2 < 110; px2 += 12) rect(og, px2, 243, 2, 27, C.metal1);

    /* 自发光：店里灯光、橱窗与路灯 */
    var eg = emit.g;
    rect(eg, 194, 94, 62, 78, C.gold2);
    dither(eg, 194, 94, 62, 78, C.sun3, 6);
    rect(eg, 266, 94, 72, 42, C.sun3);
    rect(eg, 338, 96, 8, 56, C.gold2);
    rect(eg, 80, 110, 20, 12, C.gold2);
    rect(eg, 84, 107, 12, 4, C.gold3);

    return {
      far: far.cv, mid: mid.cv, floor: floor.cv, fore: fore.cv, emit: emit.cv,
      beams: null,
      dust: false,
      vignette: 0.18,
      bloom: 0.30
    };
  }

  var BUILDERS = { classroom: classroom, home: home, street: street };

  /* ---------- 医务室与门口长廊（第三章唯一新底图，CHAPTER3_DESIGN 5.1） ----------
     门框在 x=336–344，左为室内（病床、药柜、搪瓷弯盘），右为门外长廊（长椅）。
     ART_DIRECTION 20.1／20.2 的四层 PNG 已入 assets/scenes/ 并在 sceneassets.js 的
     PREFIX 里登记为 infirmary，运行时优先用 PNG；本函数只在 PNG 缺失时兜底。 */  function infirmary(variant) {
    var evening = variant === 'evening' || variant === 'dusk' || variant === 'sunset';
    var far = layer();
    var mid = layer();
    var floor = layer();
    var fore = layer();
    var emit = layer();

    /* 远景：长廊尽头的窗与树影 */
    var fg = far.g;
    rect(fg, 0, 0, 480, 270, C.glass1);
    rect(fg, 376, 26, 96, 96, C.white2);
    rect(fg, 376, 26, 96, 10, C.white3);
    rect(fg, 376, 74, 96, 48, C.green1);
    rect(fg, 392, 60, 28, 20, C.green2);
    rect(fg, 428, 54, 30, 26, C.green3);
    dither(fg, 376, 26, 96, 96, C.glass0, 4);

    /* 中景：室内墙、卫生墙、红十字、门框、长廊墙 */
    var mg = mid.g;
    rect(mg, 0, 0, 480, 182, C.wallS2);
    dither(mg, 0, 0, 480, 60, C.wallS1, 6);
    rect(mg, 0, 150, 480, 32, C.board2);
    rect(mg, 0, 148, 480, 2, C.board1);
    dither(mg, 0, 152, 480, 28, C.board1, 4);
    /* 室内顶灯 */
    rect(mg, 88, 10, 72, 5, C.white2);
    rect(mg, 92, 15, 64, 2, C.sys2);
    /* 白大褂挂钩与红十字牌 */
    rect(mg, 52, 46, 40, 40, C.white2);
    rect(mg, 54, 48, 36, 36, C.white3);
    rect(mg, 70, 54, 6, 24, C.red1);
    rect(mg, 61, 63, 24, 6, C.red1);
    rect(mg, 52, 86, 40, 2, C.sys1);
    /* 输液架 */
    rect(mg, 296, 40, 2, 120, C.metal1);
    rect(mg, 288, 40, 18, 2, C.metal2);
    rect(mg, 290, 42, 6, 12, C.white3);
    /* 室内外分界的门框（336–344） */
    rect(mg, 332, 22, 12, 160, C.wood2);
    rect(mg, 332, 22, 12, 3, C.wood4);
    rect(mg, 336, 24, 4, 154, C.wood0);
    /* 门外长廊：墙裙与长窗 */
    rect(mg, 344, 0, 136, 182, C.wallS1);
    dither(mg, 344, 30, 136, 50, C.wallS2, 4);
    rect(mg, 344, 150, 136, 32, C.board1);
    mg.clearRect(376, 26, 96, 96);
    rect(mg, 370, 20, 108, 4, C.wood3);
    rect(mg, 370, 122, 108, 4, C.wood3);
    rect(mg, 370, 20, 4, 106, C.wood2);
    rect(mg, 474, 20, 4, 106, C.wood2);
    rect(mg, 402, 24, 3, 98, C.wood2);
    rect(mg, 448, 24, 3, 98, C.wood2);
    /* 走廊尽头那扇门 */
    rect(mg, 424, 54, 24, 96, C.wood2);
    rect(mg, 426, 56, 20, 92, C.wood3);
    rect(mg, 430, 58, 12, 50, C.glass1);
    rect(mg, 442, 104, 3, 3, C.gold2);

    /* 地面：室内浅色地胶，门外水泥长廊 */
    var gg = floor.g;
    rect(gg, 0, 182, 480, 88, C.stone2);
    rect(gg, 0, 182, 480, 2, C.stone3);
    for (var gy = 196; gy < 270; gy += 22) rect(gg, 0, gy, 336, 1, C.stone1);
    for (var gx = 24; gx < 336; gx += 48) rect(gg, gx, 182, 1, 88, C.stone1);
    dither(gg, 0, 182, 336, 24, C.stone3, 2);
    rect(gg, 336, 182, 144, 88, C.stone1);
    for (var cx = 344; cx < 480; cx += 24) rect(gg, cx, 182, 1, 88, C.stone0);
    rect(gg, 336, 182, 4, 88, C.stone0);

    /* 前景：门框遮挡与墙角 */
    var og = fore.g;
    rect(og, -10, 236, 60, 34, C.wallS1);
    rect(og, -10, 236, 60, 3, C.wallS2);

    var eg = emit.g;
    rect(eg, 376, 26, 96, 96, evening ? C.sun2 : C.white3);
    if (evening) dither(eg, 376, 26, 96, 96, C.sun3, 4);
    rect(eg, 88, 10, 72, 5, C.sys3);

    if (evening) {
      mg.fillStyle = 'rgba(242,179,91,.14)';
      mg.fillRect(0, 0, 480, 182);
      gg.fillStyle = 'rgba(242,179,91,.10)';
      gg.fillRect(0, 182, 480, 88);
    }

    return {
      far: far.cv, mid: mid.cv, floor: floor.cv, fore: fore.cv, emit: emit.cv,
      beams: [{ x: 376, y: 26, w: 96, h: 96, dx: -92, dy: 150, a: 0.10 }],
      dust: true,
      vignette: 0.20,
      bloom: 0.30
    };
  }

  BUILDERS.infirmary = infirmary;  var CACHE = {};

  /* 辉光亮度阈值 0.66（AD-15.4.1）：自发光层只留真正发亮的部分 */
  function thresholdEmit(cv, cut) {
    var g = cv.getContext('2d');
    var img;
    try {
      img = g.getImageData(0, 0, cv.width, cv.height);
    } catch (e) {
      return cv;
    }
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      var lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      if (lum < cut) {
        d[i + 3] = 0;
      } else {
        /* 阈值以上按超出量压一档，避免整块发光 */
        var k = Math.min(1, (lum - cut) / (1 - cut) + 0.35);
        d[i + 3] = Math.round(d[i + 3] * k);
      }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  function build(sceneId, variant, winter) {
    var key = sceneId + '|' + variant + (winter ? '|w' : '');
    if (CACHE[key]) return CACHE[key];
    /* 16.10–16.12 的四层底图优先；教室与考场仍用程序化底图。
       第四章的冬季变体由 SceneAssets 在母图上派生（有正式冬图时自动顶替）。 */
    var extPrefix = window.SceneAssets && SceneAssets.prefixFor(sceneId);
    var out = (extPrefix && SceneAssets.build(extPrefix, variant, winter)) || (BUILDERS[sceneId] || classroom)(variant);
    out.farBlur = PIX.blurCopy(out.far, 1.4);
    out.midBlur = PIX.blurCopy(out.mid, 0.6);
    out.foreBlur = PIX.blurCopy(out.fore, 2.0);
    var small = scaleDown(thresholdEmit(out.emit, 0.66), 4);
    out.emitSmall = PIX.blurCopy(small, 5);
    out.emitSmall3 = PIX.blurCopy(small, 3);
    CACHE[key] = out;
    return out;
  }

  function scaleDown(src, k) {
    var cv = newCanvas(Math.max(1, Math.floor(src.width / k)), Math.max(1, Math.floor(src.height / k)));
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, cv.width, cv.height);
    return cv;
  }

  return { build: build };
})();
