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
  },

  /* 第一章其余场景：底图复用现有三张（LOCATIONS 的 9 张独立底图尚未补齐），
     只换道具、NPC 与场景名。art 指向复用底图，artVariant 指定时段。 */
  exam: {
    name: '二班教室 · 考场',
    art: 'classroom', artVariant: 'day',
    floor: { x0: 96, x1: 866, y0: 366, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '监考讲台', x: 486, y: 358, look: '赵永刚把卷子按考场号分成三摞。' },
      { id: 'chart', label: '考场表', x: 424, y: 352, look: '07、08、09 连号。你在 08。' },
      { id: 'backdoor', label: '后门阴影', x: 838, y: 350, look: '后门半开，光进不来。' }
    ]
  },
  corridor: {
    name: '教学楼 · 走廊',
    art: 'classroom', artVariant: 'day',
    floor: { x0: 90, x1: 872, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'window', label: '窗', x: 126, y: 330, look: '窗外是操场，跑道被晒得发白。' },
      { id: 'chart', label: '公告栏', x: 424, y: 352, look: '公告栏贴着月考考场安排。' },
      { id: 'backdoor', label: '后门', x: 838, y: 350, look: '后门通着楼梯间，风从那儿过。' }
    ]
  },
  library: {
    name: '县图书馆 · 阅览室',
    art: 'classroom', artVariant: 'evening',
    floor: { x0: 96, x1: 866, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'table', label: '长桌', x: 430, y: 404, look: '长桌上摊着奥数书和一摞草稿纸。' },
      { id: 'shelf', label: '书架', x: 700, y: 368, look: '书架最下层是漫画，借书卡还是手写的。' },
      { id: 'chart', label: '借书处', x: 220, y: 352, look: '借书处窗口贴着一张“保持安静”。' }
    ]
  },
  court: {
    name: '篮球场',
    art: 'street', artVariant: 'day',
    floor: { x0: 80, x1: 886, y0: 386, y1: 500 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'hoop', label: '球架', x: 706, y: 386, look: '球架的铁圈有点歪，篮板上的白漆掉了角。' },
      { id: 'bench', label: '长椅', x: 250, y: 398, look: '长椅上放着半瓶汽水和一个瘪掉的球。' },
      { id: 'lamp', label: '路灯', x: 150, y: 388, look: '路灯还亮着，白天也没关。' }
    ]
  },
  palace: {
    name: '少年宫 · 中庭',
    art: 'classroom', artVariant: 'day',
    floor: { x0: 100, x1: 862, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'bench', label: '长椅', x: 300, y: 404, look: '中庭的长椅被晒得发烫。' },
      { id: 'podium', label: '台阶', x: 486, y: 358, look: '台阶上散着几张琴谱。' },
      { id: 'window', label: '紫藤', x: 126, y: 330, look: '紫藤爬过半面墙，蝉声从叶子里漏下来。' }
    ]
  },
  clinic: {
    name: '街角诊所',
    art: 'street', artVariant: 'dusk',
    floor: { x0: 90, x1: 872, y0: 386, y1: 500 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'bed', label: '诊床', x: 300, y: 396, look: '白布单洗得发灰，边角掖得很齐。' },
      { id: 'counter', label: '诊台', x: 620, y: 396, look: '诊台上摆着听诊器和一只搪瓷盘。' },
      { id: 'lamp', label: '门口', x: 150, y: 388, look: '门口三级台阶，路灯刚好照到第二级。' }
    ]
  }
};

/* 称呼阶段（暂定口径 T-01，待用户复核）：STORY 的 ±1 = 在意度 ±5 分，
   阶段由阈值 15/30/45/60 推导；第一章阶段上限 2，第三章起开放 3。 */
var REL_STEP = 5;
var REL_THRESH = [15, 30, 45, 60];
var REL_META = {
  chu:   { name: '楚涵雅', stages: ['略感嫌弃', '同桌而已', '认可', '在意'] },
  qing:  { name: '苏小晴', stages: ['新来的', '糖友', '同盟', '一辈子的好朋友'] },
  wen:   { name: '温书瑶', stages: ['同学', '拉链之恩', '我们的秘密', '同桌'] },
  zhang: { name: '张伟',   stages: ['新来的', '方洛', '洛哥', '洛哥'] }
};

/* 第一章日历（REQUIREMENTS 附录 A 推定表）与相邻故事日之间的过场上课日数 */
var CHAPTER_DAYS = {
  1:  { date: '9 月 1 日',  week: '三', skip: 0 },
  2:  { date: '9 月 2 日',  week: '四', skip: 0 },
  3:  { date: '9 月 5 日',  week: '日', skip: 1 },
  4:  { date: '9 月 6 日',  week: '一', skip: 0 },
  5:  { date: '9 月 10 日', week: '五', skip: 3 },
  6:  { date: '9 月 11 日', week: '六', skip: 0 },
  7:  { date: '9 月 13 日', week: '一', skip: 0 },
  8:  { date: '9 月 18 日', week: '六', skip: 4 },
  9:  { date: '9 月 29 日', week: '三', skip: 7 },
  10: { date: '9 月 30 日', week: '四', skip: 0 }
};

function makeState() {
  return {
    day: 1,
    chapter: 1,
    date: '9 月 1 日',
    weekday: '三',
    flags: {},
    rel: { chu: 0, qing: 0, zhang: 0, wen: 0 },
    wallet: { coin: 0, change: 5 },
    items: {},
    changes: [],
    exp: 0,
    moments: {},
    monthGoal: null,
    km: 0,
    piano: 0,
    todayCheckin: false,
    lastRoutine: null,
    routine: {},
    exam: { math: 0, english: 0, chinese: 0, total: 0, rank: null, zero: false },
    task: { done: null },
    settled: {},
    chapterDone: false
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

  /* d 以 STORY 的「±1」计，内部折算成 ±5 在意度分 */
  rel: function (name, d) {
    this.s.rel[name] = (this.s.rel[name] || 0) + d * REL_STEP;
    return this.s.rel[name];
  },

  score: function (name) {
    return this.s.rel[name] || 0;
  },

  stage: function (name) {
    var v = this.score(name);
    var st = 0;
    for (var i = 0; i < REL_THRESH.length; i++) {
      if (v >= REL_THRESH[i]) st = i + 1;
    }
    /* 第一章阶段上限 2，第三章起开放 3（T-01 暂定口径） */
    return Math.min(st, (this.s.chapter || 1) >= 3 ? 3 : 2);
  },

  relText: function (name) {
    var m = REL_META[name];
    return m ? m.stages[this.stage(name)] : String(this.stage(name));
  },

  relLog: function (name) {
    var m = REL_META[name];
    if (!m) return '';
    return m.name + '：在意度 ' + this.score(name) + '（' + this.relText(name) + '）';
  },

  moment: function (key, title) {
    if (this.s.moments[key]) return false;
    this.s.moments[key] = title || key;
    return true;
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
