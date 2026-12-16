'use strict';

/* 第一章灰盒 · 数据层
   镜头按 2.5D 舞台式落地：每场一张固定背景 + 画面下部一条地面带，
   角色只在地面带内四向走动，按脚点 y 排序。所有图形都是占位绘制。 */

var PALETTE = {
  paper: '#F7F4EC',
  ink: '#2B2B2B',
  wall: '#E8DCC4',
  wallDark: '#D2C4A6',
  floor: '#CBBEA3',
  board: '#2F4F43',
  chalk: '#F4F1E6',
  wood: '#A98B60',
  woodDark: '#8B6F49',
  brick: '#B5543B',
  uniform: '#3F6FB5',
  scarf: '#C8322B',
  sunset: '#F2B35B',
  dusk: '#3B4A6B',
  system: '#8FA8B8',
  systemLight: '#D6DEE3'
};

var CHARS = {
  fangluo:   { name: '方洛',   body: '#3F6FB5', hair: '#2B2B2B', skin: '#F6DCC4', scarf: '#C8322B' },
  zhangwei:  { name: '张伟',   body: '#E58A3A', hair: '#2B2B2B', skin: '#F6DCC4', scarf: '#C8322B' },
  chuhanya:  { name: '楚涵雅', body: '#3F6FB5', hair: '#2B2B2B', skin: '#F8E3CD', scarf: '#C8322B', accent: '#E7A0B0' },
  suxiaoqing:{ name: '苏小晴', body: '#C68B59', hair: '#2B2B2B', skin: '#C68B59', scarf: '#C8322B' },
  laodaye:   { name: '老大爷', body: '#8FA8B8', hair: '#D6DEE3', skin: '#EBD3B8', scarf: '#C8322B' },
  baba:      { name: '爸爸',   body: '#5F6B7A', hair: '#2B2B2B', skin: '#F0D6BC', scarf: '#C8322B' },
  mama:      { name: '妈妈',   body: '#B5543B', hair: '#3A2B2B', skin: '#F0D6BC', scarf: '#C8322B' },
  wang:      { name: '王建国', body: '#6E6A5E', hair: '#3A3A3A', skin: '#EFD3B6', scarf: '#C8322B' },
  classmate: { name: '同学',   body: '#7A6A5A', hair: '#2B2B2B', skin: '#F0D6BC', scarf: '#C8322B' }
};

/* floor：地面带（可走范围）。spawn：进场脚点。props：该场固定地标，脚点参与纵深排序。 */
var SCENES = {
  classroom: {
    name: '三年级一班教室',
    floor: { x0: 96, x1: 866, y0: 366, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '讲台', x: 486, y: 358, look: '讲台上半捆新书，最上面那本缺了一角。' },
      { id: 'board', label: '黑板', x: 486, y: 300, look: '黑板上写着：九月一日。值日生：楚涵雅。' },
      { id: 'window', label: '窗', x: 126, y: 330, look: '窗外是梧桐，蝉声一直没停。' }
    ]
  },
  home: {
    name: '家 · 客厅',
    floor: { x0: 84, x1: 878, y0: 376, y1: 496 },
    spawn: { x: 520, y: 478 },
    props: [
      { id: 'door', label: '门口', x: 150, y: 402, look: '楼道里的声控灯亮了一下。' },
      { id: 'table', label: '饭桌', x: 430, y: 404, look: '饭桌上有一盘苦瓜，还冒着热气。' },
      { id: 'desk', label: '书桌', x: 320, y: 406, look: '书桌。田字格作业本摊开着，铅笔还没削。' },
      { id: 'calendar', label: '挂历', x: 606, y: 320, look: '挂历上红圈圈着：9 月 29 日　月考。' }
    ]
  },
  street: {
    name: '街道 · 校门口',
    floor: { x0: 72, x1: 890, y0: 386, y1: 500 },
    spawn: { x: 320, y: 476 },
    props: [
      { id: 'counter', label: '小卖部', x: 520, y: 396, look: '玻璃柜台里插着一把棒棒糖。塑料桶上贴着一张小纸条。' },
      { id: 'lamp', label: '路灯', x: 150, y: 388, look: '路灯刚亮，蚊子在光里打转。' }
    ]
  }
};

function makeState() {
  return {
    day: 1,
    date: '9 月 1 日',
    flags: {},
    rel: { chu: 0, qing: 0, zhang: 0, wen: 0 },
    wallet: { coin: 0, change: 5 },
    items: {},
    changes: []
  };
}

var State = {
  s: makeState(),

  reset: function () {
    this.s = makeState();
    this.sync();
  },

  snapshot: function () {
    return JSON.parse(JSON.stringify(this.s));
  },

  restore: function (snap) {
    this.s = JSON.parse(JSON.stringify(snap));
    this.sync();
  },

  flag: function (k, v) {
    this.s.flags[k] = (v === undefined) ? true : v;
  },

  get: function (k) {
    return this.s.flags[k];
  },

  rel: function (name, d) {
    this.s.rel[name] = (this.s.rel[name] || 0) + d;
  },

  coin: function (n) {
    this.s.wallet.coin = Math.round((this.s.wallet.coin + n) * 10) / 10;
    this.sync();
  },

  change: function (n) {
    this.s.wallet.change += n;
    this.sync();
  },

  item: function (name, n) {
    var num = this.s.items[name] || 0;
    this.s.items[name] = Math.max(0, num + (n === undefined ? 1 : n));
    this.sync();
  },

  log: function (text) {
    this.s.changes.push(text);
  },

  sync: function () {
    if (window.UI && UI.sync) UI.sync();
  }
};
