'use strict';

/* 第四章灰盒 · 长廊与冬雪（第 28–31 日 · 原著第 49–52 章 · 第一部收尾）
   节点、抉择、数值与验收口径取自 design/CHAPTER4_DESIGN.md；
   台词按 design/CHARACTERS.md 的口吻与红线写，规则只认 design/GAME_DESIGN.md。
   22 个主干节点（D28-01～D31-03）、17 条增补节拍（D28-A01～D31-A04）、
   糖果瓶三选一、期末赌约兑现、一月月结（无月目标行）、第一部结算卡与六条判词。
   本章不发新任务、不设十二月与一月月目标；冬季五屏、6 套冬装与 18 格道具
   已接 ART_DIRECTION 21 的正式资产（assets/scenes/scene-<prefix>-winter-layer-*.png、
   assets/ch4/），任一层 404 时回落到程序化派生。 */

var Chapter4 = (function () {

  /* 过场日上课日数（CHAPTER4_DESIGN 2.1）：合计 36 个上课日，无自动训练与练琴 */
  var SKIP_PLAN = {
    28: { checkin: 20 },
    29: { checkin: 0 },
    30: { checkin: 14 },
    31: { checkin: 2 }
  };

  var CANDY = {
    mind: { id: '智力', text: '五感更清，记东西更快。' },
    body: { id: '体魄', text: '跑起来更稳，不容易累。' },
    face: { id: '外貌', text: '镜子里的自己，顺眼一点。' }
  };

  function rows(items) {
    return items.map(function (it) {
      return '<div class="panel-row"><span>' + it[0] + '</span><b>' + it[1] + '</b></div>';
    }).join('');
  }

  function relLine(name) {
    var s = State.score(name);
    return s === null ? State.relText(name) : State.relText(name) + '（' + s + '）';
  }

  /* 第四章只收不扩：上限沿用第三章（全部 3），+1 到顶时数值不变、反馈交给演出 */
  function relGain(name, target, label, extra) {
    var before = State.stage(name);
    var after = State.rel(name, 1, target);
    var line = (after === before && before >= 3)
      ? label + '：' + State.relText(name) + ' 已在上限、数值不变'
      : label + '；' + State.relLog(name);
    State.log(line + (extra ? '；' + extra : ''));
    return after;
  }

  function optional() {
    return UI.isOptionalOn();
  }

  function momentNum() {
    var m = State.s.moments || {};
    var n = 0;
    ['moment1', 'moment2', 'moment3', 'moment4'].forEach(function (k) { if (m[k]) n++; });
    return n;
  }

  function momentTitle(i) {
    var t = (State.s.moments || {})['moment' + i];
    return t || '';
  }

  function itemsText() {
    var list = Object.keys(State.s.items).filter(function (k) { return State.s.items[k] > 0; });
    return list.length ? list.map(function (k) { return k + ' ×' + State.s.items[k]; }).join('、') : '空';
  }

  function candyText() {
    var v = State.get('糖果瓶');
    return v && v !== '未获得' ? v + '瓶' : '未集齐';
  }

  function taskRows() {
    var t = State.s.tasks || {};
    var school = (State.s.task && State.s.task.done === true) ? '达成' : '未达成';
    return [
      ['学业的起点', school],
      ['崭露头角', t.emerge === '达成' ? '达成' : (t.emerge || '未达成')],
      ['更进一步', t.further === '达成' ? '达成' : (t.further || '未达成')],
      ['少年意气强体魄', t.body === '达成' ? '达成' : (t.body || '未达成')]
    ];
  }

  function taskCount() {
    return taskRows().filter(function (r) { return r[1] === '达成'; }).length;
  }

  function missingTask() {
    var miss = taskRows().filter(function (r) { return r[1] !== '达成'; });
    return miss.length ? miss[0][0] : '';
  }

  function taskText() {
    var done = taskRows().filter(function (r) { return r[1] === '达成'; });
    return done.length ? done.map(function (r) { return r[0]; }).join('；') : '—';
  }

  /* 判词（CHAPTER4_DESIGN 6.5／T-CH4-05）：任务数 → 赌约 → 时刻张数 */
  function verdict() {
    var n = taskCount();
    if (n <= 2) return '平凡的完美人生';
    if (n === 3) return '差一口气';
    if (State.get('赌约结果') === '输') return '听话的同桌';
    var m = momentNum();
    if (m >= 4) return '夏明翰最强小学生';
    if (m >= 2) return '并肩的学期';
    return '一个人的第一名';
  }

  /* ---------------- 日初：过场日结算 + 日初状态 ---------------- */

  async function preface(day) {
    var def = CHAPTER4_DAYS[day];
    State.s.chapter = 4;
    State.s.tasks = State.s.tasks || {};
    State.s.settled = State.s.settled || {};
    State.s.day = day;
    State.s.date = def.date;
    State.s.weekday = def.week;
    State.s.changes = [];
    State.s.todayCheckin = false;
    UI.day('第' + day + '日 · ' + def.date);
    UI.sync();
    Stage.setObjective('');

    var plan = SKIP_PLAN[day] || { checkin: 0 };
    var key = 'c4-day-' + day;
    var gains = [];
    if (!State.s.settled[key]) {
      var contract = State.get('契约');
      var checkin = contract === '双人' || contract === '只苏' ||
        State.s.lastRoutine === '写作业' || State.s.lastRoutine === '背课文';
      if (checkin && plan.checkin > 0) {
        var coin = Math.round(plan.checkin * 0.1 * 10) / 10;
        State.coin(coin);
        State.s.exp += plan.checkin;
        State.log('过场打卡 ' + plan.checkin + ' 个上课日：硬币 +' + coin.toFixed(1) + '、经验 +' + plan.checkin);
        gains.push(['过场打卡 · ' + plan.checkin + ' 个上课日', '硬币 +' + coin.toFixed(1) + '、经验 +' + plan.checkin]);
      }
      /* 十二月与一月都不设月目标：过场日没有自动训练、没有自动练琴 */
      State.s.settled[key] = true;
    }

    if (day > 28) await UI.fade('第' + day + '日 · ' + def.date, 620, 'bell');

    if (gains.length) {
      await UI.panel({
        title: '过场日',
        tag: '自动结算 · 第' + day + '日前',
        body: rows(gains) + '<p class="panel-note">已记录结算日期，重进同一天不会重复发奖。</p>',
        actions: [{ text: '知道了', value: 'ok' }]
      });
    }
  }

  /* ---------------- 日末辅导手册（无任务行更新） ---------------- */

  async function summary(day) {
    Stage.setObjective('');
    await UI.fade('日末 · 辅导手册', 560, 'chapter');
    var changeLines = State.s.changes.length
      ? State.s.changes.map(function (t) { return '<div class="panel-row"><span>' + t + '</span></div>'; }).join('')
      : '<div class="panel-row"><span>无</span></div>';

    await UI.panel({
      title: '辅导手册',
      tag: '第' + day + '日 · 日末',
      body: rows([
        ['姓名', '方洛'],
        ['年龄', '9 岁'],
        ['学习', 'S'],
        ['运动', State.s.km >= 50 ? 'A-' : (State.s.km >= 30 ? 'B+' : 'B')],
        ['相貌', 'B+'],
        ['当前任务', taskText()],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['书包', itemsText()],
        ['十一月目标', State.s.monthGoal === 'arts' ? '德艺双馨（结课考后已结算）'
          : (State.s.monthGoal === 'body' ? '百步穿杨与矫健身姿' : (State.s.monthGoal === 'books' ? '知书达理' : '未选'))],
        ['练琴', State.s.piano + ' 次'],
        ['完美时刻', momentNum() + ' / 4'],
        ['糖果瓶', candyText()],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['周薇', relLine('zhou')]
      ]) + '<div class="panel-sub">今日变化</div>' + changeLines +
        '<p class="panel-note">本章不发新任务、不设十二月与一月月目标；已按约定在日初自动存档。</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });
    State.log('第' + day + '日结束');
  }

  async function dayEnd(day) {
    await Chapter1.routine(day);
    await summary(day);
  }

  /* ---------------- 限时抄写（GAME_DESIGN 3.9 的第 8 种小游戏） ---------------- */

  /* 48 字板书分 6 列；冻僵时落笔窗口更短、每次只抄一个字。借到手套即恢复。 */
  async function copyDrill(gloved) {
    var chars = 0;
    var hits = 0;
    for (var i = 1; i <= 6; i++) {
      var ok = await UI.timing('板书抄写 · 第 ' + i + ' 列（' + chars + ' / 48 字）', {
        delay: 460 + i * 90,
        window: gloved ? 900 : 620
      });
      if (ok) {
        hits++;
        chars += 8;
        await UI.script([{ nar: '抄下来一列。' }]);
      } else {
        chars += gloved ? 4 : 2;
        await UI.script([{ nar: gloved ? '慢了一拍，只抄了半列。' : '手冻僵了，字越写越大。' }]);
      }
      if (i === 3 && optional()) {
        await UI.script([{ nar: '粉笔灰落在袖口，他抬手时留下一道白印。' }]);
      }
    }
    return { hits: hits, chars: Math.min(chars, 48), done: chars >= 48 };
  }

  /* ---------------- 第二十八日 · 大雪（12 月 25 日 周六） ---------------- */

  async function day28() {
    Stage.loadScene('home4', { variant: 'morning', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 160, y: 470 });

    await UI.script([
      { nar: '12 月 25 日，星期六。窗上结了冰花，像谁用针在霜上刻过。' },
      { nar: '客厅里冷，琴已经摆在窗边。' }
    ]);

    /* D28-01 周末照练一小时（演出，不计次数） */
    await Stage.awaitTarget('desk', '走到书桌边练琴');
    await UI.script([
      { nar: '手指按在冰凉的琴弦上，先停了一下，才开始。' },
      { who: '妈妈', text: '手先搓热。' },
      { nar: '琴箱上的漆被手指按出一小块亮。' }
    ]);
    State.flag('清晨练琴', '演出');
    State.log('第 28 日清晨练琴：演出，不计次数');

    /* D28-02 结课考（判定型关键） */
    await UI.fade('上午 · 少年宫', 620);
    Stage.loadScene('palace4', { variant: 'morning', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'teacher', kind: 'npc', char: 'wang', label: '吉他老师', x: 704, y: 440 });

    if (optional() && await Stage.optionalTarget('radiator', '看一眼暖气片上的字（可跳过）', 9000)) {
      await UI.script([
        { nar: '暖气片上有粉笔写的两个字：别靠。字被烤得发黄。' }
      ]);
      State.flag('看过暖气片', '是');
    }

    await Stage.awaitTarget('pianostand', '走到琴架前');
    await UI.script([
      { nar: '琴房里暖气片响了一声。轮到你的时候，先起手，再弹。' },
      { nar: '弹的是练过很多遍的那一首。' }
    ]);
    await UI.timing('结课考 · 起手', { delay: 780, window: 640 });

    var first = State.s.piano >= 8 || State.s.monthGoal === 'arts';
    State.flag('结课考', first ? '第一' : '第三');
    State.log('结课考：' + (first ? '第一' : '第三') + '（练琴 ' + State.s.piano + ' 次）');
    await UI.script([
      { who: '吉他老师', text: first ? '第一。' : '也不错，第三。' },
      { nar: '老师在本子上写了一个字就合上。' }
    ]);

    /* 十一月「德艺双馨」补结算（T-CH3-02／T-CH4-01）：只在结课考后，只发一次 */
    if (State.s.monthGoal === 'arts') {
      var artsDone = first && State.s.piano >= 8;
      State.flag('德艺双馨', artsDone ? '达成' : '未达成');
      if (artsDone && !State.s.tasks.monthPaidNov) {
        State.s.tasks.monthPaidNov = true;
        State.coin(5);
        State.s.exp += 500;
        State.log('十一月月目标「德艺双馨」达成：硬币 +5、经验 +500');
        UI.toast('叮');
        await UI.panel({
          title: '十一月 · 月结补行',
          tag: '第三章月目标 · 结课考后结算',
          body: rows([
            ['德艺双馨', '达成（练琴 ' + State.s.piano + ' / 8 · 结课考第一）'],
            ['奖励', '硬币 +5、经验 +500'],
            ['备注', '第三章月结只记进度，奖励延后到结课考后补发，只发一次']
          ]),
          actions: [{ text: '知道了', value: 'ok' }]
        });
      } else {
        State.log('十一月月目标「德艺双馨」未达成：月结补一行');
        await UI.panel({
          title: '十一月 · 月结补行',
          tag: '第三章月目标 · 结课考后结算',
          body: rows([
            ['德艺双馨', '未达成'],
            ['结课考', first ? '第一' : '第三'],
            ['练琴', State.s.piano + ' / 8 次']
          ]) + '<p class="panel-note">月结补一行，不发奖励；第三是可玩结果，不扣任何数值。</p>',
          actions: [{ text: '知道了', value: 'ok' }]
        });
      }
    } else {
      State.flag('德艺双馨', '不适用');
    }

    /* 傍晚 · 家 */
    await UI.fade('傍晚 · 家', 620);
    Stage.loadScene('home4', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 620, y: 470 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 740, y: 472 });
    Stage.add({ id: 'envelope', kind: 'prop', label: '信封', x: 430, y: 470 });

    /* D28-03 投稿签不签（次级；不写金额与机构） */
    await UI.script([
      { nar: '桌上放着一个信封。拆开是一张纸：稿子入选了，须当面签合同才作数。' },
      { inner: '纸上只有地址和「面签」两个字。' }
    ]);
    if (optional() && await Stage.optionalTarget('envelope', '看一眼纸边上的折印（可跳过）', 9000)) {
      await UI.script([
        { nar: '纸是半页的，边上有一道被反复对折过的印。' }
      ]);
      State.flag('看过折印', '是');
    }
    var post = await UI.choose('信封压在挂历下面。', [
      { text: '作罢', note: '原著' },
      { text: '请爸妈去签' }
    ]);
    if (post === 0) {
      State.flag('投稿', '作罢');
      await UI.script([{ nar: '你把信封压在挂历下面，纸角露出来一点。' }]);
    } else {
      State.flag('投稿', '去签');
      await UI.script([
        { nar: '爸爸把外套一披就出门问地址，妈妈在门口追了一句「带上章」。' },
        { inner: '这一回，换个人去。' }
      ]);
    }
    State.log('投稿：' + State.get('投稿'));

    /* D28-04 她来送彩色铅笔（按阶段分流，不是新抉择） */
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 60, y: 464 });
    await Stage.awaitTarget('chuhanya', '走到门口');
    var chu = State.stage('chu');
    if (optional()) {
      await UI.script([{ nar: '她把铅笔盒在手里转了半圈才递出来，盒子边缘有一道旧划痕。' }]);
    }
    if (chu >= 3) {
      State.flag('铅笔', '送');
      State.flag('不记名', '是');
      await UI.script([
        { who: '楚涵雅', text: '给你。' },
        { who: '楚涵雅', text: '以后，我不记你的名字了。' },
        { nar: '她说完就走，手里没拿本子。' },
        { inner: '本子已经换过新的一页。' },
        { who: '方洛', text: '……哦。' }
      ]);
    } else if (chu === 2) {
      State.flag('铅笔', '送');
      State.flag('不记名', '否');
      await UI.script([
        { who: '楚涵雅', text: '这个给你。' },
        { nar: '她把铅笔盒递过来，说完就走。' }
      ]);
    } else {
      State.flag('铅笔', '未送');
      State.flag('不记名', '否');
      await UI.script([
        { who: '楚涵雅', text: '明天见。' },
        { nar: '她站在门外，说完就下楼了。' }
      ]);
    }
    State.log('彩色铅笔：' + State.get('铅笔') + '；不记名：' + State.get('不记名'));
    Stage.remove('chuhanya');

    /* D28-05 回忆录解锁与糖果瓶三选一（仅 4/4） */
    await memoir();

    /* D28-06 夜：日末 */
    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home4', { variant: 'night', spawn: { x: 470, y: 480 } });
    if (optional()) {
      await UI.script([
        { nar: '手指按在冰凉的琴弦上，先停一下，再开始。' },
        { nar: '窗外的雪落在窗台上，不化。' }
      ]);
    }
    await dayEnd(28);
  }

  /* 回忆录面板：四格按时间排开，第四格之后是空白页；4/4 才出现糖果瓶三选一 */
  async function memoir() {
    var n = momentNum();
    var slots = '';
    for (var i = 1; i <= 4; i++) {
      var t = momentTitle(i);
      slots += t
        ? '<div class="mem-slot">' + t + '</div>'
        : '<div class="mem-slot empty">空</div>';
    }
    var body = '<div class="panel-sub">回忆录 · ' + n + ' / 4</div><div class="mem-grid">' + slots + '</div>';
    if (n >= 4) {
      body += '<p class="panel-note">四张画后面是一页空白。桌上并排放着三只瓶，每瓶五十颗。</p>' +
        '<div class="candy-row">' +
        '<div class="candy"><b>智力</b>五十颗<em>' + CANDY.mind.text + '</em></div>' +
        '<div class="candy"><b>体魄</b>五十颗<em>' + CANDY.body.text + '</em></div>' +
        '<div class="candy"><b>外貌</b>五十颗<em>' + CANDY.face.text + '</em></div>' +
        '</div>' +
        '<button type="button" class="panel-body-btn" disabled>补满 · 2 硬币（第一部内不可用）</button>';
      var v = await UI.panel({
        title: '回忆录',
        tag: '完美人生系统 · 解锁',
        body: body,
        autoClose: 4000,
        anyKeyClose: true,
        hint: '按任意键收起；闲置 4 秒自动关闭。',
        actions: [
          { text: '智力瓶', value: 'mind' },
          { text: '体魄瓶', value: 'body' },
          { text: '外貌瓶', value: 'face' },
          { text: '翻到空白页', value: 'blank', ghost: true },
          { text: '关掉', value: 'close', ghost: true }
        ]
      });
      if (v === 'blank') {
        await blankPage();
        await memoir();
        return;
      }
      if (CANDY[v]) {
        State.flag('糖果瓶', CANDY[v].id);
        State.log('糖果瓶：选 ' + CANDY[v].id + '（第一部内不产生属性变化）');
        await UI.script([
          { nar: '你拿起' + CANDY[v].id + '那只瓶。' },
          { inner: '瓶子在手里，很轻。' }
        ]);
      } else {
        State.log('糖果瓶：未选');
      }
      return;
    }

    /* 不足四张：只展示已收集的画，不给替代奖励、也不提示还差几张 */
    body += '<p class="panel-note">四张画按时间排开，后面是空白的一页。</p>';
    var pick = await UI.panel({
      title: '回忆录',
      tag: '完美人生系统',
      body: body,
      autoClose: 4000,
      anyKeyClose: true,
      hint: '按任意键收起；闲置 4 秒自动关闭。',
      actions: [
        { text: '翻到空白页', value: 'blank' },
        { text: '关掉', value: 'close', ghost: true }
      ]
    });
    if (pick === 'blank') await blankPage();
    if (!State.get('糖果瓶')) State.log('糖果瓶：未获得（时刻 ' + momentNum() + ' / 4）');
  }

  async function blankPage() {
    State.flag('看过空白页', '是');
    await UI.panel({
      title: '回忆录',
      tag: '空白页',
      body: '<div class="mem-grid"><div class="mem-slot empty">空白</div><div class="mem-slot empty">空白</div>' +
        '<div class="mem-slot empty">空白</div><div class="mem-slot empty">空白</div></div>' +
        '<p class="panel-note">纸是白的，什么也没画。</p>',
      autoClose: 4000,
      anyKeyClose: true,
      hint: '按任意键收起；闲置 4 秒自动关闭。',
      actions: [{ text: '合上', value: 'ok' }]
    });
  }

  /* ---------------- 第二十九日 · 烤红薯与手套（12 月 27 日 周一） ---------------- */

  async function day29() {
    Stage.loadScene('classroom4', { variant: 'morning', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 492 });
    Stage.add({ id: 'libo', kind: 'npc', char: 'classmate', label: '李博', x: 250, y: 496 });
    Stage.add({ id: 'newsp', kind: 'prop', label: '报纸', x: 430, y: 470 });

    await UI.script([
      { nar: '12 月 27 日，星期一。教室没有暖气，呵出来的气是白的。' },
      { nar: '早自习，后排忽然一阵骚动。' }
    ]);

    if (optional() && await Stage.optionalTarget('backwindow', '在后窗的雾上补两笔（可跳过）', 9000)) {
      await UI.script([
        { nar: '雾上有人画了个笑脸，又被擦掉一半。你补了两笔。' }
      ]);
      State.flag('画过窗雾', '是');
    }

    /* D29-01 泡泡糖（次级；成人一句说清，不渲染恐慌） */
    await Stage.awaitTarget('libo', '看看后排怎么了');
    await UI.script([
      { nar: '李博捂着嘴站起来，脸都白了。' },
      { who: '李博', text: '完了完了，我是不是要死了。' }
    ]);
    var gum = await UI.choose('他站在座位边上，看着老师。', [
      { text: '告诉他死不了', note: '原著' },
      { text: '陪他去办公室找老师' },
      { text: '看戏' }
    ]);
    if (gum === 0) {
      State.flag('泡泡糖', '说清');
      await UI.script([
        { who: '老师', text: '咽下去就没事，坐下。' },
        { nar: '李博慢慢坐回去，手还捂着嘴。' }
      ]);
    } else if (gum === 1) {
      State.flag('泡泡糖', '陪去');
      await UI.script([
        { nar: '他一路攥着你的袖子，回来时手里多了颗糖。' },
        { who: '李博', text: '洛哥，你救了我。' }
      ]);
    } else {
      State.flag('泡泡糖', '看戏');
      await UI.script([
        { nar: '他站了半节课。老师路过，丢下一句「咽下去就没事」，他才坐下。' }
      ]);
    }
    State.log('泡泡糖：' + State.get('泡泡糖'));

    /* D29-02 烤红薯与「你不怕长冻疮」 */
    Stage.add({ id: 'xiaolin', kind: 'npc', char: 'xiaolin', label: '小林老师', x: 210, y: 452 });
    await Stage.awaitTarget('xiaolin', '去讲台边拿红薯');
    await UI.script([
      { nar: '小林老师拎来一袋烤红薯，报纸包着，一人一个。' },
      { who: '小林老师', text: '都趁热吃，好不好。' }
    ]);
    Stage.remove('xiaolin');
    await Stage.awaitTarget('chuhanya', '回到座位');
    await UI.script([
      { who: '楚涵雅', text: '你不怕长冻疮。' },
      { nar: '她看了一眼你空着的手。' }
    ]);
    var frost = await UI.choose('她说完，把视线移开。', [
      { text: '回一句', note: '原著' },
      { text: '自嘲' }
    ]);
    if (frost === 0) {
      State.flag('冻疮回话', '回嘴');
      await UI.script([
        { nar: '她把手往袖子里缩了缩，没接话。' }
      ]);
    } else {
      State.flag('冻疮回话', '自嘲');
      await UI.script([
        { nar: '她「哼」了一声，把自己的手套往抽屉里推了推。' }
      ]);
    }

    /* D29-03 课间讨红薯（演出，放学才吃） */
    await UI.script([
      { nar: '课间，苏小晴从办公室讨来更大一个，举着跑回来。' },
      { who: '苏小晴', text: '我这个大！' },
      { nar: '她把大的那个用报纸裹好塞进抽屉，把自己原来那个留在桌上。' }
    ]);
    State.flag('红薯', '大的在苏／小的在你');

    /* D29-04 板书限时抄写（小游戏）＋手套 */
    await UI.script([
      { nar: '语文课。黑板上一整段板书，须一字不漏，课代表检查。' },
      { nar: '教室里没有暖气，写到第二列，手指开始握不住笔。' }
    ]);
    var glove = await UI.choose('她把左手那只手套褪下来，递过来。', [
      { text: '借', note: '原著 · 楚 +1' },
      { text: '不借，硬抄' }
    ]);
    var gloved = glove === 0;
    State.flag('手套', gloved ? '借' : '未借');
    if (gloved) {
      relGain('chu', 3, '借手套');
      await UI.script([
        { nar: '她把左手往袖子里塞了塞，右手那只没动。' },
        { nar: '戴上那只手套，落笔稳了些。' }
      ]);
    } else {
      await UI.script([
        { nar: '她把手套攥在手里，看你抄。' }
      ]);
    }
    var drill = await copyDrill(gloved);
    var copied = drill.done;
    State.flag('抄写', copied ? '完成' : '留堂');
    State.log('板书抄写：' + (copied ? '抄完' : '没抄完，留堂重写十遍'));
    if (copied) {
      await UI.script([
        { nar: '温书瑶从上往下看了一遍，点点头。' },
        { who: '温书瑶', text: '抄完了呀。' }
      ]);
    } else {
      await UI.fail('没抄完，放学留堂重写十遍');
      await UI.script([
        { who: '温书瑶', text: '这一页，重写十遍。' },
        { nar: '她把名字记在本子上，公事公办。' }
      ]);
    }

    /* D29-05 放学：同吃（仅抄完时出现三项） */
    await UI.fade('放学', 560);
    if (copied) {
      await Stage.awaitTarget('suxiaoqing', '走到苏小晴桌边');
      await UI.script([
        { nar: '她把大的那个掰开，一人一半。' },
        { who: '苏小晴', text: '甜吧！' },
        { nar: '她露了一下虎牙。' }
      ]);
      var share = await UI.choose('手上还热乎。', [
        { text: '同吃', note: '原著 · 晴 +1' },
        { text: '分她一半', note: '晴 +1' },
        { text: '全给她', note: '晴 +1' }
      ]);
      State.flag('同吃', share === 0 ? '同吃' : (share === 1 ? '分她' : '全给'));
      relGain('qing', 3, '红薯同吃');
      if (share === 1) {
        await UI.script([{ nar: '她把两半都塞回你手里，又拿走一半。' }]);
      } else if (share === 2) {
        await UI.script([
          { nar: '她愣了一下。' },
          { who: '苏小晴', text: '那我不客气了。' }
        ]);
      }
    } else {
      State.flag('同吃', '错过');
      await UI.script([
        { nar: '留堂出来，教室里只剩扫地的声音。' },
        { nar: '桌角放着大的那一颗，皮上还有报纸的印。' },
        { inner: '她吃的是小的。' }
      ]);
      State.log('红薯：留堂错过同吃，晴 0');
    }

    /* D29-A03 报纸上的油印（环境交互） */
    if (optional() && await Stage.optionalTarget('newsp', '把报纸叠好（可跳过）', 9000)) {
      await UI.script([
        { nar: '报纸上剩下一圈油印。你把它叠成四方，塞进抽屉。' }
      ]);
      State.flag('叠过报纸', '是');
    }

    /* D29-06 走廊：追上去还手套（次级） */
    await UI.fade('走廊', 560);
    Stage.loadScene('gate4', { variant: 'afternoon', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 240, y: 464 });
    await Stage.awaitTarget('chuhanya', '追上去还手套');
    var thanks = await UI.choose('她正在走廊尽头戴围巾。', [
      { text: '道谢', note: '原著 · 楚 +1' },
      { text: '不提' }
    ]);
    if (thanks === 0) {
      State.flag('道谢', '是');
      relGain('chu', 3, '还手套道谢');
      await UI.script([
        { who: '方洛', text: '谢谢。' },
        { nar: '她接过去，先塞进左边口袋，走了两步又换到右边。' }
      ]);
    } else {
      State.flag('道谢', '否');
      await UI.script([
        { nar: '她接过去就走，没说话。' },
        { nar: '走了两步，手套从左边口袋换到了右边。' }
      ]);
    }
    State.log('还手套：' + (thanks === 0 ? '道谢' : '不提'));

    /* D29-07 夜 */
    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home4', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(29);
  }

  /* ---------------- 第三十日 · 雪仗与期末（1 月 18 日 周二） ---------------- */

  async function day30() {
    Stage.loadScene('classroom4', { variant: 'morning', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 492 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 700, y: 496 });

    await UI.script([
      { nar: '1 月 18 日，星期二。窗玻璃上蒙着雾，有人画过又擦过。' },
      { nar: '温书瑶抱着笔记本站上讲台，一本一本翻。' }
    ]);

    /* D30-01 查笔记、盖小红花（演出） */
    await Stage.awaitTarget('wenshuyao', '看温书瑶查笔记');
    await UI.script([
      { nar: '她翻页、对行数、盖章。有一本盖歪了，她没重盖，只在旁边补了个小点。' },
      { who: '温书瑶', text: '这一页，再抄一遍呀。' },
      { nar: '印泥在纸上洇开一点，印章的红透到纸背。' }
    ]);
    State.flag('小红花', '盖过');
    if (optional() && await Stage.optionalTarget('podium', '翻到背面看印痕（可跳过）', 9000)) {
      await UI.script([{ nar: '纸背透出一枚淡淡的花，边缘发毛。' }]);
      State.flag('看过印痕', '是');
    }

    /* D30-02 打不打雪仗（次级） */
    await UI.script([
      { who: '苏小晴', text: '出来！就打一会儿！' },
      { who: '张伟', text: '洛哥，出去呗。' },
      { nar: '楚涵雅在座位上收书，头没抬。' }
    ]);
    var snow = await UI.choose('两个人一左一右等着。', [
      { text: '去', note: '晴 +1 · 张伟改口' },
      { text: '推辞', note: '原著' }
    ]);
    if (snow === 0) {
      State.flag('雪仗', '去');
      relGain('qing', 3, '一起去打雪仗');
      await UI.script([
        { nar: '两个人一人抓一只袖子，把你往外拖。' },
        { who: '张伟', text: '洛哥，快点！' },
        { nar: '楚涵雅抬了一下眼，又低下去。' }
      ]);
    } else {
      State.flag('雪仗', '推辞');
      await UI.script([
        { nar: '苏小晴把自己的一只手套塞进你手里，推着你出门。' },
        { who: '苏小晴', text: '少废话，走！' }
      ]);
    }

    /* D30-03 操场雪仗（自动演出，无操作无胜负） */
    await UI.fade('午后 · 操场', 620);
    Stage.loadScene('field4', { variant: 'afternoon', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 380, y: 492 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 620, y: 492 });

    await UI.script([
      { nar: '雪球往背上砸，砸中就跑。雪在围墙上炸开，留下一个白印，很快被新雪盖住。' },
      { nar: '篮架上积着雪，沙坑被盖平了，看不出边。' },
      { nar: '上课铃响的时候，三个人一起往回跑。' }
    ]);
    State.flag('雪仗结束', '是');

    /* D30-04 期末最后一道题（关键） */
    await UI.fade('教室 · 期末', 620);
    Stage.loadScene('classroom4', { variant: 'noon', spawn: { x: 300, y: 478 } });
    await UI.script([
      { nar: '考试周滑过去。最后一场，最后一道题发下来，是道不难的题。' },
      { inner: '做完，就能交卷。' }
    ]);
    var last = await UI.choose('笔停在题号上。', [
      { text: '全力做', note: '原著' },
      { text: '空着不写' }
    ]);
    State.flag('最后一道题', last === 0 ? '做' : '空着');
    if (last === 0) {
      await UI.script([
        { nar: '写完还剩一刻钟，他把卷子检查了两遍。' }
      ]);
    } else {
      await UI.script([
        { nar: '他把笔放下，卷子推到桌角。' }
      ]);
      State.log('最后一道题：空着');
    }

    /* D30-05 放榜与赌约（关键） */
    await UI.script([{ nar: '放榜了。老王从第一名开始念。' }]);
    var first = last === 0;
    State.flag('期末名次', first ? '第一' : '第二');
    var betBefore = State.get('赌约');
    var bet = betBefore === '不赌' ? '未成立' : (first ? '赢' : '输');
    State.flag('赌约结果', bet);
    State.log('期末名次：' + State.get('期末名次') + '；赌约：' + bet);
    await UI.script([
      { who: '王建国', text: first ? '第一，方洛。第二，楚涵雅。' : '第一，楚涵雅。第二，方洛。' },
      { nar: first ? '她看完榜就走，没有等他。' : '她看完榜就走，不想理他。' }
    ]);
    var react = await UI.choose('她走得很快。', [
      { text: '自嘲「碰巧」', note: '原著' },
      { text: '什么都不说' },
      { text: '约她下学期再赌一次' }
    ]);
    State.flag('反应', react === 0 ? '自嘲' : (react === 1 ? '沉默' : '再赌'));
    if (react === 0) {
      await UI.script([
        { nar: '她脚步停了半秒，没回头。' },
        { inner: '碰巧。' }
      ]);
    } else if (react === 1) {
      await UI.script([{ nar: '她走出去两步，拐进了走廊。' }]);
    } else {
      await UI.script([
        { nar: '她回头瞪了你一眼，嘴角动了一下。' }
      ]);
    }

    if (optional() && await Stage.optionalTarget('backwindow', '擦一下窗台的水（可跳过）', 9000)) {
      await UI.script([{ nar: '窗内暖气片上的雪化了，水顺着窗台流下来。' }]);
      State.flag('擦过窗台', '是');
    }

    /* 发寒假作业、撕答案页（加密演出） */
    await UI.script([
      { nar: '寒假作业发下来，答案页已经提前撕掉，摞在讲台另一侧。' },
      { nar: '撕下来的答案页对折两次，塞进书包夹层；没扔。' }
    ]);

    /* D30-06 夜：一月月结（无月目标行） */
    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home4', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(30);
    await januaryEnd();
  }

  /* 一月月结：保留面板、标设计值；不含月目标行、不发奖励 */
  async function januaryEnd() {
    await UI.fade('一月月结', 700, 'chapter');
    await UI.panel({
      title: '一月 · 月结',
      tag: '第四章 · 长廊与冬雪',
      body: rows([
        ['系统任务', taskText()],
        ['期末名次', State.get('期末名次') || '—'],
        ['期末赌约', State.get('赌约结果') || '—'],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['周薇', relLine('zhou')],
        ['完美时刻', momentNum() + ' / 4']
      ]) + '<p class="panel-note">一月不设月目标：本面板没有月目标行，也不发月目标奖励。</p>' +
        '<p class="panel-note">' + (State.get('期末名次') === '第一'
          ? '期末第一，赌约' + (State.get('赌约结果') === '输' ? '输' : '兑现') + '。'
          : '期末第二。下学期还有的是机会。') + '</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });
  }

  /* ---------------- 第三十一日 · 散学典礼（1 月 21 日 周五） ---------------- */

  async function day31() {
    Stage.loadScene('classroom4', { variant: 'morning', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 300, y: 492 });
    Stage.add({ id: 'award', kind: 'prop', label: '奖状堆', x: 120, y: 470 });
    Stage.add({ id: 'homework', kind: 'prop', label: '寒假作业', x: 180, y: 470 });
    Stage.add({ id: 'answerpage', kind: 'prop', label: '答案页', x: 220, y: 468 });

    await UI.script([
      { nar: '1 月 21 日，星期五。散学典礼。' },
      { nar: '奖状用红纸绳捆着发下来，人人都有；寒假作业捆在另一摞。' }
    ]);

    /* D31-01 奖状与寒假作业 */
    await Stage.awaitTarget('award', '到讲台边领奖状');
    await UI.script([
      { who: '王建国', text: '行了，都把嘴闭紧。' },
      { who: '王建国', text: '假期注意安全。' },
      { nar: '有人伸手去够答案页，被保温杯底敲了一下桌子。' }
    ]);
    State.flag('奖状', '领');
    State.flag('答案页', '上交');
    if (optional() && await Stage.optionalTarget('award', '看最上面一张奖状（可跳过）', 9000)) {
      await UI.script([{ nar: '最上面一张的边角被压出了折痕，红纸绳勒进纸里。' }]);
      State.flag('看过奖状', '是');
    }

    /* 校门口 */
    await UI.fade('校门口', 620);
    Stage.loadScene('gate4', { variant: 'morning', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 420, y: 486 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 500, y: 486 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 320, y: 482 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 240, y: 470 });
    /* 周薇只在第 31 日背景出现（CHAPTER4_DESIGN 2.3），不设 look、不可点 */
    Stage.add({ id: 'zhouwei', kind: 'npc', char: 'zhouwei', label: '周薇', x: 700, y: 488 });

    await UI.script([
      { nar: '学生一涌而出，家长在栅栏外等。雪被踩得发黑。' }
    ]);

    /* CH4-B-07 放大镜：在场人物显示阶段名称与在意度映射值（周薇、张伟只有阶段名称） */
    var lens = await UI.choose('几个人挤在校门口，头顶都浮着淡淡的一层。', [
      { text: '用放大镜看看', note: '硬币 −1' },
      { text: '不看' }
    ]);
    if (lens === 0 && State.s.wallet.coin >= 1) {
      State.coin(-1);
      State.flag('放大镜', '看过');
      State.log('放大镜：校门口看楚／苏／温／周／张；硬币 −1');
      await UI.panel({
        title: '放大镜',
        tag: '完美人生系统',
        body: rows([
          ['楚涵雅', relLine('chu')],
          ['苏小晴', relLine('qing')],
          ['温书瑶', relLine('wen')],
          ['周薇', relLine('zhou')],
          ['张伟', relLine('zhang')]
        ]) + '<p class="panel-note">只有你看得见。周薇与张伟只显示阶段名称，不显示在意度。</p>',
        actions: [{ text: '合上', value: 'ok' }]
      });
    }

    if (optional() && await Stage.optionalTarget('gate', '看一眼传达室的窗（可跳过）', 9000)) {
      await UI.script([{ nar: '传达室的窗户上贴了一张纸：假期值班。' }]);
      State.flag('看过值班纸', '是');
    }

    /* D31-02 和谁回家（关键，三段尾声不合并） */
    var end = await UI.choose('校门口，往哪边走。', [
      { text: '和苏小晴张伟走', note: '原著' },
      { text: '等楚涵雅' },
      { text: '自己走' }
    ]);
    State.flag('尾声', end === 0 ? '三人' : (end === 1 ? '等她' : '独走'));
    if (end === 0) {
      await UI.script([
        { nar: '三个人挤在一起走。' },
        { who: '苏小晴', text: '下学期见！' },
        { who: '张伟', text: '洛哥，下学期见！' }
      ]);
    } else if (end === 1) {
      if (State.stage('chu') >= 2) {
        await UI.script([
          { nar: '她出来得最晚，看到你还在。' },
          { who: '楚涵雅', text: '……下学期。' },
          { nar: '她说完先走了。' }
        ]);
      } else {
        await UI.script([
          { nar: '她出来得最晚，看到你还在，点了一下头。' },
          { nar: '她抱着作业上楼了。' }
        ]);
      }
    } else {
      await UI.script([
        { nar: '你一个人往左走，身后是校门口的声音。' }
      ]);
    }
    if (State.stage('wen') >= 3) {
      await UI.script([
        { nar: '温书瑶在校门口多站了一步。' },
        { who: '温书瑶', text: '下学期见呀。' }
      ]);
    }
    State.log('尾声：' + State.get('尾声') + '；温书瑶阶段 ' + State.stage('wen'));

    /* D31-A04 结算卡出现前：一句心声（只回「长廊」这一意象） */
    await UI.script([
      { nar: '他站在校门口回头看了一眼教学楼，才往前走。' },
      { inner: '下学期，还得从那道长廊走过去。' }
    ]);
    if (State.get('契约')) {
      await UI.script([{ inner: '那件事，始终没人说破。' }]);
    }

    /* D31-03 结算卡在 chapterEnd 里出 */
  }

  /* ---------------- 第一部结算卡与判词 ---------------- */

  function settlementBody() {
    var n = taskCount();
    var v = verdict();
    var miss = n === 3 ? '（差的是：' + missingTask() + '）' : '';
    var rowsHtml = rows(taskRows().concat([
      ['期末名次', State.get('期末名次') || '—'],
      ['期末赌约', State.get('赌约结果') || '—'],
      ['回忆录', momentNum() + ' / 4'],
      ['楚涵雅', relLine('chu')],
      ['苏小晴', relLine('qing')],
      ['温书瑶', relLine('wen')],
      ['周薇', relLine('zhou')],
      ['硬币', State.s.wallet.coin.toFixed(1)],
      ['钢镚', UI.changeText(State.s.wallet.change)],
      ['糖果瓶', candyText()],
      ['和谁走', State.get('尾声') || '—']
    ]));
    return rowsHtml +
      '<div class="verdict-line">' + v + '</div>' +
      '<p class="panel-note">' + (v === '差一口气' ? '差一口气' + miss + '。' : '判词只描述结果。') + '</p>' +
      '<p class="panel-note">寒假开始了。</p>';
  }

  async function chapterEnd() {
    State.s.chapterDone = '4';
    var v = verdict();
    State.s.verdictSeen = v;
    State.flag('判词', v);
    State.log('结算卡判词：' + v);
    if (window.Game && Game.saveMeta) Game.saveMeta();
    if (window.Game && Game.saveEnd) Game.saveEnd();

    async function card() {
      await UI.panel({
        title: '第一部 · 结算卡',
        tag: '第 28–31 日 · 判词',
        gold: true,
        body: settlementBody(),
        actions: [{ text: '合上', value: 'ok' }]
      });
    }
    await UI.fade('第一部 · 结算', 700, 'chapter');

    var choice = 'card';
    while (choice === 'card') {
      await card();
      choice = await UI.panel({
        title: '第一部 · 完',
        tag: '长廊与冬雪',
        body:
          '<p class="panel-note">第 28–31 日已接入：结课考与德艺双馨补结算、投稿、彩色铅笔与不记名、回忆录与糖果瓶、烤红薯与手套、限时抄写、雪仗、期末最后一道题、放榜与赌约、一月月结、散学典礼、三段尾声与六条判词。</p>' +
          '<p class="panel-note">状态已写入浏览器本地：第 28–31 日各一份日初快照、糖果瓶、赌约结果、期末名次、判词；已见判词留在 meta。</p>' +
          '<p class="panel-note">未做：系统小卖部轮换商品、第二部（寒假之后）、触屏竖屏 1× 字号打磨；冬季五屏、6 套冬装行走、20 张冬季胸像、3 色外套与 18 格道具已接正式资产（ART_DIRECTION 21）。</p>',
        actions: [
          { text: '重看结算卡', value: 'card' },
          { text: '回到第二十八日开头', value: 'replay' },
          { text: '回到标题', value: 'title', ghost: true }
        ]
      });
    }
    return choice;
  }

  /* ---------------- 入口 ---------------- */

  var SCRIPTS = { 28: day28, 29: day29, 30: day30, 31: day31 };

  async function play(day) {
    var fn = SCRIPTS[day];
    if (!fn) return;
    await fn();
  }

  return {
    preface: preface,
    play: play,
    summary: summary,
    chapterEnd: chapterEnd,
    verdict: verdict
  };
})();
