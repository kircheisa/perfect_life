'use strict';

/* 第三章灰盒 · 少年意气（第 19–27 日 · 原著第 24–48 章）
   节点、抉择、数值与验收口径取自 design/CHAPTER3_DESIGN.md；
   台词按 design/CHARACTERS.md 的口吻与红线写，规则只认 design/GAME_DESIGN.md。
   场景沿用第一、二章引擎：2.5D 舞台、四向走位、脚点 y 排序、HD2D 四层底图、每日日初快照。
   61 个主干节点（D19-01～D27-11）、36 条增补节拍（D19-A01～D27-A05）、16 处关键抉择、
   两个 immutable 完美时刻（D22-03 递纸巾、D27-10 拉勾）、4 种小游戏与十一月月结。
   新场景（医务室）与新角色已接入 ART_DIRECTION 第 20 节的正式资产（四层底图、8 套行走、
   5 人 × 4 表情胸像、19 格道具）；程序化底图与角色只在图片加载失败时兜底。 */

var Chapter3 = (function () {

  /* 十一月月目标（D20-04；原著为「百步穿杨与矫健身姿」） */
  var GOALS = {
    books: { id: '知书达理', target: '固定达成' },
    arts:  { id: '德艺双馨', target: '练琴累计 8 次，且结课考第一（第二十八日结算）' },
    body:  { id: '百步穿杨与矫健身姿', target: '累计 60 公里，且运动会拿到名次' }
  };

  /* 过场日结算（CHAPTER3_DESIGN 2.1）：本章合计 14 个上课日、28 公里 */
  var SKIP_PLAN = {
    19: { checkin: 0, train: 0 },
    20: { checkin: 0, train: 0 },
    21: { checkin: 3, train: 3 },
    22: { checkin: 0, train: 0 },
    23: { checkin: 5, train: 5 },
    24: { checkin: 0, train: 0 },
    25: { checkin: 6, train: 6 },
    26: { checkin: 0, train: 0 },
    27: { checkin: 0, train: 0 }
  };

  /* 百米成绩表（GAME_DESIGN 3.4）：测试与决赛分表，决赛 ± 表现与提神糖 */
  var TEST_SECONDS = { 'A-': 14.3, 'B+': 14.4, 'B': 15.4 };
  var FINAL_BASE = { 'A-': 14.0, 'B+': 15.0, 'B': 16.0 };
  var FINAL_OFF = {
    'A-': [0.6, 0.3, 0.0, -0.4],
    'B+': [0.6, 0.3, 0.0, -0.6],
    'B':  [0.8, 0.4, 0.0, -0.6]
  };

  function rows(items) {
    return items.map(function (it) {
      return '<div class="panel-row"><span>' + it[0] + '</span><b>' + it[1] + '</b></div>';
    }).join('');
  }

  /* CHAPTER3_DESIGN 2.6.1：操场按故事日启用的可交互点白名单。
     白名单外的 props 只把 look 置空（仍绘制、不可点），换日时按同一张底图重置；
     原始 look 只取一次，避免逐日调用时把空串写回基准。 */
  var FIELD3_LOOKS = null;
  function field3Only(ids) {
    var props = SCENES.field3.props;
    if (!FIELD3_LOOKS) {
      FIELD3_LOOKS = {};
      props.forEach(function (p) { FIELD3_LOOKS[p.id] = p.look; });
    }
    props.forEach(function (p) {
      p.look = ids.indexOf(p.id) >= 0 ? FIELD3_LOOKS[p.id] : '';
    });
  }

  function relLine(name) {
    var s = State.score(name);
    return s === null ? State.relText(name) : State.relText(name) + '（' + s + '）';
  }

  /* T-CH3-01 已定：阶段 3 是顶档、内部不再分档。同档 +1 不再升档，日志记
     「已在上限、数值不变」，反馈由各节点的回声道具（袖章、纱布、糖纸）承担。 */
  function relChu(d, target, label, extra) {
    var before = State.stage('chu');
    var after = State.rel('chu', d, target);
    var line = (d > 0 && after === before && before >= 3)
      ? label + '：楚涵雅已在上限、数值不变（在意度 60）'
      : label + '；' + State.relLog('chu');
    State.log(line + (extra ? '；' + extra : ''));
    return after;
  }

  function hasItem(name) {
    return (State.s.items[name] || 0) > 0;
  }

  function itemsText() {
    var list = Object.keys(State.s.items).filter(function (k) { return State.s.items[k] > 0; });
    return list.length ? list.map(function (k) { return k + ' ×' + State.s.items[k]; }).join('、') : '空';
  }

  function goalText() {
    if (!State.s.monthGoal) return '未选';
    var g = GOALS[State.s.monthGoal];
    return g ? g.id + '（' + g.target + '）' : State.s.monthGoal;
  }

  function progressText() {
    if (State.s.monthGoal === 'arts') return '练琴 ' + State.s.piano + ' / 8 次 · 待结课考';
    if (State.s.monthGoal === 'books') return '固定达成（月结结算）';
    return '公里 ' + State.s.km + ' / 60 · 名次 ' + (State.get('决赛') || '未跑');
  }

  function taskText() {
    var t = State.s.tasks || {};
    var parts = [];
    if (t.body) parts.push('少年意气强体魄（' + t.body + '）');
    if (t.emerge) parts.push('崭露头角（' + t.emerge + '）');
    if (t.further) parts.push('更进一步（' + t.further + '）');
    return parts.length ? parts.join('；') : '—';
  }

  function scoreText() {
    var m = State.s.midterm || {};
    if (m.total) return m.total + ' 分 · ' + (m.rank || '—');
    var e = State.s.exam;
    return e && e.total ? e.total + ' 分 · ' + (e.rank || '—') : '—';
  }

  function moveText() {
    return State.s.km >= 50 ? 'A-' : (State.s.km >= 30 ? 'B+' : 'B');
  }

  function optional() {
    return UI.isOptionalOn();
  }

  function momentCount() {
    var m = State.s.moments || {};
    var n = 0;
    ['moment1', 'moment2', 'moment3', 'moment4'].forEach(function (k) { if (m[k]) n++; });
    return n + ' / 4';
  }

  function fmt(sec) {
    var tenth = Math.round(sec * 10);
    return Math.floor(tenth / 10) + ' 秒 ' + (tenth % 10);
  }

  function taskPanel(title, tag, body) {
    return UI.panel({ title: title, tag: tag, body: body, actions: [{ text: '知道了', value: 'ok' }] });
  }

  /* ---------------- 日初：过场日结算 + 日初快照前状态 ---------------- */

  async function preface(day) {
    var def = CHAPTER3_DAYS[day];
    State.s.chapter = 3;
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

    var plan = SKIP_PLAN[day] || { checkin: 0, train: 0 };
    var key = 'c3-day-' + day;
    var gains = [];
    if (!State.s.settled[key]) {
      var contract = State.get('契约');
      var checkin = contract === '双人' || contract === '只苏' || State.s.lastRoutine === '写作业';
      if (checkin && plan.checkin > 0) {
        var coin = Math.round(plan.checkin * 0.1 * 10) / 10;
        State.coin(coin);
        State.s.exp += plan.checkin;
        State.log('过场打卡 ' + plan.checkin + ' 个上课日：硬币 +' + coin.toFixed(1) + '、经验 +' + plan.checkin);
        gains.push(['过场打卡 · ' + plan.checkin + ' 个上课日', '硬币 +' + coin.toFixed(1) + '、经验 +' + plan.checkin]);
      }
      if (State.s.monthGoal === 'body' && plan.train > 0) {
        State.s.km += plan.train * 2;
        State.log('自动训练：公里 +' + (plan.train * 2));
        gains.push(['自动训练 · ' + plan.train + ' 天', '公里 +' + (plan.train * 2)]);
      }
      if (State.s.monthGoal === 'arts' && plan.train > 0) {
        State.s.piano += plan.train;
        State.log('自动练琴：+' + plan.train + ' 次');
        gains.push(['自动练琴 · ' + plan.train + ' 天', '练琴 +' + plan.train + ' 次']);
      }
      State.s.settled[key] = true;
    }

    if (day > 19) await UI.fade('第' + day + '日 · ' + def.date, 620, 'bell');

    if (gains.length) {
      await UI.panel({
        title: '过场日',
        tag: '自动结算 · 第' + day + '日前',
        body: rows(gains) + '<p class="panel-note">已记录结算日期，重进同一天不会重复发奖。</p>',
        actions: [{ text: '知道了', value: 'ok' }]
      });
    }
  }

  /* ---------------- 日末辅导手册 ---------------- */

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
        ['运动', moveText()],
        ['相貌', 'B+'],
        ['当前任务', taskText()],
        ['当前成绩', scoreText()],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['书包', itemsText()],
        ['月目标', goalText()],
        ['目标进度', progressText()],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['周薇', relLine('zhou')],
        ['完美时刻', momentCount()]
      ]) + '<div class="panel-sub">今日变化</div>' + changeLines +
        '<p class="panel-note">已按约定在日初自动存档（浏览器本地，每日一份快照）。</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });
    State.log('第' + day + '日结束');
  }

  async function dayEnd(day) {
    await Chapter1.routine(day);
    await summary(day);
  }

  /* ---------------- 小游戏（CHAPTER3_DESIGN 2.5） ---------------- */

  function tier() {
    if (State.s.km >= 50) return 'A-';
    if (State.s.km >= 30) return 'B+';
    return 'B';
  }

  /* 发令后反应窗口 + 节奏点击：返回命中次数（0–rounds） */
  async function rhythmTaps(label, rounds) {
    var names = ['起跑', '加速', '中段', '冲刺'];
    var hits = 0;
    for (var i = 0; i < rounds; i++) {
      var ok = await UI.timing(label + ' · ' + (names[i] || ('第' + (i + 1) + ' 段')),
        { delay: 680 + i * 160, window: 340 });
      if (ok) hits++;
      else await UI.script([{ nar: '慢了一拍。' }]);
    }
    return hits;
  }

  async function sprintTest() {
    var t = tier();
    var hits = await rhythmTaps('男生百米测试', 3);
    var sec = TEST_SECONDS[t] + (hits >= 2 ? 0 : 0.2);
    var shoed = State.get('飞毛腿') === '买';
    if (shoed) {
      sec = Math.round((sec - 0.5) * 10) / 10;
      State.flag('飞毛腿', '用掉');
    }
    return { tier: t, hits: hits, sec: sec, shoed: shoed };
  }

  async function sprintFinal() {
    var t = tier();
    var hits = await rhythmTaps('自选项目决赛', 3);
    var sec = FINAL_BASE[t] + FINAL_OFF[t][hits];
    var sugared = State.get('提神糖') === '有' && hasItem('棒棒糖');
    if (sugared) {
      sec = Math.round((sec - 0.4) * 10) / 10;
      State.item('棒棒糖', -1);
      State.flag('提神糖', '用掉');
    }
    return { tier: t, hits: hits, sec: Math.round(sec * 10) / 10, sugared: sugared };
  }

  async function tugOfWar() {
    var wins = 0;
    for (var i = 1; i <= 3; i++) {
      await UI.script([{ nar: '「一二——漏油！」第 ' + i + ' 轮。绳子上传来一阵松。' }]);
      var ok = await UI.timing('拔河 · 第 ' + i + ' 次换气空档', { delay: 760, window: 820 });
      if (ok) {
        wins++;
        await UI.script([{ nar: '抓住了。麻绳往这边挪了一截。' }]);
      } else {
        await UI.script([{ nar: '空档过去了，绳子又被拽回去。' }]);
      }
    }
    return wins;
  }

  async function relayRace() {
    var hits = await rhythmTaps('混合接力 · 第六棒', 4);
    var t = tier();
    var tied = t === 'A-' && hits >= 3;
    return { hits: hits, tier: t, tied: tied };
  }

  /* 调查推理：三条证据按序摆出，错序可再试一次 */
  async function deduce() {
    var cards = ['交接区的位置', '变道的方向', '起步的距离'];
    async function attempt() {
      var pool = cards.slice();
      var order = [];
      for (var i = 0; i < 3; i++) {
        var pick = await UI.choose('第 ' + (i + 1) + ' 条证据摆哪个？', pool.map(function (c) {
          return { text: c };
        }));
        order.push(pool[pick]);
        pool.splice(pick, 1);
      }
      return order.join('|') === cards.join('|');
    }
    var ok = await attempt();
    if (!ok) {
      await UI.script([
        { nar: '卡片摆成一排，体育老师皱了下眉。' },
        { who: '体育老师', text: '再看一遍，顺序不对。' }
      ]);
      ok = await attempt();
    }
    return ok;
  }

  /* ---------------- 第十九日 · 期末赌约（11 月 1 日 周一） ---------------- */

  async function day19() {
    Stage.loadScene('classroom3', { variant: 'autumn', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 486, y: 384 });
    Stage.add({ id: 'egg', kind: 'prop', label: '水煮蛋', x: 320, y: 472 });

    await UI.script([
      { nar: '11 月 1 日，星期一。挂历翻到十一月，后墙的落叶贴画又换了一张。' },
      { nar: '早自习，楚涵雅站在讲台边，记名本夹在腋下。' }
    ]);

    /* D19-A02 加密演出：合本子、压平、推正（回收第一章 D1-A03／D1-A10） */
    if (optional()) {
      await UI.script([{ nar: '她把记名本合上，用尺子压平，才抬起头。' }]);
    }

    await Stage.awaitTarget('chuhanya', '走到楚涵雅面前');
    var bet = await UI.choose('她把本子往桌角推正：「期末，我考回第一。」', [
      { text: '「不是你第一怎么办？」', note: '原著 · 赌约成立', rel: true },
      { text: '加注：「输的人请一个月早饭。」' },
      { text: '「没兴趣。」', note: '楚 −1', rel: true }
    ]);

    if (bet === 0) {
      State.flag('赌约', '应赌');
      State.log('期末赌约：应赌');
      await UI.script([
        { who: '方洛', text: '不是你第一怎么办？' },
        { who: '楚涵雅', text: '那我认。' },
        { nar: '她把两条都写在本子背面：你赢，记名本永不写你；你输，一切行动听指挥。' },
        { nar: '写完，她把本子往桌角推正。' }
      ]);
    } else if (bet === 1) {
      State.flag('赌约', '加注');
      State.log('期末赌约：加注');
      await UI.script([
        { who: '方洛', text: '输的人请一个月早饭。' },
        { nar: '她愣了一下，把那句划掉，又在下面重新写了一遍。' },
        { who: '楚涵雅', text: '加就加。' },
        { nar: '两条赌注都写在本子背面，末尾多了一行早饭。' }
      ]);
    } else {
      State.flag('赌约', '不赌');
      State.rel('chu', -1);
      State.log('期末赌约：不赌；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '没兴趣。' },
        { nar: '她站着没动，本子留在桌上。' },
        { who: '楚涵雅', text: '……随你。' },
        { nar: '她把本子收进书包，收得很慢。' }
      ]);
    }

    /* D19-02 动员会（演出级，不是报名结果） */
    await Stage.awaitTarget('podium', '走到讲台边听动员');
    await UI.script([
      { nar: '老王用保温杯底在讲台上敲了两下，杯底掉漆的地方露出白。' },
      { who: '王建国', text: '运动会，报项。' },
      { who: '王建国', text: '向文杰，一百米、立定跳远。' },
      { who: '王建国', text: '楚涵雅，女子一百米、接力末棒。' },
      { who: '王建国', text: '张伟拔河殿后，于泽禁打头。' },
      { who: '王建国', text: '苏小晴，女子两百米，接力首棒。' },
      { nar: '被点到的人站起来一下，又坐下。黑板角多了一行：报名册在讲台。' }
    ]);
    State.flag('动员', '是');
    if (optional()) {
      await UI.script([{ nar: '保温杯放回讲台，杯底的那圈白还在。' }]);
    }

    /* D19-A01 环境交互：报名册 */
    if (optional() && await Stage.optionalTarget('signup', '看一眼报名册（可跳过）', 9000)) {
      await UI.script([
        { nar: '报名册前面先用粉笔在黑板角记过一遍，字迹潦草。' },
        { inner: '表格还没发下来。' }
      ]);
      State.flag('看过报名册', '是');
    }

    /* D19-03 水煮蛋 */
    await Stage.awaitTarget('egg', '回到座位');
    await UI.script([{ nar: '你在座位上剥水煮蛋，蛋壳剥成完整的一条。' }]);
    if (optional() && await Stage.optionalTarget('egg', '把蛋壳盘在铅笔盒盖上（可跳过）', 9000)) {
      await UI.script([{ nar: '蛋壳盘了两圈，像一条没断的线。' }]);
      State.flag('剥过蛋壳', '是');
    }
    await UI.script([{ nar: '她皱着眉，把课本立起来挡着。' }]);
    var egg = await UI.choose('蛋还在手里。', [
      { text: '端去走廊吃', note: '原著 · 楚 +1', rel: true },
      { text: '边吃边聊', note: '楚 −1', rel: true },
      { text: '收起来' }
    ]);
    if (egg === 0) {
      State.flag('蛋', '走廊');
      State.rel('chu', 1, 2);
      State.log('水煮蛋端去走廊；' + State.relLog('chu'));
      await UI.script([
        { nar: '你端着蛋走到走廊，靠着窗台吃完。' },
        { nar: '回来时她已经把课本放下了，偷偷看了你一眼，又低下去。' }
      ]);
    } else if (egg === 1) {
      State.flag('蛋', '边吃');
      State.rel('chu', -1);
      State.log('边吃边聊；' + State.relLog('chu'));
      await UI.script([
        { nar: '你一边吃一边说话。她把椅子往外挪了半尺。' },
        { who: '楚涵雅', text: '……吃完再说。' }
      ]);
    } else {
      State.flag('蛋', '收起');
      State.log('水煮蛋收起');
      await UI.script([
        { nar: '你把蛋收进抽屉。她低头写作业，一句话没说。' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '回家时，挂历上十一月 27 日被红笔圈上，期末那格还空着。' },
      { inner: '五十五天。' }
    ]);
    await dayEnd(19);
  }

  /* ---------------- 第二十日 · 战书与报名（11 月 2 日 周二） ---------------- */

  async function day20() {
    Stage.loadScene('classroom3', { variant: 'autumn', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 300, y: 500 });
    Stage.add({ id: 'bao', kind: 'prop', label: '豆沙包', x: 340, y: 474 });

    await UI.script([
      { nar: '11 月 2 日，星期二。早饭是两只豆沙包，纸袋上洇了油。' },
      { nar: '苏小晴坐在斜前方，盯着纸袋看了一眼，咽了一下口水。' }
    ]);

    /* D20-01 豆沙包 */
    await Stage.awaitTarget('bao', '走到座位边');
    var bao = await UI.choose('她很快把视线移开了。', [
      { text: '掰半个给她', note: '原著 · 晴 +1', rel: true },
      { text: '整个给她' },
      { text: '不给' }
    ]);
    if (bao === 0) {
      State.flag('早饭', '半个');
      State.rel('qing', 1, 3);
      State.log('豆沙包分半个；' + State.relLog('qing'));
      await UI.script([
        { nar: '你掰了半个递过去。她两口就吃完了。' },
        { who: '苏小晴', text: '就半个啊。', mood: 'smile' },
        { nar: '她把纸袋折好，压进课桌缝里。' }
      ]);
    } else if (bao === 1) {
      State.flag('早饭', '整个');
      State.rel('qing', 1, 3);
      State.log('豆沙包整个给她；' + State.relLog('qing'));
      await UI.script([
        { nar: '你把整个纸袋推过去。她愣住了。' },
        { who: '苏小晴', text: '那你吃啥？' },
        { who: '方洛', text: '我吃过了。' }
      ]);
    } else {
      State.flag('早饭', '没分');
      State.log('豆沙包没分');
      await UI.script([
        { nar: '她转身回座位，把书包往桌上一放，声音有点响。' }
      ]);
    }

    /* D20-02 早餐与护腕 */
    await Stage.awaitTarget('suxiaoqing', '走到苏小晴桌边');
    await UI.script([
      { nar: '她推袖子的时候，一只护腕滑出来：磨起球，颜色洗淡了。' },
      { who: '方洛', text: '你早饭……' },
      { who: '苏小晴', text: '本女侠不用你管。' }
    ]);
    if (optional() && await Stage.optionalTarget('suxiaoqing', '看一眼那只护腕（可跳过）', 9000)) {
      await UI.script([
        { nar: '护腕边缘起了一层小球，颜色淡得像旧的。' },
        { nar: '她把袖子往下拉了拉。' }
      ]);
      State.flag('看过护腕', '是');
    }
    var breakf = await UI.choose('她说完就低头翻书。', [
      { text: '「以后我多带一份。」', note: '原著 · 晴 +1', rel: true },
      { text: '塞给她五毛钱', note: '钢镚 −5 角', rel: true },
      { text: '「你自己的事，我不管。」', note: '晴 −1', rel: true }
    ]);
    if (breakf === 0) {
      State.flag('早餐', '带');
      State.rel('qing', 1, 3);
      State.log('答应带早餐；' + State.relLog('qing'));
      await UI.script([
        { who: '方洛', text: '以后我多带一份。' },
        { who: '苏小晴', text: '我吃不完。' },
        { nar: '她嘴上这么说，手上的书却一直没翻页。' },
        { inner: '她十多天没吃早饭了。' }
      ]);
    } else if (breakf === 1) {
      State.flag('早餐', '钱');
      State.change(-5);
      State.log('给苏小晴五毛钱；钢镚 −5 角');
      await UI.script([
        { nar: '你把五毛钱塞过去。她推回来一次，又收下了。' },
        { who: '苏小晴', text: '……就这一次。' }
      ]);
    } else {
      State.flag('早餐', '不管');
      State.rel('qing', -1);
      State.log('拒绝带早餐；' + State.relLog('qing'));
      await UI.script([
        { who: '方洛', text: '你自己的事，我不管。' },
        { nar: '她没有说话，一整天只叫你「方洛」。' },
        { nar: '第二天她照常喊你「洛哥」，像什么都没发生。' }
      ]);
    }

    /* D20-03 战书（走廊拐角） */
    await UI.fade('课间 · 走廊', 620);
    Stage.loadScene('gate3', { variant: 'morning', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 480, y: 470 });
    Stage.add({ id: 'liuhuaijin', kind: 'npc', char: 'liuhuaijin', label: '刘怀瑾', x: 418, y: 466 });

    await UI.script([
      { nar: '拐角上站着刘怀瑾，作业本卷成筒夹在腋下。' },
      { who: '刘怀瑾', text: '楚班长。运动会，总分定胜负。' },
      { who: '刘怀瑾', text: '接力最后一棒，我们见。' },
      { who: '楚涵雅', text: '你输了可别哭鼻子。', mood: 'angry' }
    ]);
    var watch = await UI.choose('刘怀瑾说完，先看楚涵雅，再看你。', [
      { text: '围观到底', note: '原著 · 情报' },
      { text: '走开' }
    ]);
    if (watch === 0) {
      State.flag('战书', '围观');
      State.flag('情报·四大金刚', '有');
      State.flag('情报·接力定胜负', '有');
      State.log('围观战书：情报「四大金刚」「接力定胜负」');
      await UI.script([
        { who: '刘怀瑾', text: '我们四个人，一人一项，够用了。' },
        { nar: '他数自己的项目，数到一半，走廊另一头有人喊上课。' },
        { nar: '走两步，他回头补了一句。' },
        { who: '刘怀瑾', text: '别迟到。' }
      ]);
    } else {
      State.flag('战书', '走开');
      State.log('走开，未得战书情报');
      await UI.script([
        { nar: '你转身往回走。身后的话只听到半句。' }
      ]);
    }

    /* D20-04 十一月月目标 */
    await UI.fade('教室', 620);
    Stage.loadScene('classroom3', { variant: 'autumn', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'signup', kind: 'prop', label: '报名册', x: 128, y: 470 });

    await UI.script([{ nar: '第三节课前，面板在视野角落亮了一下。三行目标并排。' }]);
    var goal = await UI.panel({
      title: '十一月 · 月目标',
      tag: '完美人生系统',
      body:
        '<p class="panel-note">选一个，这个月的过场日按它累加。选择不可更改。</p>' +
        rows([['知书达理', '固定达成'], ['德艺双馨', '练琴 8 次 + 结课考第一'], ['百步穿杨与矫健身姿', '60 公里 + 运动会名次']]),
      actions: [
        { text: '知书达理', value: 'books' },
        { text: '德艺双馨', value: 'arts' },
        { text: '百步穿杨与矫健身姿', value: 'body' }
      ]
    });
    State.s.monthGoal = goal;
    State.flag('月目标·十一月', goal);
    State.log('十一月月目标：' + GOALS[goal].id);
    await UI.script([
      { nar: '三项并排的面板淡出。' },
      { inner: goal === 'body' ? '六十公里，三千个仰卧起坐。' : (goal === 'arts' ? '练琴八次，还有结课考。' : '知书达理，先把作业写完。') }
    ]);

    /* D20-05 报名 */
    await Stage.awaitTarget('signup', '走到讲台边填报名册');
    await UI.script([
      { nar: '体育老师在讲台上摊开登记表，笔帽咬在嘴里。' }
    ]);
    var entry = await UI.choose('自选项目只能填一项。', [
      { text: '一百米', note: '原著' },
      { text: '立定跳远' },
      { text: '一千米' }
    ]);
    var project = ['百米', '跳远', '千米'][entry];
    State.flag('报名项目', project);
    await UI.script([
      { nar: '体育老师在表上打了个勾，顺手在旁边写了三个字：接力待排。' },
      { who: '体育老师', text: '接力我把你排进去。凑两项。' }
    ]);
    State.log('报名项目：' + project + '；接力自动补为第二项');

    /* D20-06 代报被驳回 */
    await UI.script([
      { nar: '向文杰伸手要替张伟写，被楚涵雅用笔杆挡住。' },
      { who: '楚涵雅', text: '自己写。' },
      { nar: '张伟捏着笔，写了三遍才写正。' },
      { who: '向文杰', text: '行行行，规矩大。' }
    ]);
    State.flag('代报驳回', '是');

    if (optional() && await Stage.optionalTarget('signup', '看那道划痕（可跳过）', 9000)) {
      await UI.script([
        { nar: '报名表上「张伟」被代写过一次，又被划掉，划痕压得很深。' },
        { inner: '他写第三遍的时候，手一直在抖。' }
      ]);
      State.flag('看过报名表', '是');
    }

    /* D20-07 系统小卖部：飞毛腿运动球鞋 */
    await UI.fade('傍晚 · 系统小卖部', 620);
    var buy = await UI.panel({
      title: '系统小卖部 · 轮换位',
      tag: '十一月限定',
      body: rows([
        ['飞毛腿运动球鞋', '15 硬币'],
        ['效果', '百米类项目临时升半档，只对一场有效'],
        ['下架', '11 月 15 日'],
        ['余额', State.s.wallet.coin.toFixed(1) + ' 硬币']
      ]) + '<p class="panel-note">买与不买都不影响报名；这次不买，货架会一直留着倒计时。</p>',
      actions: [
        { text: '买', value: 'buy', locked: false },
        { text: '不买', value: 'no' }
      ]
    });
    if (buy === 'buy') {
      State.coin(-15);
      State.item('飞毛腿运动球鞋', 1);
      State.flag('飞毛腿', '买');
      State.log('买飞毛腿运动球鞋：硬币 −15（只对一场有效）');
      await UI.script([
        { nar: '鞋盒上没写牌子，只有一行小字：只对一场有效。' },
        { inner: '十五枚。' }
      ]);
    } else {
      State.flag('飞毛腿', '不买');
      State.log('没买飞毛腿运动球鞋');
      await UI.script([{ nar: '货架上的倒计时跳到 13 天。你把面板关掉了。' }]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([{ nar: '晚饭时电视在放天气预报，说月底有冷空气。' }]);
    await dayEnd(20);
  }

  /* ---------------- 第二十一日 · 河堤（11 月 6 日 周六） ---------------- */

  async function day21() {
    Stage.loadScene('river3', { variant: 'morning', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 296, y: 480 });

    await UI.script([
      { nar: '11 月 6 日，星期六，清晨。雾还没散，河面上什么都看不清。' },
      { nar: '堤坡上她已经跑了一段：步幅大，落地重，越跑越僵。外套系在腰上，结打得更紧。' },
      { nar: '她听见脚步，没有回头。' }
    ]);

    await Stage.awaitTarget('chuhanya', '走到堤坡上');
    var how = await UI.choose('她还在往前跑。', [
      { text: '喊她停下', note: '原著' },
      { text: '陪她跑完' },
      { text: '递水壶就走开' }
    ]);
    if (how === 0) {
      State.flag('处理', '劝停');
      await UI.script([
        { who: '方洛', text: '停一下。' },
        { nar: '她停下了，但没有回头。' },
        { who: '楚涵雅', text: '我跑我的。' }
      ]);
    } else if (how === 1) {
      State.flag('处理', '陪跑');
      await UI.script([
        { nar: '你跟着跑。第二个来回，她跑到发虚，扶住膝盖站着。' },
        { who: '楚涵雅', text: '……你看什么。' }
      ]);
    } else {
      State.flag('处理', '递水');
      await UI.script([
        { nar: '你把水壶放在栏杆上，转身走了两步。' },
        { nar: '她接过去，没有看你。' }
      ]);
    }

    if (how === 0 || how === 1) {
      await UI.script([
        { who: '方洛', text: '空腹跑，跑两百米就喘。' },
        { who: '楚涵雅', text: '你凭什么管我？', mood: 'angry' },
        { nar: '她别过脸，手在腰上的外套结上又拽了一下。' }
      ]);
    }

    if (optional() && await Stage.optionalTarget('slope', '踩上那条草道（可跳过）', 9000)) {
      await UI.script([
        { nar: '草被踩出一条窄道，露水打湿了鞋尖。' }
      ]);
      State.flag('踩过草道', '是');
    }

    await Stage.awaitTarget('chuhanya', '给她一个换法');
    var plan = await UI.choose('她把外套从腰上解下来，又系回去。', [
      { text: '「早晚各一公里。……不如一起走路上学。」', note: '原著 · 楚 +1', rel: true },
      { text: '「别空腹跑就行。」', note: '楚 +1', rel: true },
      { text: '「我送你回家。」' }
    ]);
    if (plan === 0) {
      State.flag('方案', '结伴');
      State.flag('约定', '结伴');
      relChu(1, 3, '河堤：结伴走路上学');
      await UI.script([
        { who: '方洛', text: '早晚各一公里，比你现在这样有用。' },
        { who: '方洛', text: '……不如一起走路上学。' },
        { who: '楚涵雅', text: '几点？' },
        { nar: '她没等你答，自己先报了时间。' },
        { who: '楚涵雅', text: '七点十分。迟到不等。' }
      ]);
      State.flag('约定时间', '七点十分');
      if (optional()) {
        await UI.script([
          { nar: '她说完就走，走了几步，回头看了一眼。' },
          { inner: '我要是迟到呢。' }
        ]);
      }
    } else if (plan === 1) {
      State.flag('方案', '别空腹');
      State.flag('约定', '无');
      relChu(1, 2, '河堤：只劝别空腹');
      await UI.script([
        { who: '方洛', text: '别空腹跑就行。' },
        { nar: '她点了一下头，没有接话。' }
      ]);
    } else {
      State.flag('方案', '送回家');
      State.flag('约定', '无');
      State.log('河堤：送她回家，无约定');
      await UI.script([
        { nar: '她走在你前面半步。到小区门口才说了一句。' },
        { who: '楚涵雅', text: '到了。' }
      ]);
    }

    if (optional() && await Stage.optionalTarget('railing', '看一眼栏杆上的粉笔字（可跳过）', 9000)) {
      await UI.script([
        { nar: '栏杆上有人用粉笔写了日期，被雨水冲淡了一半。' },
        { inner: '不知道是谁写的，也没人擦。' }
      ]);
      State.flag('看过日期', '是');
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([{ nar: '回家路上雾散了。挂历上 27 日那一圈红得很显眼。' }]);
    await dayEnd(21);
  }

  /* ---------------- 第二十二日 · 结伴上学（11 月 8 日 周一） ---------------- */

  async function day22() {
    Stage.loadScene('home3', { variant: 'morning', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 260, y: 440 });

    await UI.script([
      { nar: '11 月 8 日，星期一，七点差十分。' },
      { nar: '你换鞋的时候说了一句「和同学一起走」。' },
      { nar: '爸爸在客厅里清了一下嗓子，腰上的钥匙串响了一声。' }
    ]);
    await Stage.awaitTarget('baba', '听爸爸说完');
    await UI.script([
      { who: '爸爸', text: '四楼那个？' },
      { nar: '他把几张零钱塞进你手里，压着嗓子。' },
      { who: '爸爸', text: '给同学买点吃的。' }
    ]);
    State.change(10);
    State.flag('父亲误会', '是');
    State.log('父亲塞零钱：钢镚 +10 角');
    if (optional()) {
      await UI.script([{ inner: '他以为是四楼。' }]);
    }

    /* D22-02 七点十分，富景花园门口 */
    await UI.fade('七点十分 · 富景花园门口', 620);
    Stage.loadScene('route3', { variant: 'morning', spawn: { x: 240, y: 466 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 300, y: 472 });

    await UI.script([
      { nar: '她已经在门禁边等着了，书包带子理得很正。' },
      { nar: '她递过来两块钱，折成两折，边角被捏软了。' }
    ]);
    var change = await UI.choose('两块钱停在你们中间。', [
      { text: '收下，找她一块五', note: '原著 · 净 +5 角' },
      { text: '不收' },
      { text: '收下，不找' }
    ]);
    if (change === 0) {
      State.flag('找零', '找');
      State.change(20);
      State.change(-15);
      State.log('收两块钱、找一块五：钢镚净 +5 角');
      await UI.script([
        { nar: '你把硬币一枚一枚数进她手心。她数了一遍，才收进兜里。' },
        { who: '楚涵雅', text: '数清楚了。' }
      ]);
    } else if (change === 1) {
      State.flag('找零', '不收');
      State.log('没接两块钱');
      await UI.script([
        { nar: '她把钱折回去，塞回兜里。' },
        { who: '楚涵雅', text: '那我自己买。' }
      ]);
    } else {
      State.flag('找零', '没找');
      State.change(20);
      State.log('收下两块钱、没找零：钢镚 +20 角');
      await UI.script([
        { nar: '她伸出手要，你没给。她看了你两秒，把手收回去。' }
      ]);
    }

    /* 上学路屏白名单（2.6.1）：记录本不设交互，增补改为自动演出 */
    if (optional()) {
      await UI.script([
        { nar: '记录本翻开着，笔用一根绳拴在桌角。' },
        { nar: '上面记着时间与名字，一页一页，字都很小。' }
      ]);
      State.flag('看过记录本', '是');
    }

    /* D22-03 递纸巾（时刻三） */
    await Stage.awaitTarget('chuhanya', '一起往前走');
    await UI.script([
      { nar: '走到林荫道上，她额上带汗，抬手擦了一下。' }
    ]);
    var tissue = await UI.choose('她放下手，汗还在额角。', [
      { text: '递一张纸巾', note: '原著 · 完美时刻', rel: true },
      { text: '什么也不做' }
    ]);
    if (tissue === 0) {
      State.flag('递纸巾', '是');
      if (State.moment('moment3', '时刻三 · 早雾未散的林荫道与同行')) {
        State.coin(2);
        State.s.exp += 200;
        State.log('时刻三「早雾未散的林荫道与同行」：硬币 +2、经验 +200');
      }
      await UI.moment('完美人生时刻 · 三', '早雾未散的林荫道与同行', 1400);
      await UI.script([
        { nar: '她接过去，捏在手里，没有马上擦。' },
        { who: '楚涵雅', text: '……大笨蛋。' },
        { nar: '说完她自己先走了两步，又放慢下来等你。' }
      ]);
    } else {
      State.flag('递纸巾', '否');
      State.log('没有递纸巾，时刻三未触发');
      await UI.script([
        { nar: '她用袖子擦了一下，没说话。' },
        { nar: '这一段路上，两个人都没再开口。' }
      ]);
    }

    /* D22-04 王姨盘问 */
    await Stage.awaitTarget('counter', '走到路口');
    Stage.add({ id: 'wangyi', kind: 'npc', char: 'wangyi', label: '王姨', x: 200, y: 466, look: '她穿着粗花呢大衣，站在路口。' });
    await UI.script([
      { who: '王姨', text: '几点出门的？路上几个人？' },
      { who: '王姨', text: '这条路安全不安全，你晓得伐？' }
    ]);
    var aunt = await UI.choose('她的问题一个接一个。', [
      { text: '用路线安全说服她', note: '原著' },
      { text: '搬出楚涵雅' },
      { text: '含糊其辞' }
    ]);
    if (aunt === 0) {
      State.flag('王姨', '说服');
      await UI.script([
        { who: '方洛', text: '这条路有门禁，路口有保安，早上都是上学的学生。' },
        { who: '王姨', text: '那行，你们走这条。' }
      ]);
    } else if (aunt === 1) {
      State.flag('王姨', '搬人');
      await UI.script([
        { who: '方洛', text: '她是班长，我跟她一起走。' },
        { who: '王姨', text: '楚班长啊。' },
        { nar: '她记下了这三个字，说回头还要问。' }
      ]);
    } else {
      State.flag('王姨', '含糊');
      await UI.script([
        { who: '方洛', text: '就……前面不远。' },
        { nar: '她跟着走了一段，才转身回去。' }
      ]);
    }
    Stage.remove('wangyi');

    /* D22-05 早点摊 */
    await UI.fade('早点一条街', 620);
    Stage.loadScene('route3', { variant: 'morning', spawn: { x: 520, y: 466 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 600, y: 472 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 480, y: 470 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 420, y: 470 });

    await UI.script([
      { nar: '早点一条街，热气把摊主的眼镜糊白了，他用袖子擦。' },
      { who: '张伟', text: '洛哥！' },
      { who: '苏小晴', text: '你俩怎么一起走？' }
    ]);
    var food = await UI.choose('摊上刚起锅。', [
      { text: '请吃酱香饼', note: '晴 +1 · 钢镚 −5 角', rel: true, locked: State.s.wallet.change < 5 },
      { text: '各买各的' }
    ]);
    if (food === 0) {
      State.flag('早点', '请');
      State.change(-5);
      State.rel('qing', 1, 3);
      State.log('请吃酱香饼：钢镚 −5 角；' + State.relLog('qing'));
      await UI.script([
        { nar: '你买了两张，一人一半。' },
        { who: '苏小晴', text: '两张！', mood: 'smile' },
        { who: '张伟', text: '洛哥你发财了。' }
      ]);
    } else {
      State.flag('早点', '各买');
      await UI.script([{ nar: '四个人各拎各的袋子，边走边吃。' }]);
    }
    if (optional() && await Stage.optionalTarget('stall', '看一会儿蒸汽（可跳过）', 9000)) {
      await UI.script([
        { nar: '蒸汽一层一层往上冒，摊主的眼镜又白了。' }
      ]);
      State.flag('看过早点摊', '是');
    }

    /* D22-06 豆浆 */
    await Stage.awaitTarget('suxiaoqing', '走到苏小晴旁边');
    await UI.script([
      { nar: '苏小晴把自己那袋豆浆一把塞给你，不解释。' }
    ]);
    var milk = await UI.choose('袋子还是热的。', [
      { text: '接下', note: '晴 +1', rel: true },
      { text: '婉拒' }
    ]);
    if (milk === 0) {
      State.flag('豆浆', '接');
      State.rel('qing', 1, 3);
      State.log('接下豆浆；' + State.relLog('qing'));
      await UI.script([
        { nar: '她说完就跑去追张伟。' },
        { nar: '楚涵雅失笑了一声，很快收住，低头把书包带理正。' }
      ]);
      if (optional()) {
        await UI.script([{ nar: '豆浆只被塞过来，没有别的意思。' }]);
      }
    } else {
      State.flag('豆浆', '婉拒');
      await UI.script([
        { nar: '她自己喝了一口，走了。' },
        { nar: '楚涵雅只抬了下眼。' }
      ]);
    }

    /* 校门 3 秒，不再演一次校门戏 */
    await Stage.awaitTarget('backdoor', '走到校门');
    await UI.script([
      { nar: '校门在路尽头。值日生已经站好了。' },
      { nar: '上课的一天滑过去了。' }
    ]);

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '挂历上 27 日那一格，红圈被手指摸得有点花。' }
    ]);
    await dayEnd(22);
  }

  /* ---------------- 第二十三日 · 体育课（11 月 16 日 周二） ---------------- */

  async function day23() {
    field3Only(['startline', 'bench', 'scoreboard', 'gate']);
    Stage.loadScene('field3', { variant: 'day', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'tiyu', kind: 'npc', char: 'tiyu', label: '体育老师', x: 260, y: 470 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 520, y: 490 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 620, y: 480 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 492 });
    Stage.add({ id: 'houjian', kind: 'npc', char: 'classmate', label: '侯建', x: 700, y: 492 });
    Stage.add({ id: 'yuzejin', kind: 'npc', char: 'yuzejin', label: '于泽禁', x: 760, y: 486 });

    await UI.script([
      { nar: '11 月 16 日，星期二。体育课的操场晒得发白。' },
      { nar: '体育老师把秒表在裤子上擦了一下，红小旗夹在腋下。' }
    ]);

    /* D23-01 百米测试（小游戏） */
    await Stage.awaitTarget('startline', '走到起跑线');
    await UI.script([
      { nar: '侯建 15 秒 1。于泽禁后程追了上来。' },
      { nar: '轮到你了。' }
    ]);
    var test = await sprintTest();
    if (test.hits >= 2) await UI.script([{ nar: '冲线。' }]);
    State.flag('测试成绩', fmt(test.sec));
    State.flag('测试', '第一');
    State.log('百米测试：' + fmt(test.sec) + '（' + test.tier + (test.shoed ? ' · 飞毛腿' : '') + '）');
    await UI.script([
      { who: '体育老师', text: fmt(test.sec) + '。' },
      { nar: '只报了数。全班第一。' }
    ]);

    /* D23-02 女生席（对照演出） */
    await UI.script([
      { nar: '女生席上，温书瑶提议给你加油。' },
      { who: '温书瑶', text: '等会儿喊一声吧？' },
      { who: '楚涵雅', text: '不用。' },
      { nar: '温书瑶把布袋口卷了两折。楚涵雅把袖章扶正。两个人都没再说话。' }
    ]);

    if (optional() && await Stage.optionalTarget('bench', '沙坑边的碎石（可跳过）', 9000)) {
      await UI.script([
        { nar: '沙坑边散着几颗碎石，有一颗被踢到跑道里。' },
        { nar: '你把它踢了出去。' }
      ]);
      State.flag('踢过石子', '是');
    }

    /* D23-03 苏小晴 13 秒 */
    await UI.script([
      { nar: '女子两百米，苏小晴冲线时把外套往腰上一系。' },
      { who: '体育老师', text: '13 秒。' },
      { nar: '她回来的时候，呼吸还没匀。' }
    ]);
    var lens = await UI.choose('面板在她头顶浮了一下。', [
      { text: '用放大镜看看', note: '硬币 −1' },
      { text: '不用' }
    ]);
    if (lens === 0 && State.s.wallet.coin >= 1) {
      State.coin(-1);
      State.flag('苏面板', '看过');
      State.log('用放大镜看苏小晴面板：硬币 −1');
      await taskPanel('放大镜', '完美人生系统', rows([
        ['苏小晴', '运动 S'],
        ['在意度', '60'],
        ['阶段', State.relText('qing')]
      ]) + '<p class="panel-note">只有你看得见。</p>');
    } else {
      State.flag('苏面板', '未看');
      await UI.script([{ nar: '她把外套往腰上一系就回来了。' }]);
    }

    /* D23-04 楚涵雅摔倒 */
    await UI.script([
      { nar: '女子百米，楚涵雅跑到最后十米，脚下一绊，摔在跑道边。' },
      { nar: '沙坑边散着的碎石里，少了一颗。' }
    ]);
    var help = await UI.choose('她撑着地面想起来，没起来。', [
      { text: '走过去，蹲下', note: '原著 · 楚 +1', rel: true },
      { text: '去喊校医' },
      { text: '叫女生来扶' }
    ]);
    if (help === 0) {
      State.flag('送医', '背');
      relChu(1, 3, '背她去医务室');
      await UI.script([
        { who: '楚涵雅', text: '不用。' },
        { nar: '你已经蹲下了。她停了一下，趴上来。' },
        { nar: '蹲下、背起、走、放下。' }
      ]);
    } else if (help === 1) {
      State.flag('送医', '喊校医');
      await UI.script([
        { nar: '校医拎着药箱过来，她坐在跑道上等。' }
      ]);
    } else {
      State.flag('送医', '女生扶');
      await UI.script([
        { nar: '两个女生架着她。她别过脸。' }
      ]);
    }

    /* D23-05 清创 */
    await UI.fade('医务室', 620);
    Stage.loadScene('infirmary', { variant: 'morning', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 300, y: 472 });
    Stage.add({ id: 'xiaoyi', kind: 'npc', char: 'xiaoyi', label: '校医李老师', x: 544, y: 470 });

    await UI.script([
      { nar: '药柜上并排放着三瓶：碘伏、酒精、双氧水。' },
      { who: '校医李老师', text: '擦伤。挑一瓶。' }
    ]);
    if (optional() && await Stage.optionalTarget('tray', '看一眼搪瓷弯盘（可跳过）', 9000)) {
      await UI.script([
        { nar: '弯盘里泡着棉签，水面浮着一层。' },
        { inner: '看久了有点发怵。' }
      ]);
      State.flag('看过弯盘', '是');
    }
    var med = await UI.choose('她把手背伸过来，膝盖上只有淡红的擦伤。', [
      { text: '碘伏', note: '原著 · 楚 +1', rel: true },
      { text: '酒精' },
      { text: '双氧水' }
    ]);
    if (med === 0) {
      State.flag('清创', '碘伏');
      relChu(1, 3, '清创用碘伏');
      await UI.script([
        { nar: '她只皱了一下眉。' },
        { who: '楚涵雅', text: '这个不疼。' }
      ]);
    } else if (med === 1) {
      State.flag('清创', '酒精');
      await UI.script([
        { nar: '她疼得叫出声，把手缩了回去。' },
        { who: '校医李老师', text: '忍着。' }
      ]);
    } else {
      State.flag('清创', '双氧水');
      await UI.script([
        { nar: '她盯着纱布，一句话没说。' }
      ]);
    }
    Stage.add({ id: 'gauze', kind: 'prop', label: '纱布', x: 340, y: 476 });

    /* D23-06 承诺 */
    await UI.script([
      { nar: '她看着别处，声音很低。' },
      { who: '楚涵雅', text: '接力……我怕输给二班。' }
    ]);
    var promise = await UI.choose('纱布在她手背上，白得很显眼。', [
      { text: '「最后一棒还有我。」', note: '原著 · 楚 +1', rel: true },
      { text: '「尽力就好。」', note: '楚 +1', rel: true },
      { text: '「不行就退出。」', note: '楚 −1', rel: true }
    ]);
    if (promise === 0) {
      State.flag('承诺', '最后一棒');
      relChu(1, 3, '承诺：最后一棒还有我');
      await UI.script([
        { who: '楚涵雅', text: '虚伪。', mood: 'angry' },
        { nar: '说完她别过脸。过了一会儿，才又转回来。' },
        { who: '楚涵雅', text: '……你跑到第六棒就行。' }
      ]);
    } else if (promise === 1) {
      State.flag('承诺', '尽力');
      relChu(1, 3, '承诺：尽力就好');
      await UI.script([
        { nar: '她愣了一下，点了一下头。' }
      ]);
    } else {
      State.flag('承诺', '退出');
      State.rel('chu', -1);
      State.log('承诺：不行就退出；' + State.relLog('chu'));
      await UI.script([
        { nar: '她坐直了，声音硬起来。' },
        { who: '楚涵雅', text: '我不会退。' }
      ]);
    }
    if (optional()) {
      await UI.script([
        { nar: '她起身时扶了一下床沿，走到门口才把袖章扶正。' }
      ]);
    }

    /* D23-07 背我 */
    await UI.fade('放学 · 操场', 620);
    Stage.loadScene('field3', { variant: 'evening', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 420, y: 486 });

    await UI.script([
      { nar: '放学，苏小晴拍了一下你的背，就跳了上来。' },
      { who: '苏小晴', text: '背我！' }
    ]);
    var carry = await UI.choose('她已经挂在你背上了。', [
      { text: '背到槐树下', note: '原著 · 晴 +1', rel: true },
      { text: '背到家' },
      { text: '拒绝' }
    ]);
    if (carry === 0) {
      State.flag('背我', '槐树');
      State.rel('qing', 1, 3);
      State.log('背到槐树下；' + State.relLog('qing'));
      await UI.script([
        { nar: '到槐树下，她跳下来。' },
        { who: '苏小晴', text: '够意思。', mood: 'smile' }
      ]);
    } else if (carry === 1) {
      State.flag('背我', '到家');
      State.rel('qing', 1, 3);
      State.log('背到家；' + State.relLog('qing'));
      await UI.script([
        { nar: '一路背到楼下，她跑上楼，跑到一半又探出头挥了下手。' }
      ]);
    } else {
      State.flag('背我', '拒绝');
      State.rel('qing', -1);
      State.log('拒绝背她；' + State.relLog('qing'));
      await UI.script([
        { nar: '她自己走，走两步回头喊了一声。' },
        { who: '苏小晴', text: '小气！' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '辅导手册上，运动那一栏跳到了 A-。' },
      { inner: '五十公里。' }
    ]);
    await dayEnd(23);
  }

  /* ---------------- 第二十四日 · 校门受挫（11 月 17 日 周三） ---------------- */

  async function day24() {
    Stage.loadScene('gate3', { variant: 'morning', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'liuhuaijin', kind: 'npc', char: 'liuhuaijin', label: '刘怀瑾', x: 418, y: 466 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 520, y: 470 });

    await UI.script([
      { nar: '11 月 17 日，星期三，清早。' },
      { nar: '刘怀瑾候在校门的砖柱旁，作业本卷成筒又展平，反复两次。' },
      { nar: '他站得笔直，见人就抬下巴。没有人停。' }
    ]);
    if (optional() && await Stage.optionalTarget('gatepost', '摸一下砖柱上刻的字（可跳过）', 9000)) {
      await UI.script([
        { nar: '砖柱上历届学生刻的字被磨得只剩横竖。' }
      ]);
      State.flag('摸过砖柱', '是');
    }

    await Stage.awaitTarget('chuhanya', '和她一起进校门');
    if (State.stage('chu') >= 2) {
      State.flag('并肩', '是');
      await UI.script([
        { nar: '她走近，和你并肩进了校门。' },
        { nar: '刘怀瑾站在砖柱旁，没有人理他。' }
      ]);
    } else {
      State.flag('并肩', '否');
      await UI.script([
        { nar: '她独自进了校门。刘怀瑾跟了两步，又停下。' }
      ]);
    }
    await UI.script([
      { who: '刘怀瑾', text: '我又输了吗。' },
      { nar: '他把作业本夹回腋下，转身进了二班门。' }
    ]);

    await UI.fade('教室', 620);
    Stage.loadScene('classroom3', { variant: 'autumn', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 400, y: 492 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 496 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 492 });

    if (State.get('契约')) {
      State.flag('泛泛批评', '发生');
      await UI.script([
        { nar: '上午第一节前，楚涵雅站在讲台上。' },
        { who: '楚涵雅', text: '给人抄作业，就是害了别人。' },
        { nar: '她的声音不大，说完就翻下一页。' }
      ]);
      var look = await UI.choose('她没有看任何人。', [
        { text: '低头抄笔记' },
        { text: '看她一眼' }
      ]);
      if (look === 1) {
        State.flag('看过她的眼神', '是');
        await UI.script([{ nar: '她与你的视线错开半秒，又落回书上。' }]);
      }
      if (optional()) {
        await UI.script([{ inner: '她说得对，可她不知道。' }]);
      }
    } else {
      State.flag('泛泛批评', '跳过');
      await UI.script([
        { nar: '上午第一节前，楚涵雅在讲台上说了两句值日的事，就下了台。' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([{ nar: '作业写到一半，窗外开始刮风。' }]);
    await dayEnd(24);
  }

  /* ---------------- 第二十五日 · 前夜（11 月 26 日 周五） ---------------- */

  async function day25() {
    Stage.loadScene('home3', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 260, y: 440 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 700, y: 440 });
    Stage.add({ id: 'number', kind: 'prop', label: '号码牌', x: 320, y: 476 });

    await UI.script([
      { nar: '11 月 26 日，星期五，傍晚。爸妈都请了假。' },
      { nar: '他们翻出胶卷相机，在客厅里互拍：先争谁站前面，再互相纠正姿势。' },
      { who: '妈妈', text: '你往左点，挡住光了。' },
      { who: '爸爸', text: '你才挡光。' }
    ]);
    State.flag('相机', '备好');
    /* 家屏白名单（2.6.1）：相机不设交互，增补改为自动演出 */
    if (optional()) {
      await UI.script([
        { nar: '背带磨白的一段，被妈妈用线缠过。' },
        { inner: '缠得不太整齐。' }
      ]);
      State.flag('看过背带', '是');
    }
    if (optional()) {
      await UI.script([
        { nar: '爸爸拉上窗帘才开后盖，妈妈在旁边挡光。' },
        { nar: '装好胶卷，他把后盖按了两次，确认扣住了。' }
      ]);
    }

    /* D25-02／D25-03 系统小卖部 */
    await UI.fade('系统小卖部', 620);
    var sugar = await UI.panel({
      title: '系统小卖部 · 轮换位',
      tag: '十一月末',
      body: rows([
        ['飞毛腿运动球鞋', '已下架（灰格）'],
        ['赛前提神的棒棒糖', '1 硬币'],
        ['说明', '一场比赛有效，不改属性'],
        ['余额', State.s.wallet.coin.toFixed(1) + ' 硬币']
      ]) + '<p class="panel-note">灰格上还留着倒计时的残影。</p>',
      actions: [
        { text: '买提神糖', value: 'buy', locked: State.s.wallet.coin < 1 },
        { text: '不买', value: 'no' }
      ]
    });
    if (sugar === 'buy') {
      State.coin(-1);
      State.item('棒棒糖', 1);
      State.flag('提神糖', '有');
      State.log('买赛前提神的棒棒糖：硬币 −1');
      await UI.script([
        { nar: '糖纸是三色的，捏在手里有一点黏。' },
        { inner: '一场比赛有效。' }
      ]);
    } else {
      State.flag('提神糖', '无');
      State.log('没买提神糖');
      await UI.script([{ nar: '你把面板关掉了。灰格消失得比货架慢一拍。' }]);
    }

    /* 家屏白名单（2.6.1）：号码牌不设交互，增补改为自动演出 */
    if (optional()) {
      await UI.script([
        { nar: '别针穿过校服布，留下两个小孔。' },
        { nar: '别好以后，你把领口扯正了一下。' }
      ]);
      State.flag('别过号码牌', '是');
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '睡前你把糖放进抽屉最里面，又拿出来看了一眼，再放回去。' },
      { inner: '明天我也去。' }
    ]);
    await dayEnd(25);
  }

  /* ---------------- 第二十六日 · 运动会·上午（11 月 27 日 周六） ---------------- */

  async function day26() {
    Stage.loadScene('gate3', { variant: 'morning', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 856, y: 478 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 820, y: 484 });

    await UI.script([
      { nar: '11 月 27 日，星期六。运动会。' },
      { nar: '家长被拦在栅栏外。爸爸把水壶从栅栏缝里递进来，壶身有磕痕。' }
    ]);
    var bottle = await UI.choose('他的手在缝里不肯松。', [
      { text: '接过来' },
      { text: '让他自己拿着' }
    ]);
    if (bottle === 0) {
      State.flag('水壶', '接');
      await UI.script([
        { nar: '壶是温的。' },
        { inner: '他大概一路都攥着。' }
      ]);
      State.flag('接过水壶', '是');
    } else {
      State.flag('水壶', '没接');
      await UI.script([
        { nar: '他举了一会儿，又收回去。' }
      ]);
    }

    await UI.fade('上午 · 操场', 620);
    field3Only(['scoreboard', 'rostrum', 'camp', 'gate', 'bench']);
    Stage.loadScene('field3', { variant: 'day', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 500, y: 490 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 400, y: 496 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 288, y: 492 });
    Stage.add({ id: 'zhouwei', kind: 'npc', char: 'zhouwei', label: '周薇', x: 120, y: 484 });
    Stage.add({ id: 'liuhuaijin', kind: 'npc', char: 'liuhuaijin', label: '刘怀瑾', x: 780, y: 490 });
    Stage.add({ id: 'dongdali', kind: 'npc', char: 'dongdali', label: '董大力', x: 830, y: 492 });
    Stage.add({ id: 'zhaofeiyang', kind: 'npc', char: 'zhaofeiyang', label: '赵飞扬', x: 866, y: 486 });

    /* D26-02 开幕式 */
    await UI.script([
      { nar: '大铁皮喇叭里是播音员的念稿腔。' },
      { who: '楚涵雅', text: '一班——加油！', mood: 'calm' },
      { who: '刘怀瑾', text: '二班——漏油！' },
      { nar: '两队隔跑道对喊。老王在主席台边敲保温杯。' }
    ]);
    State.flag('开幕式', '是');

    /* D26-03 让座 */
    await Stage.awaitTarget('camp', '走到大本营');
    await UI.script([
      { who: '周薇', text: '方洛，你坐了我的位子。' }
    ]);
    var seat = await UI.choose('她抱着书包站在旁边。', [
      { text: '让座', note: '原著 · 周 +1', rel: true },
      { text: '不让' }
    ]);
    if (seat === 0) {
      State.flag('让座', '是');
      State.rel('zhou', 1, 3);
      State.log('让座；' + State.relLog('zhou'));
      await UI.script([
        { nar: '她先看椅子，再看你，小声说了句「谢谢」。' }
      ]);
    } else {
      State.flag('让座', '否');
      await UI.script([
        { nar: '她自己挪到边上，把书包抱在怀里。' }
      ]);
    }

    if (optional() && await Stage.optionalTarget('scoreboard', '看记分牌（可跳过）', 9000)) {
      await UI.script([
        { nar: '记分牌上的粉笔字被擦过又写，留下一层灰影。' }
      ]);
      State.flag('看过记分牌', '是');
    }

    /* D26-04 加油稿（第 26 日白名单：温书瑶改为自动演出，不占可交互点） */
    await UI.script([
      { nar: '温书瑶抱着方格纸走过来，在你旁边站下。' }
    ]);
    await UI.script([
      { nar: '温书瑶在方格纸上写加油稿，写完把纸角对齐。' },
      { who: '温书瑶', text: '要送去盖章才算数。' }
    ]);
    var cheer = await UI.choose('她把稿子往前递了一点。', [
      { text: '帮她送去盖章', note: '原著 · 温 +1', rel: true },
      { text: '自己再写一篇' },
      { text: '不管', note: '温 −1', rel: true }
    ]);
    if (cheer === 0) {
      State.flag('加油稿', '送');
      State.rel('wen', 1, 3);
      State.log('帮她送稿盖章；' + State.relLog('wen'));
      await UI.script([
        { nar: '广播念出「一班来稿」的时候，一班加了一分。' },
        { nar: '她抬头看了你一眼，又低头把下一张纸的纸角对齐。' }
      ]);
      State.flag('送过稿', '是');
    } else if (cheer === 1) {
      State.flag('加油稿', '自写');
      await UI.script([
        { nar: '你自己写了一张，短句，念出来时加了两分。' },
        { nar: '她那张压在桌角，没有再动。' }
      ]);
    } else {
      State.flag('加油稿', '不管');
      State.rel('wen', -1);
      State.log('没管加油稿；' + State.relLog('wen'));
      await UI.script([
        { nar: '她把稿子叠起来，收进布袋。' }
      ]);
    }
    if (optional()) {
      await UI.script([{ nar: '她写稿之前，先理了一下纸角。' }]);
    }

    /* D26-05 话梅 */
    await Stage.awaitTarget('suxiaoqing', '走到苏小晴旁边');
    await UI.script([
      { nar: '苏小晴分你一颗九制话梅，纸是折过的。' }
    ]);
    var plum = await UI.choose('话梅在掌心。', [
      { text: '吃', note: '原著 · 晴 +1', rel: true },
      { text: '婉拒' }
    ]);
    if (plum === 0) {
      State.flag('话梅', '吃');
      State.rel('qing', 1, 3);
      State.log('吃话梅；' + State.relLog('qing'));
      await UI.script([
        { who: '苏小晴', text: '酸吧。', mood: 'smile' },
        { nar: '她露了一下虎牙。' }
      ]);
    } else {
      State.flag('话梅', '婉拒');
      await UI.script([
        { nar: '她把话梅收回兜里。' },
        { who: '苏小晴', text: '挑食。' }
      ]);
    }

    /* D26-06 预赛（小游戏） */
    await Stage.awaitTarget('gate', '到检录口');
    await UI.script([
      { nar: '检录口，体育老师念名字。' },
      { nar: '预赛只取前四，跑完就出。' }
    ]);
    await rhythmTaps('预赛', 2);
    State.flag('预赛', '出线');
    await UI.script([
      { who: '体育老师', text: '出线。' },
      { nar: '只报名次，不评价。' }
    ]);

    /* D26-07 向文杰摔伤 */
    await UI.script([
      { nar: '接力预赛，向文杰过弯时摔倒，被同学扶下去。' },
      { nar: '一班大本营安静了几秒。老王把报名表折了一下。' }
    ]);
    State.flag('向文杰退出', '是');

    /* D26-08 围堵（空教室） */
    await UI.fade('正午 · 教室', 620);
    Stage.loadScene('classroom3e', { variant: 'autumn', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 288, y: 492 });
    Stage.add({ id: 'liuhuaijin', kind: 'npc', char: 'liuhuaijin', label: '刘怀瑾', x: 600, y: 480 });
    Stage.add({ id: 'dongdali', kind: 'npc', char: 'dongdali', label: '董大力', x: 660, y: 484 });
    Stage.add({ id: 'zhaofeiyang', kind: 'npc', char: 'zhaofeiyang', label: '赵飞扬', x: 700, y: 478 });
    Stage.add({ id: 'zhouxiaohu', kind: 'npc', char: 'zhouxiaohu', label: '周小虎', x: 740, y: 486 });

    await UI.script([
      { nar: '教室里课桌都搬走了，只剩桌椅的轮廓。温书瑶站在自己的位置，没动。' },
      { who: '刘怀瑾', text: '你们班就剩你一个？' },
      { nar: '她把作业本抱得更紧，退了半步，又站住。' }
    ]);
    var stand = await UI.choose('二班四个人站在后门与讲台之间。', [
      { text: '和他们对着说' },
      { text: State.get('情报·四大金刚') ? '喊人（四大金刚都到齐了）' : '喊人', note: '原著 · 温 +1', rel: true },
      { text: '去找老王' }
    ]);
    if (stand === 0) {
      State.flag('围堵', '嘴炮');
      await UI.script([
        { nar: '两班隔着课桌对嘴。谁也没往前一步。' },
        { who: '刘怀瑾', text: '榜上见真章。' }
      ]);
    } else if (stand === 1) {
      State.flag('围堵', '喊人');
      State.rel('wen', 1, 3);
      State.log('围堵时喊人；' + State.relLog('wen'));
      await UI.script([
        { nar: '你喊了一声。苏小晴从后门带十多个一班同学进来，先喊名字，再站定。' },
        { nar: '二班往后退了一步。' },
        { who: '刘怀瑾', text: '榜上见真章。' }
      ]);
    } else {
      State.flag('围堵', '找老王');
      await UI.script([
        { nar: '老王一来，二班就散开了。' },
        { who: '刘怀瑾', text: '榜上见真章。' }
      ]);
    }

    await UI.fade('午后 · 操场', 620);
    await UI.script([
      { nar: '下午的项目还没开始。记分牌上，一班的名字停在下面。' }
    ]);
    /* 第 26 日无日末：不写当晚作业、不做例行五选一（T-CH3-07） */
  }

  /* ---------------- 第二十七日 · 运动会·下午与长廊（同日） ---------------- */

  async function day27() {
    field3Only(['scoreboard', 'rostrum', 'rope', 'baton', 'camp', 'gate']);
    Stage.loadScene('field3', { variant: 'afternoon', spawn: { x: 300, y: 478 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 500, y: 490 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 420, y: 496 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 260, y: 496 });
    Stage.add({ id: 'tiyu', kind: 'npc', char: 'tiyu', label: '体育老师', x: 300, y: 470 });
    Stage.add({ id: 'zhaofeiyang', kind: 'npc', char: 'zhaofeiyang', label: '赵飞扬', x: 800, y: 490 });
    Stage.add({ id: 'yuzejin', kind: 'npc', char: 'yuzejin', label: '于泽禁', x: 700, y: 486 });

    /* D27-01 记分牌 */
    await UI.script([
      { nar: '午后。播音员念班级总分。一班落后十分。' },
      { nar: '记分牌上的粉笔字被擦过又写，灰影还在。' }
    ]);
    State.flag('分差', '-10');
    Stage.setObjective('');

    /* D27-02 拔河 */
    await Stage.awaitTarget('rope', '走到拔河区');
    if (optional() && await Stage.optionalTarget('rope', '摸一下绳上的红布接头（可跳过）', 9000)) {
      await UI.script([
        { nar: '粗麻绳上有一处补过的接头，用红布条缠着。' }
      ]);
      State.flag('摸过绳结', '是');
    }
    await UI.script([
      { nar: '于泽禁打头，张伟殿后，苏小晴补在最中间。' },
      { who: '张伟', text: '洛哥，你看着点节奏。' }
    ]);
    var pulls = await tugOfWar();
    if (pulls >= 2) {
      State.flag('拔河', '胜');
      State.flag('分差', '-7');
      State.log('拔河胜：记分牌追回三分，落后七分');
      await UI.script([
        { nar: '哨声响的时候，绳子挪过了白线。' },
        { nar: '记分牌改写，一班追回三分。' }
      ]);
    } else {
      State.flag('拔河', '负');
      State.log('拔河负：分差不变');
      await UI.script([
        { nar: '绳子被拽了回去。记分牌没有动。' }
      ]);
    }

    /* D27-03 决赛（第 27 日白名单：起跑线不设交互，自动走到起跑线） */
    await UI.script([{ nar: '你走到起跑线前站定。' }]);
    await UI.script([
      { nar: '决赛的对手是赵飞扬。' },
      { who: '体育老师', text: '各就位。' }
    ]);
    if (State.get('提神糖') === '有' && hasItem('棒棒糖')) {
      var eat = await UI.choose('兜里的棒棒糖还在。', [
        { text: '咬小半块', note: '原著 · 提神' },
        { text: '不吃了' }
      ]);
      if (eat === 1) State.flag('提神糖', '留');
      if (eat === 0) await UI.script([{ nar: '你咬了小半块，剩下的塞回兜里。糖在嘴里发凉。' }]);
    }
    var fin = await sprintFinal();
    var first = fin.sec < 13.7;
    State.flag('决赛', first ? '第一' : '非第一');
    State.log('决赛：' + fmt(fin.sec) + (fin.sugared ? '（提神糖 −0.4 秒）' : '') + '；' + (first ? '第一' : '未拿第一'));
    await UI.script([
      { who: '体育老师', text: fmt(fin.sec) + '。' },
      { nar: first ? '全班第一。' : '赵飞扬先冲的线。' }
    ]);
    if (fin.sugared) {
      await UI.script([{ nar: '糖化开以后，舌根有一点苦。' }]);
    }
    if (first) {
      await UI.script([{ nar: '任务行在视野角落闪了一下。' }]);
    }

    /* D27-04 分糖 */
    await Stage.awaitTarget('camp', '回到大本营');
    await UI.script([{ nar: '剩下的棒棒糖在你手里，糖纸折成两折。' }]);
    var share = await UI.choose('苏小晴凑过来看。', [
      { text: '递给楚涵雅', note: '原著 · 楚 +1、晴 +1', rel: true },
      { text: '给苏小晴', note: '晴 +1', rel: true },
      { text: '收起来' }
    ]);
    if (share === 0) {
      State.flag('分糖', '给楚');
      State.rel('qing', 1, 3);
      relChu(1, 3, '分糖：递给楚涵雅', State.relLog('qing'));
      await UI.script([
        { nar: '她接过去，又别扭地要掰没咬过的那半截。' },
        { who: '苏小晴', text: '见者有份！' },
        { nar: '苏小晴把糖掰成三块，一人一块，各吃各的。' }
      ]);
      State.flag('分过糖', '是');
    } else if (share === 1) {
      State.flag('分糖', '给苏');
      State.rel('qing', 1, 3);
      State.log('分糖：给苏小晴；' + State.relLog('qing'));
      await UI.script([
        { who: '苏小晴', text: '够意思。', mood: 'smile' }
      ]);
    } else {
      State.flag('分糖', '收起');
      await UI.script([{ nar: '你把糖塞回兜里。' }]);
    }
    if (optional()) {
      await UI.script([{ inner: '糖纸也折成两折。' }]);
    }

    /* D27-05 接力 */
    await Stage.awaitTarget('baton', '走到接力区');
    await UI.script([
      { nar: '混合接力七个棒次：苏小晴第一棒，你第六棒，楚涵雅末棒。' },
      { nar: '开局落后三个身位。' }
    ]);
    if (optional()) {
      await UI.script([
        { nar: '楚涵雅在接力区外把手套往上捋了一下，先看跑道，再看你。' }
      ]);
    }
    var race = await relayRace();
    State.flag('接力', race.tied ? '追平' : '未追平');
    State.log('接力：' + (race.tied ? '追平' : '未追平') + '（命中 ' + race.hits + ' / 4 · ' + race.tier + '）');
    if (race.tied) {
      await UI.script([
        { nar: '你追平了。交棒区的声音一下子变近。' }
      ]);
    } else {
      await UI.script([
        { nar: race.tier === 'B+' ? '最好也只差半个身位。' : '差两个身位，追不上了。' }
      ]);
    }

    /* D27-06 挡开（仅追平） */
    if (race.tied) {
      await UI.script([
        { nar: '赵飞扬斜冲向楚涵雅。他的路线在交棒前就偏了。' }
      ]);
      var block = await UI.choose('她没看见。', [
        { text: '挡开', note: '原著 · 楚 +1', rel: true },
        { text: '喊她小心', note: '楚 −1', rel: true },
        { text: '不管', note: '楚 −1', rel: true }
      ]);
      if (block === 0) {
        State.flag('挡开', '挡');
        relChu(1, 3, '挡开撞击');
        await UI.script([
          { nar: '你侧过去挡了一下。肘上擦伤，淡红一片。' },
          { nar: '她踉跄了两步，没有倒。一班第二，落后半秒。' },
          { who: '苏小晴', text: '你这当肉盾的大笨蛋！', mood: 'angry' }
        ]);
      } else if (block === 1) {
        State.flag('挡开', '喊');
        State.rel('chu', -1);
        State.log('只喊了一声；' + State.relLog('chu'));
        await UI.script([
          { nar: '她听见了，回头，来不及。她被撞倒，膝盖擦伤。' },
          { nar: '一班第二，落后半秒。' }
        ]);
      } else {
        State.flag('挡开', '不管');
        State.rel('chu', -1);
        State.log('没有出手；' + State.relLog('chu'));
        await UI.script([
          { nar: '你站在原地看着。她被撞倒，膝盖擦伤。' }
        ]);
      }
    } else {
      State.flag('挡开', '未发生');
    }

    /* D27-07 弃棒 */
    await UI.script([
      { nar: '她弃了棒，逆着人流跑回来。' },
      { who: '楚涵雅', text: '方洛！', mood: 'cry' },
      { nar: '接力棒丢在跑道上。袖章歪了。' }
    ]);
    State.flag('弃棒', '是');

    /* D27-08 推理 */
    await UI.fade('傍晚 · 医务室', 620);
    Stage.loadScene('infirmary', { variant: 'evening', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'zhaofeiyang', kind: 'npc', char: 'zhaofeiyang', label: '赵飞扬', x: 300, y: 472 });
    Stage.add({ id: 'tiyu', kind: 'npc', char: 'tiyu', label: '体育老师', x: 560, y: 470 });
    Stage.add({ id: 'xiaoyi', kind: 'npc', char: 'xiaoyi', label: '校医李老师', x: 620, y: 470 });

    await UI.script([
      { nar: '赵飞扬坐在病床边，捂着胳膊，装受害者。' },
      { who: '赵飞扬', text: '他自己撞上来的。' },
      { who: '体育老师', text: '说清楚。' }
    ]);
    var caught = await deduce();
    if (caught) {
      State.flag('推理', '全对');
      State.log('推理：三条证据全对，赌注揭开');
      await UI.script([
        { who: '方洛', text: '交接区的位置、变道的方向、起步的距离。三条都在。' },
        { nar: '裁判把本子合上。赵飞扬的肩膀塌了下去。' },
        { who: '赵飞扬', text: '他说……赢了就借我一周作业。', mood: 'cry' },
        { nar: '医务室里没有人笑。' }
      ]);
    } else {
      State.flag('推理', '摆错');
      State.log('推理：顺序摆错，只认「不小心的」');
      await UI.script([
        { who: '赵飞扬', text: '我……不小心的。' },
        { nar: '他低着头，再问就不说了。' }
      ]);
    }

    /* D27-09 处置 */
    var deal = await UI.choose('体育老师、裁判、校医都在。', [
      { text: '要他当众道歉' },
      { text: '放过他' },
      { text: '交给老师', note: '原著（不追加惩罚）' }
    ]);
    if (deal === 0) {
      State.flag('处置', '道歉');
      await UI.script([
        { who: '赵飞扬', text: '对不起。' },
        { nar: '说完他就跑了。' }
      ]);
    } else if (deal === 1) {
      State.flag('处置', '放过');
      await UI.script([
        { nar: '他被带走，没有人再提这件事。' }
      ]);
    } else {
      State.flag('处置', '老师');
      await UI.script([
        { who: '体育老师', text: '名字记下，回头处理。' }
      ]);
    }

    /* D27-10 长廊与拉勾（时刻四） */
    await UI.fade('长廊', 620);
    Stage.walkTo('chuhanya', 896, 486, 900);
    if (optional() && await Stage.optionalTarget('bench3', '坐一下长椅（可跳过）', 9000)) {
      await UI.script([
        { nar: '长椅上有一道被坐得发亮的痕。' },
        { nar: '很凉。' }
      ]);
      State.flag('坐过长椅', '是');
    }

    await UI.script([
      { nar: '她蹲在门口，脸埋在膝盖上，不出声。' },
      { nar: '递过去的纸她不接。讲道理，她也不接。' }
    ]);
    var comfort = await UI.choose('她还蹲着。', [
      { text: '「明年，我们再赢二班一次。」', note: '原著 · 完美时刻', rel: true },
      { text: '陪她蹲着，不说话' },
      { text: '「下次我帮你跑。」', note: '楚 −1', rel: true }
    ]);
    if (comfort === 0) {
      State.flag('安慰', '新约定');
      relChu(1, 3, '安慰：提出来年再赢二班');
      await UI.script([
        { who: '方洛', text: '明年，我们再赢二班一次。' },
        { nar: '她抬起头，看了你很久。' },
        { nar: '然后把手伸了出来，小指翘着。' },
        { nar: '小指勾上小指。' }
      ]);
      await awardMomentFour();
    } else if (comfort === 1) {
      State.flag('安慰', '陪蹲');
      relChu(1, 3, '安慰：陪她蹲着');
      await UI.script([
        { nar: '你蹲在她旁边，什么也没说。' },
        { nar: '过了很久，她先把手伸出来。' },
        { nar: '小指勾上小指。' }
      ]);
      await awardMomentFour();
    } else {
      State.flag('安慰', '我帮你跑');
      State.rel('chu', -1);
      State.log('安慰：下次我帮你跑；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '下次我帮你跑。' },
        { nar: '她站起来，走进医务室，没有回头。' }
      ]);
    }

    if (optional()) {
      await UI.script([
        { nar: '她先站起来，把裤腿上的灰拍掉，再回头看了一眼长廊尽头。' },
        { nar: '没说话就走了。' }
      ]);
    }

    /* D27-11 月结 */
    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home3', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '挂历翻到十二月。期末那格还没圈。' },
      { inner: '还有一个月。' }
    ]);
    /* T-CH3-03 已定：记分牌只显示三条锚点（−10／−7／−3），不做逐项加总；
       非原著路线（拔河负或决赛未第一）不显示终场具体分差。 */
    if (State.get('拔河') === '胜' && State.get('决赛') === '第一') {
      State.flag('分差', '-3');
      State.log('终场：二班领先三分（记分牌第三条锚点）');
      await UI.script([
        { nar: '夜里电视的体育快讯滚过一行：班级总分，二班领先三分。' }
      ]);
    } else {
      State.log('终场：总分未追上（不显示具体分差）');
    }
    await dayEnd(27);
    await monthEnd();
    /* 结束卡由 main.js 的 playChapter 统一出一次，避免重复弹面板 */
  }

  async function awardMomentFour() {
    if (State.moment('moment4', '时刻四 · 长廊下的拉勾约定')) {
      State.coin(2);
      State.s.exp += 200;
      State.log('时刻四「长廊下的拉勾约定」：硬币 +2、经验 +200');
    }
    await UI.moment('完美人生时刻 · 四', '长廊下的拉勾约定', 1400);
    await UI.script([{ nar: '明年，我们再赢二班一次。' }]);
  }

  /* 月目标与任务结算（只发一次） */
  async function monthEnd() {
    State.s.tasks = State.s.tasks || {};
    var first = State.get('决赛') === '第一';

    if (first && State.s.tasks.body !== '达成') {
      State.s.tasks.body = '达成';
      State.coin(10);
      State.s.exp += 1000;
      State.log('任务「少年意气强体魄」达成：硬币 +10、经验 +1000');
      UI.toast('叮');
      await taskPanel('任务结算', '完美人生系统', rows([
        ['少年意气强体魄', '达成（自选项目年级第一）'],
        ['奖励', '硬币 +10、经验 +1000'],
        ['备注', '原著只写达成，结算数值为设计值']
      ]) + '<p class="panel-note">这不是完美人生时刻。</p>');
    } else if (!first && State.s.tasks.body !== '达成') {
      State.s.tasks.body = '未达成';
      State.log('任务「少年意气强体魄」未达成');
    }

    var goal = State.s.monthGoal;
    var done = false;
    if (goal === 'body') {
      done = State.s.km >= 60 && first;
      State.flag('月目标达成', done ? '是' : '否');
    } else if (goal === 'books') {
      done = true;
      State.flag('月目标达成', '是');
    } else if (goal === 'arts') {
      /* T-CH3-02：结课考在第二十八日，月结只记进度，奖励延后 */
      State.flag('月目标达成', '待结课考');
    }

    if (done && !State.s.tasks.monthPaidNov) {
      State.s.tasks.monthPaidNov = true;
      State.coin(5);
      State.s.exp += 500;
      State.log('十一月月目标达成：硬币 +5、经验 +500');
      UI.toast('叮');
    }
  }

  /* ---------------- 十一月月结与第三章结束卡 ---------------- */

  async function chapterEnd() {
    State.s.chapterDone = '3';
    if (window.Game && Game.saveMeta) Game.saveMeta();
    if (window.Game && Game.saveEnd) Game.saveEnd();

    await UI.fade('十一月月结', 700, 'chapter');
    var goalLine = State.get('月目标达成');
    var verdict = (State.get('决赛') === '第一'
      ? '自选项目第一，任务达成；'
      : '自选项目没拿到第一，任务未达成；') +
      (State.s.monthGoal === 'arts'
        ? '十一月目标记进度（练琴 ' + State.s.piano + ' / 8），奖励待结课考。'
        : (goalLine === '是' ? '十一月目标走满。' : '十一月目标没有走满。')) +
      (State.get('递纸巾') === '是' ? '林荫道上递了纸巾。' : '林荫道上没有递纸巾。') +
      (State.get('安慰') === '新约定' || State.get('安慰') === '陪蹲' ? '长廊上拉了勾。' : '长廊上没有拉勾。');

    await UI.panel({
      title: '十一月 · 月结',
      tag: '第三章 · 少年意气',
      body: rows([
        ['系统任务', '少年意气强体魄 ' + (State.s.tasks.body || '—')],
        ['月目标', goalText()],
        ['目标进度', progressText()],
        ['月目标达成', goalLine + (State.s.monthGoal === 'arts' ? '（奖励延后）' : '')],
        ['百米测试', State.get('测试成绩') || '—'],
        ['决赛', (State.get('决赛') || '—') + (State.get('提神糖') === '用掉' ? '（提神糖）' : '')],
        ['接力', (State.get('接力') || '—') + ' · 一班第二 · 二班总分胜'],
        ['班级总分', State.get('分差') === '-3' ? '二班领先 3 分' : '总分未追上'],
        ['拔河', State.get('拔河') || '—'],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['周薇', relLine('zhou')],
        ['完美时刻', momentCount()]
      ]) + '<p class="panel-note">' + verdict + '</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });

    var choice = await UI.panel({
      title: '第三章 · 少年意气 · 完',
      tag: '第三章灰盒',
      body:
        '<p class="panel-note">第 19–27 日已接入：期末赌约、战书与报名、河堤、结伴上学与时刻三、体育课与清创、校门受挫、前夜、运动会上午与围堵、运动会下午与长廊拉勾。</p>' +
        '<p class="panel-note">状态已写入浏览器本地：每日日初快照（含第 26、27 日两个键）、任务链、月目标、称呼、硬币与钢镚、时刻 2/4→4/4、19 个演出级标记。</p>' +
        '<p class="panel-note">美术已接入：医务室四层底图（上午／傍晚）、8 套行走（6 帧走 + 4 帧待机）、5 人 × 4 表情胸像、19 格道具；脚点带、走位与存档格式未变。</p>' +
        (State.s.monthGoal === 'arts'
          ? '<p class="panel-note">十一月目标「德艺双馨」只记进度（练琴 ' + State.s.piano + ' / 8）：达成与奖励待第二十八日结课考判定。</p>'
          : '') +
        '<p class="panel-note">未做：系统小卖部轮换商品、第二部（寒假之后）、触屏竖屏 1× 字号打磨。第四章第 28–31 日可直接续接。</p>',
      actions: [
        { text: '继续（进入第四章）', value: 'continue' },
        { text: '回到第二十七日开头', value: 'replay' },
        { text: '回到标题', value: 'title', ghost: true }
      ]
    });

    if (choice === 'continue') return 'next';
    return choice;
  }

  /* ---------------- 入口 ---------------- */

  var SCRIPTS = {
    19: day19, 20: day20, 21: day21, 22: day22, 23: day23,
    24: day24, 25: day25, 26: day26, 27: day27
  };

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
    monthEnd: monthEnd
  };
})();
