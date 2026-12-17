'use strict';

/* 第二章灰盒 · 崭露头角（第 11–18 日 · 原著第 14–23 章）
   节点、抉择、数值与验收口径取自 design/CHAPTER2_DESIGN.md；
   台词按 design/CHARACTERS.md 的口吻与红线写，规则只认 design/GAME_DESIGN.md。
   场景沿用第一章引擎：2.5D 舞台、四向走位、脚点 y 排序、HD2D 四层底图与每日日初快照。
   501／深秋教室底图在 assets/scenes，20 张胸像与 15 件道具在 assets/ch2；
   16 名角色（含 T-CH2-04 曹子建复用的通用同学）使用 assets/chars 的四向 6 走 + 4 待机源图，
   缺图时回退到 pixel.js SPECS / prop。 */

var Chapter2 = (function () {

  var GOALS = {
    music: { id: '音乐神童之路', target: '练琴累计 6 次' },
    body: { id: '强健体魄', target: '累计 30 公里' },
    fame: { id: '县城名人', target: '接受一次晚报采访' }
  };

  /* 过场日结算（CHAPTER2_DESIGN 2.1）：checkin = 上课日数，train = 月目标训练日数。
     第 11 日的国庆七天按假期处理：不打卡，但计入训练。 */
  var SKIP_PLAN = {
    11: { checkin: 0, train: 7 },
    12: { checkin: 0, train: 0 },
    13: { checkin: 0, train: 0 },
    14: { checkin: 4, train: 4 },
    15: { checkin: 3, train: 3 },
    16: { checkin: 0, train: 0 },
    17: { checkin: 2, train: 2 },
    18: { checkin: 1, train: 1 }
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
    if (State.s.monthGoal === 'music') return '练琴 ' + State.s.piano + ' / 6 次';
    if (State.s.monthGoal === 'fame') return State.get('晚报采访') === '是' ? '采访已完成' : '晚报采访尚未发生';
    return '公里 ' + State.s.km + ' / 30';
  }

  function taskText() {
    var t = State.s.tasks || {};
    var parts = [];
    if (t.emerge) parts.push('崭露头角（' + t.emerge + '）');
    if (t.further) parts.push('更进一步（' + t.further + '）');
    if (t.body) parts.push('少年意气强体魄（' + t.body + '）');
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

  function taskPanel(title, tag, body) {
    return UI.panel({ title: title, tag: tag, body: body, actions: [{ text: '知道了', value: 'ok' }] });
  }

  function optional() {
    return UI.isOptionalOn();
  }

  /* ---------------- 日初：过场日结算 + 日初快照前状态 ---------------- */

  async function preface(day) {
    var def = CHAPTER2_DAYS[day];
    State.s.chapter = 2;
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
    var key = 'c2-day-' + day;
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
      if (State.s.monthGoal === 'music' && plan.train > 0) {
        State.s.piano += plan.train;
        State.log('自动练琴：+' + plan.train + ' 次');
        gains.push(['自动练琴 · ' + plan.train + ' 天', '练琴 +' + plan.train + ' 次']);
      }
      State.s.settled[key] = true;
    }

    if (day > 11) await UI.fade('第' + day + '日 · ' + def.date, 620, 'bell');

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
        ['周薇', relLine('zhou')]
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

  /* ---------------- 第十一日 · 家访（10 月 8 日 周五） ---------------- */

  async function day11() {
    Stage.loadScene('home2', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'xiaolin', kind: 'npc', char: 'xiaolin', label: '小林老师', x: 760, y: 440, look: '她穿着碎花衬衫，丸子头有点松。' });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 196, y: 416 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 700, y: 436 });

    await UI.script([
      { nar: '国庆七天假一晃就过去了。家里的电视一直开着，节目单翻来覆去还是那几样。' },
      { nar: '10 月 8 日，星期五。傍晚，小林老师来家访。' },
      { who: '妈妈', text: '老师快坐，家里乱。' },
      { nar: '妈妈倒了水，搪瓷缸放在茶几上，杯口有一道磕痕。' }
    ]);
    State.flag('家访', '是');

    await Stage.awaitTarget('table', '走到茶几边');
    await UI.script([
      { nar: '小林老师把家访记录本放在膝上，又从包里抽出一张成绩单。' },
      { nar: '英语那一栏被红笔圈着，圈得比别处重。' }
    ]);

    var look = await UI.choose('成绩单摊在茶几上。', [
      { text: '看一眼那个红圈', note: '演出' },
      { text: '不看，先听老师说' }
    ]);
    if (look === 0 && optional()) {
      await UI.script([
        { nar: '红笔在纸上压出一点痕，指腹蹭过去能感觉到。' },
        { inner: '英语只扣了三分。其余几栏，她大概已经看过了。' }
      ]);
      State.flag('看过成绩单', '是');
    } else if (look === 0) {
      await UI.script([{ inner: '英语只扣了三分。' }]);
      State.flag('看过成绩单', '是');
    }

    await UI.script([
      { who: '小林老师', text: '方洛这学期英语进步很快。英语只扣了三分。', mood: 'smile' },
      { who: '小林老师', text: '市里有个英语风采大赛，学校先内部选，十六进二。' },
      { who: '小林老师', text: '笔试加一对一口试。你要是愿意，老师给你报上，好不好？' },
      { inner: '一个金奖，十枚硬币。统子哥的算盘打得比老师还快。' }
    ]);

    var accept = await UI.choose('爸妈都看着你，谁都没先开口。', [
      { text: '「行。」', note: '原著 · 任务发布', rel: true },
      { text: '「我……不太想。」' }
    ]);

    if (accept === 1) {
      State.flag('比赛应下', '被劝后应下');
      await UI.script([
        { who: '方洛', text: '我……不太想。' },
        { who: '小林老师', text: '没关系，你再想想。', mood: 'calm' },
        { nar: '老师没有生气。爸妈在门口对看了一眼。' },
        { who: '爸爸', text: '去见见世面，不亏。' },
        { who: '妈妈', text: '报了名也不耽误写作业。' },
        { inner: '……行吧，两票对一票。' }
      ]);
    } else {
      State.flag('比赛应下', '应下');
      await UI.script([
        { who: '方洛', text: '行。' },
        { who: '小林老师', text: '那老师明天就把名字报上去。', mood: 'smile' }
      ]);
    }

    State.s.tasks.emerge = '进行中';
    State.log('任务「崭露头角」发布');
    UI.toast('叮');
    await taskPanel('任务发布', '完美人生系统', rows([
      ['任务', '崭露头角'],
      ['条件', '市英语风采大赛金奖及以上'],
      ['奖励', '硬币 10、经验 1000'],
      ['截止', '第十六日市赛']
    ]) + '<p class="panel-note">任务行在视野角落淡入，只有你看得见。</p>');

    if (optional() && await Stage.optionalTarget('tv', '按掉任务行（可跳过）', 9000)) {
      await UI.script([
        { nar: '你把任务行按掉。它缩成角落里的一个小点。' },
        { inner: '一个金奖，十枚硬币。先记着。' }
      ]);
      State.flag('看过任务行', '是');
    }

    await Stage.awaitTarget('door', '送老师出门');
    await UI.script([
      { nar: '老师换鞋的时候，爸爸把门拉开，人站在门边没动。' },
      { who: '小林老师', text: '下周集训，我提前通知。' },
      { nar: '妈妈一直送到楼道口才回来。' }
    ]);
    if (optional()) {
      await UI.script([
        { nar: '爸爸清了一下嗓子，最后只说了一句「慢点」。' },
        { inner: '大人的话，常常有一半留在嗓子里。' }
      ]);
    }

    await UI.fade('傍晚 · 篮球场', 620);
    Stage.loadScene('court2', { variant: 'evening', spawn: { x: 300, y: 476 } });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 740, y: 470 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 640, y: 470 });

    await UI.script([
      { nar: '球场边，张伟抱着一只磨掉皮的小玩偶，正一个个数人。' },
      { who: '张伟', text: '一、二……完了完了，少一个。' },
      { who: '苏小晴', text: '少一个也能打，三对三呗。' }
    ]);

    var help = await UI.choose('张伟抱着玩偶，耳朵都被他抠卷了。', [
      { text: '帮他去喊人', note: '演出' },
      { text: '站着等' }
    ]);
    if (help === 0) {
      State.flag('帮喊过人', '是');
      await UI.script([
        { nar: '你朝球场另一头喊了两声，有人应了。' },
        { who: '张伟', text: '洛哥！你真是我亲哥！', mood: 'smile' }
      ]);
    } else {
      await UI.script([{ nar: '张伟自己跑开了，跑两步又回头看一眼玩偶。' }]);
    }

    await UI.script([
      { nar: '摩托声由远及近，在球场边停了。' },
      { nar: '苏父摘下头盔夹在腋下，只对球场点了下头，没有进来。' },
      { nar: '苏小晴跑过去，跑到一半又停住，回头看了一眼球场。' }
    ]);
    State.flag('苏父照面', '是');
    if (optional()) {
      await UI.script([
        { nar: '她站在摩托车旁边，两只手在身侧攥了一下。' },
        { inner: '大人的沉默，有时候比话还响。' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([{ nar: '回家时，挂历已经翻到十月，八号那一格还空着。' }]);

    await dayEnd(11);
  }

  /* ---------------- 第十二日 · 西瓜（10 月 9 日 周六） ---------------- */

  async function day12() {
    Stage.loadScene('court2', { variant: 'day', spawn: { x: 300, y: 476 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 470 });
    Stage.add({ id: 'sufu', kind: 'npc', char: 'sufu', label: '苏父', x: 820, y: 456, look: '他把头盔夹在腋下，站在篮架侧边。' });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 180, y: 470 });

    await UI.script([
      { nar: '10 月 9 日，星期六。上午的球场刚被晒热。' },
      { nar: '苏父把一只冰西瓜放在篮架下，瓜底下垫着报纸。' }
    ]);

    await Stage.awaitTarget('hoop', '走到篮架下');
    var news = await UI.choose('报纸被瓜压住一半。', [
      { text: '看一眼报纸的日期', note: '演出' },
      { text: '先看瓜' }
    ]);
    if (news === 0) {
      State.flag('看过报纸', '是');
      await UI.script([{ nar: '报纸是当天的。边角被西瓜洇出一块深色。' }]);
    } else {
      await UI.script([{ nar: '瓜皮上还挂着水珠。' }]);
    }

    await UI.script([
      { nar: '苏小晴蹲下切瓜，刀口歪歪扭扭。她拿起一块递过来。' },
      { nar: '递到一半，她又收回去，在瓜角咬了一口，再递过来。' },
      { who: '苏小晴', text: '给。甜。' }
    ]);
    if (optional()) {
      await UI.script([{ nar: '她咬在瓜角，没有咬中间。' }]);
    }

    var take = await UI.choose('那块瓜停在你面前。', [
      { text: '掰开，只吃没咬过的半边', note: '原著 · 她会误会', rel: true },
      { text: '直接吃掉', note: '晴 +1', rel: true },
      { text: '「你咬过了。」', note: '晴 −1', rel: true }
    ]);

    if (take === 1) {
      State.flag('西瓜', '吃掉');
      State.rel('qing', 1, 2);
      State.log('直接吃掉西瓜；' + State.relLog('qing'));
      await UI.script([
        { nar: '你接过瓜，直接咬了一口。' },
        { nar: '苏小晴愣住了，手还停在半空。' },
        { who: '苏小晴', text: '……你还真吃啊。' },
        { nar: '她转过身去切第二块，切得比刚才整齐。' }
      ]);
    } else if (take === 2) {
      State.flag('西瓜', '说破');
      State.rel('qing', -1);
      State.log('说破西瓜；' + State.relLog('qing'));
      await UI.script([
        { who: '方洛', text: '你咬过了。' },
        { who: '苏小晴', text: '我咬过怎么了！', mood: 'angry' },
        { nar: '她把那块瓜塞回自己嘴里，腮帮子鼓成仓鼠。' },
        { inner: '……好像说错话了。' }
      ]);
    } else {
      State.flag('西瓜', '掰开');
      await UI.script([
        { nar: '你把瓜掰成两半，只吃了没咬过的那半边。' },
        { nar: '苏小晴看着你手里的半边瓜，慢慢把剩下那块收了回去。' },
        { who: '苏小晴', text: '哦。' },
        { inner: '她好像误会了什么。' }
      ]);
    }

    if (take === 0 || take === 2) {
      await UI.script([
        { nar: '再上场的时候，球很少到她手里。' },
        { nar: '她抢球、挡位，就是不怎么传给你。' }
      ]);
      if (optional()) {
        var pass = await UI.choose('她又一次在你旁边跑过。', [
          { text: '把球传给她', note: '演出' },
          { text: '自己投' }
        ]);
        if (pass === 0) {
          State.flag('传过球', '是');
          await UI.script([
            { nar: '你把球推过去。她愣了一下，接住，上篮。' },
            { nar: '球进了。她没说话，只把球衣下摆拽了拽。' }
          ]);
        } else {
          await UI.script([{ nar: '你自己出手。球在篮圈上转了一圈，掉了。' }]);
        }
      }
    }

    var fix = await UI.choose('这场球总得有个收场。', [
      { text: '赢她一回', note: '原著 · 晴 +1', rel: true },
      { text: '道歉' },
      { text: '请她吃棒棒糖', note: '钢镚 −5 角 · 晴 +1', rel: true, locked: State.s.wallet.change < 5 }
    ]);

    if (fix === 0) {
      State.flag('和好方式', '赢');
      var won = false;
      for (var attempt = 0; attempt < 3 && !won; attempt++) {
        won = await UI.timing('一对一 · 第 ' + (attempt + 1) + ' 次出手', { delay: 700, window: 340 });
        if (!won) await UI.script([{ nar: '没进。她抱着球，挑了下眉。' }]);
      }
      State.rel('qing', 1, 3);
      State.log((won ? '赢她一回' : '三次没进，和好但没赢') + '；' + State.relLog('qing'));
      await UI.script([
        { nar: won ? '球擦着板进网。她扑过来，一巴掌拍在你手上。' : '第三次还是没进。她把球夹在腋下，先笑出了声。' },
        { who: '苏小晴', text: '行吧，算你有点本事。', mood: 'smile' }
      ]);
      if (optional()) {
        await UI.script([{ nar: '击掌之前，她先在裤子上擦了两下手。' }]);
      }
    } else if (fix === 1) {
      State.flag('和好方式', '道歉');
      State.log('道歉；苏小晴没接话');
      await UI.script([
        { who: '方洛', text: '刚才……算我的。' },
        { who: '苏小晴', text: '哼。' },
        { nar: '她别过脸，把球扔给你，自己去看台边喝水了。' }
      ]);
    } else {
      State.flag('和好方式', '糖');
      if (!hasItem('棒棒糖')) {
        await UI.fade('球场 · 小卖部', 520);
        Stage.loadScene('shop', { variant: 'dusk', spawn: { x: 320, y: 478 } });
        Stage.add({ id: 'laodaye', kind: 'npc', char: 'laodaye', label: '老大爷', x: 566, y: 414 });
        await Stage.awaitTarget('counter', '走到柜台前');
        await UI.script([
          { who: '老大爷', text: '草莓的？五角。' },
          { nar: '钢镚落在玻璃柜台上，响了一声。' }
        ]);
        State.change(-5);
        State.item('棒棒糖', 1);
        State.log('钢镚 −5 角；得到棒棒糖');
        await UI.fade('回到球场', 520);
        Stage.loadScene('court2', { variant: 'day', spawn: { x: 300, y: 476 } });
        Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 560, y: 470 });
      }
      State.rel('qing', 1, 3);
      State.log('请她吃棒棒糖；' + State.relLog('qing'));
      await UI.script([
        { nar: '你把棒棒糖递过去。她接过来，先看了看颜色。' },
        { who: '苏小晴', text: '草莓的。算你识货。', mood: 'smile' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([{ nar: '晚饭时，妈妈问你球打得怎么样。你说还行。' }]);
    await dayEnd(12);
  }

  /* ---------------- 第十三日 · 走廊（10 月 11 日 周一） ---------------- */

  async function day13() {
    Stage.loadScene('corridor2', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 640, y: 450, look: '她站在走廊中间，记名本夹在腋下。' });
    Stage.add({ id: 'houjian', kind: 'npc', char: 'classmate', label: '侯建', x: 420, y: 466 });
    Stage.add({ id: 'letianyang', kind: 'npc', char: 'letianyang', label: '乐天阳', x: 840, y: 470, look: '他靠在窗边，一副看热闹的样子。' });

    await UI.script([
      { nar: '10 月 11 日，星期一。课间，走廊里在玩老鹰捉小鸡。' },
      { nar: '楚涵雅站在走廊中间不动。等他们停下来，她才开口。' },
      { who: '楚涵雅', text: '再跑我就记名字。', mood: 'angry' }
    ]);

    await Stage.awaitTarget('chuhanya', '走到楚涵雅面前');
    var admit = await UI.choose('她的笔已经按在记名本上了。', [
      { text: '主动认错', note: '原著 · 楚 +1', rel: true },
      { text: '替侯建求情' },
      { text: '顶嘴：「跑两步也记？」', note: '楚 −1', rel: true }
    ]);

    if (admit === 0) {
      State.flag('走廊', '认错');
      State.rel('chu', 1, 2);
      State.log('走廊认错；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '是我带的头。' },
        { who: '楚涵雅', text: '……' },
        { nar: '她看了你两秒，把本子合上。' },
        { who: '楚涵雅', text: '下次课间不准在走廊跑。' }
      ]);
    } else if (admit === 1) {
      State.flag('走廊', '求情');
      await UI.script([
        { who: '方洛', text: '侯建跑得慢，抓不着他。记我的话，算我一份。' },
        { who: '楚涵雅', text: '一人做事一人当。' },
        { nar: '她还是把侯建的名字写上了。' }
      ]);
    } else {
      State.flag('走廊', '顶嘴');
      State.rel('chu', -1);
      State.log('走廊顶嘴；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '跑两步也记？' },
        { who: '楚涵雅', text: '记上。', mood: 'angry' },
        { nar: '她写下你的名字，笔尖压得很重。' }
      ]);
    }

    await Stage.awaitTarget('notice2', '走到宣传栏');
    var paper = await UI.choose('宣传栏右下角贴着一张名单，纸角被风掀起又落下。', [
      { text: '按住纸角', note: '演出' },
      { text: '看一眼就走' }
    ]);
    if (paper === 0) {
      State.flag('按过名单', '是');
      await UI.script([{ nar: '纸角不再翻了。名单上是几个陌生的名字。' }]);
    }

    if (optional() && await Stage.optionalTarget('window', '窗光落在墙裙上（可跳过）', 9000)) {
      await UI.script([
        { nar: '窗光斑移到墙裙上，能看见浮尘一粒一粒地走。' },
        { inner: '九岁的课间，长得很。' }
      ]);
      State.flag('挡过光', '是');
    }

    await UI.fade('教室', 620);
    Stage.loadScene('classroom2', { variant: 'autumn', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'xiaolin', kind: 'npc', char: 'xiaolin', label: '小林老师', x: 486, y: 384 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 700, y: 430 });
    Stage.add({ id: 'letianyang', kind: 'npc', char: 'letianyang', label: '乐天阳', x: 840, y: 452 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 456 });
    /* T-CH2-04：初选第四人曹子建，零台词，只在名单与起立时出现，复用通用同学行走图 */
    Stage.add({ id: 'caozijian', kind: 'npc', char: 'classmate', label: '曹子建', x: 588, y: 452 });

    await UI.script([
      { nar: '上午最后一节，小林老师站在讲台上。' },
      { who: '小林老师', text: '初选四个人：方洛、温书瑶、周薇、曹子建。' },
      { who: '小林老师', text: '十六进二，笔试加一对一口试。' },
      { nar: '四个人站起来。黑板上并排写下四个名字。' }
    ]);
    State.flag('初选', '是');

    await Stage.awaitTarget('chuhanya', '走到楚涵雅桌边');
    await UI.script([
      { nar: '楚涵雅没有抬头。名单上没有她。' },
      { inner: '她英语不差。为什么没报？' }
    ]);

    var note = await UI.choose('你可以写一张纸条问一句。', [
      { text: '传纸条问她', note: '次级抉择 · 情报' },
      { text: '不传' }
    ]);

    if (note === 0) {
      State.flag('纸条', '传');
      await UI.script([
        { nar: '纸条折成小方块，从桌下推过去。' },
        { who: '乐天阳', text: '哟，双重标准。' },
        { nar: '他凑过来看，被楚涵雅用尺子挡开。' },
        { who: '楚涵雅', text: '传纸条的也记上。', mood: 'angry' },
        { nar: '她翻开违纪本，把自己的名字也写了进去。笔尖写到一半顿了一下。' }
      ]);
      State.flag('情报·数学邀请赛', '有');
      State.flag('乐天阳梁子', '是');
      State.log('传纸条：情报「数学邀请赛」；乐天阳梁子');
      if (optional()) {
        var keep = await UI.choose('被拆台以后，纸条还在你手里。', [
          { text: '把纸条撕了', note: '演出' },
          { text: '收进兜里', note: '演出' }
        ]);
        State.flag('纸条', keep === 0 ? '传（撕）' : '传（留）');
        await UI.script([{ nar: keep === 0 ? '纸条被撕成几条。' : '你把纸条叠好，塞进兜里。' }]);
      }
      await UI.script([
        { who: '楚涵雅', text: '我在备战数学邀请赛。' },
        { who: '楚涵雅', text: '不是不报。' },
        { inner: '原来是这样。' }
      ]);
    } else {
      State.flag('纸条', '不传');
      await UI.script([{ nar: '纸条在手里捏了一会儿，最后没有递出去。' }]);
    }

    await Stage.awaitTarget('chuhanya', '看她记完名字');
    await UI.script([
      { nar: '她记完名字，把本子合上，用尺子压平。' },
      { nar: '再抬眼看向走廊的时候，脸上没有胜利的表情。' }
    ]);

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(13);
  }

  /* ---------------- 第十四日 · 集训首日（10 月 18 日 周二） ---------------- */

  async function day14() {
    Stage.loadScene('room501', { variant: 'training', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 272, y: 492 });
    Stage.add({ id: 'chenziang', kind: 'npc', char: 'chenziang', label: '陈子昂', x: 528, y: 492 });
    Stage.add({ id: 'zhouwei', kind: 'npc', char: 'zhouwei', label: '周薇', x: 700, y: 486 });

    await UI.script([
      { nar: '10 月 18 日，星期二。集训室在五楼，门牌上的 5 缺一笔。' },
      { nar: '推门前，门牌又晃了一下。' }
    ]);

    var sign = await UI.choose('门牌掉了一角漆。', [
      { text: '扶一下门牌', note: '演出' },
      { text: '直接进' }
    ]);
    if (sign === 0) {
      State.flag('扶过门牌', '是');
      await UI.script([{ nar: '门牌回正了。数字还是缺一笔。' }]);
    }

    await Stage.awaitTarget('podium', '走到讲台前');
    await UI.script([
      { nar: '教室里摆着三人桌，前后排得很开。' },
      { who: '陈子昂', text: '方洛，我坐这儿行吗？' },
      { nar: '他话还没说完，温书瑶已经在靠窗的位置坐下了。' },
      { nar: '周薇站在门口，抱着讲稿，还没找位置。' }
    ]);

    var seat = await UI.choose('落单的人还站着。', [
      { text: '提议拼三人桌，让温书瑶去陪周薇', note: '原著 · 温 +1', rel: true },
      { text: '自己去陪周薇坐', note: '周 +1', rel: true },
      { text: '和陈子昂坐', note: '情报 · 市赛题型' }
    ]);

    if (seat === 0) {
      State.flag('排座', '三人桌');
      State.rel('wen', 1, 2);
      State.log('排座：三人桌；' + State.relLog('wen'));
      await Stage.walkTo('wenshuyao', 368, 492, 800);
      await Stage.walkTo('zhouwei', 232, 492, 800);
      await UI.script([
        { nar: '温书瑶把布袋口卷了两折，抱起来时先看了一眼原本的座位。' },
        { who: '温书瑶', text: '周薇，这边坐。' },
        { nar: '周薇先看了看椅子，又看了看温书瑶，才坐下。' }
      ]);
    } else if (seat === 1) {
      State.flag('排座', '陪周薇');
      State.rel('zhou', 1, 1);
      State.log('排座：陪周薇；' + State.relLog('zhou'));
      await Stage.walkTo('zhouwei', 232, 492, 800);
      await UI.script([
        { nar: '你在周薇旁边坐下。她往里让了让，讲稿抱得更紧。' },
        { who: '周薇', text: '……谢谢。' },
        { nar: '陈子昂挠了下头，自己找了个位置。' }
      ]);
    } else {
      State.flag('排座', '陈子昂');
      State.flag('情报·市赛题型', '有');
      State.flag('陈子昂服气', '是');
      State.log('排座：与陈子昂坐；陈子昂记「服气」；情报「市赛题型」');
      await UI.script([
        { who: '陈子昂', text: '谢了。' },
        { nar: '他把笔记本推过来，上面记着市赛的题型。' },
        { who: '陈子昂', text: '去年考了看图说话，还有一段科普阅读。' }
      ]);
    }

    await UI.script([
      { nar: '课间，温书瑶把一道时态题推到你面前。' },
      { who: '温书瑶', text: '这个 yesterday，是不是要用过去式呀？' }
    ]);
    await Stage.awaitTarget('wenshuyao', '给温书瑶讲题');
    await UI.script([
      { nar: '你刚写了两个词，楚涵雅从门口走进来。' },
      { who: '楚涵雅', text: '集训不是给你讲题的。', mood: 'angry' },
      { nar: '她说完就走。走到门口，又回头看了一眼黑板上的名单。' }
    ]);
    State.flag('讲过时态题', '是');

    if (optional() && await Stage.optionalTarget('notice2', '看一眼集训名单（可跳过）', 9000)) {
      await UI.script([
        { nar: '名单上四个名字，最后一个被红笔圈了起来。' },
        { inner: '十六进二。她大概算过。' }
      ]);
    }

    var shop = await UI.choose('系统小卖部在视野角落亮了一下。', [
      { text: '看一圈轮换位', note: '演出' },
      { text: '关掉' }
    ]);
    if (shop === 0) {
      State.flag('看过轮换', '是');
      await UI.script([
        { nar: '轮换位已经换过货。架子上摆着一双球鞋和一根棒棒糖。' },
        { inner: '现在用不上。看看就好。' }
      ]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(14);
  }

  /* ---------------- 第十五日 · 校内选拔（10 月 22 日 周五） ---------------- */

  async function day15() {
    Stage.loadScene('room501', { variant: 'training', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'xiaolin', kind: 'npc', char: 'xiaolin', label: '小林老师', x: 464, y: 410 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 232, y: 492 });
    Stage.add({ id: 'zhouwei', kind: 'npc', char: 'zhouwei', label: '周薇', x: 632, y: 486 });

    await UI.script([
      { nar: '10 月 22 日，星期五。集训室的黑板上写着：十六进二。' },
      { who: '小林老师', text: '笔试三题，选中就定，不能改。' }
    ]);

    var quiz = [
      { q: 'There ＿＿ a pen and two rulers on the desk.', opts: ['is', 'are', 'be', 'am'], a: 0 },
      { q: 'My uncle ＿＿ to the factory yesterday.', opts: ['walk', 'walks', 'walked', 'walking'], a: 2 },
      { q: 'The girl with long hair is ＿＿ mother.', opts: ['Lucy and Lily\'s', 'Lucy and Lilys', 'Lucy and Lily', 'Lucys and Lilys'], a: 0 }
    ];
    var wrong = 0;
    for (var qi = 0; qi < quiz.length; qi++) {
      await Stage.awaitTarget('podium', '走到讲台前领题纸');
      await UI.script([{ nar: '第 ' + (qi + 1) + ' 题：' + quiz[qi].q }]);
      var pick = await UI.choose('选出正确的一项。', quiz[qi].opts.map(function (o) {
        return { text: o };
      }));
      if (pick !== quiz[qi].a) {
        wrong++;
        await UI.script([{ nar: '你选的那一项下面，被红笔标了一道。' }]);
      }
    }
    State.flag('笔试', wrong ? '有错' : '全对');
    await UI.script([
      { nar: wrong ? '交卷时还差几分钟到二十分钟。' : '不到二十分钟就交了卷。' },
      { who: '小林老师', text: wrong ? '口试好好读，分能追回来。' : '不错。' }
    ]);

    await UI.script([
      { nar: '口试是挑一篇朗读。你读完，评委在本子上写了几个字。' }
    ]);
    State.flag('口试', wrong ? '追回' : '顺利');

    await Stage.awaitTarget('notice2', '走到公告栏前看榜');
    var board = await UI.choose('红纸名单用毛笔写，墨还没干透。', [
      { text: '看边角晕开的名字', note: '演出' },
      { text: '看第一名' }
    ]);
    if (board === 0) {
      await UI.script([{ nar: '边角那处晕开，名字有点糊。' }]);
    } else {
      await UI.script([{ nar: '第一行第一个名字是你。' }]);
    }
    State.flag('看过名单', '是');

    await UI.script([
      { nar: '温书瑶第二。周薇的名字在名单外面。' },
      { nar: '周薇背对人群站着，肩膀一抖一抖，没有出声。' }
    ]);
    if (optional()) {
      await UI.script([
        { nar: '她把讲稿卷成筒，又展开，来回两次。' },
        { nar: '温书瑶把自己那份名单往她那边推了一点。' }
      ]);
    }

    if (optional()) {
      await UI.choose('楚涵雅从门口走过，没有进来。', [
        { text: '先不说话，等周薇自己讲完', note: '演出' },
        { text: '马上接话' }
      ]);
      State.flag('等过她', '是');
    }

    var give = await UI.choose('温书瑶把名单折起来，走到你旁边。', [
      { text: '「让之前，先想清楚这个名额对你有多重。」', note: '原著 · 温 +1', rel: true },
      { text: '「要去让就去说。」', note: '温 −1', rel: true },
      { text: '「这是你考来的，别让。」', note: '温 +1', rel: true }
    ]);

    if (give === 0) {
      State.flag('让位', '衡量');
      State.flag('搭档', '周薇');
      State.rel('wen', 1, 3);
      State.log('让位：衡量；搭档周薇；' + State.relLog('wen'));
      await UI.script([
        { who: '温书瑶', text: '……她哭成那样。' },
        { who: '方洛', text: '让之前，先想清楚这个名额对你有多重。' },
        { nar: '她低头想了一会儿，还是抱着名单去找老师了。' },
        { nar: '周薇的名字被补进了名单第二个位置。' }
      ]);
    } else if (give === 1) {
      State.flag('让位', '催让');
      State.flag('搭档', '周薇');
      State.rel('wen', -1);
      State.log('让位：催让；搭档周薇；' + State.relLog('wen'));
      await UI.script([
        { who: '方洛', text: '要去让就去说。' },
        { nar: '她低下头，抱着名单就去了办公室。' },
        { nar: '周薇补上了名额。温书瑶回来的时候，没有看你。' }
      ]);
    } else {
      State.flag('让位', '别让');
      State.flag('搭档', '温书瑶');
      State.rel('wen', 1, 2);
      State.log('让位：别让；搭档温书瑶；' + State.relLog('wen'));
      await UI.script([
        { who: '方洛', text: '这是你考来的，别让。' },
        { nar: '她坐了下来，把名单压回桌面。' },
        { nar: '周薇抱着讲稿，一个人走了出去。' }
      ]);
    }

    await Stage.awaitTarget('podium', '离开集训室');
    await UI.script([{ nar: '窗户开着，风把题纸吹到了地上。' }]);
    var pickPaper = await UI.choose('题纸落在脚边。', [
      { text: '捡起来', note: '演出' },
      { text: '不管' }
    ]);
    if (pickPaper === 0) {
      State.flag('捡过题纸', '是');
      await UI.script([{ nar: '纸被捡起来时，边上有个鞋印。' }]);
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(15);
  }

  /* ---------------- 第十六日 · 市赛（10 月 24 日 周日） ---------------- */

  async function day16() {
    State.s.tasks = State.s.tasks || {};
    Stage.loadScene('home2', { variant: 'morning', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 196, y: 416 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 700, y: 436 });

    await UI.script([
      { nar: '10 月 24 日，星期日。天还没完全亮，妈妈就把水杯塞进了书包。' },
      { who: '爸爸', text: '别慌，就当去说句话。' },
      { nar: '爸爸把车钥匙放回兜里，最后还是决定骑车送你去。' }
    ]);

    await UI.fade('市赛赛场', 700, 'chapter');
    Stage.loadScene('contest2', { variant: 'day', spawn: { x: 120, y: 470 } });
    Stage.add({ id: 'zhouwei', kind: 'npc', char: 'zhouwei', label: '周薇', x: 250, y: 470 });

    var partnerWen = State.get('搭档') === '温书瑶';
    if (partnerWen) {
      Stage.remove('zhouwei');
      Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 250, y: 470 });
    }

    await UI.script([
      { nar: '候场区在侧幕后面。号码牌别在胸前，别针有点松。' },
      { nar: partnerWen ? '温书瑶把稿子叠成四折，握在手里。' : '周薇别了三次，号码牌还是歪的。' }
    ]);

    var pin = await UI.choose('别针又松了。', [
      { text: '帮她扶一下牌', note: '演出' },
      { text: '看着' }
    ]);
    if (pin === 0) {
      State.flag('帮别过号码牌', '是');
      await UI.script([{ nar: '你替她把别针扣好。她小声说了句「好了」。' }]);
    }

    if (optional()) {
      await UI.script([
        { nar: '侧幕另一边，有人对着墙背稿，声音压得很低。' },
        { nar: '你走过去的时候，他停了一下，又接着背。' }
      ]);
    }

    await UI.fade('上午 · 笔试', 620);
    await UI.script([
      { nar: '上午笔试：定语从句、科普阅读。纸页翻动的声音很密。' },
      { nar: '出来的时候，太阳已经移到了赛场另一头。' }
    ]);

    var talk = '接';
    var perfect = false;
    var result = '金奖';

    if (!partnerWen) {
      await UI.script([
        { nar: '下午是主题问答：环境保护与未来城市。' },
        { nar: '周薇拿起话筒，只吐出两个单词，然后停住了。' }
      ]);
      await Stage.awaitTarget('counter', '走到话筒前');
      var rescue = await UI.choose('她的话筒还举着，台下很安静。', [
        { text: '接话，把话头接下来', note: '原著 · 特等金奖', rel: true },
        { text: '把话筒递回给她', note: '金奖 · 周 +1', rel: true },
        { text: '僵住' }
      ]);

      if (rescue === 0) {
        talk = '接';
        perfect = true;
        result = '特等金奖';
        if (optional()) {
          await UI.choose('她卡住的半秒里。', [
            { text: '等一下', note: '演出' },
            { text: '马上接' }
          ]);
          State.flag('等过她', '是');
        }
        await UI.script([
          { nar: '你往前半步，从垃圾分类接了下去，一直说到绿色出行。' },
          { nar: '周薇在旁边慢慢把手放下了。' },
          { nar: '台下有人开始记东西。' }
        ]);
      } else if (rescue === 1) {
        talk = '递';
        result = '金奖';
        State.rel('zhou', 1, 2);
        State.log('把话筒递回；' + State.relLog('zhou'));
        await UI.script([
          { nar: '你把话筒递回她手里，往后退了半步。' },
          { nar: '她攥着讲稿，挤出三句，虽然断，但说完了。' }
        ]);
      } else {
        talk = '僵';
        result = '勉强金奖';
        await UI.script([
          { nar: '台上静了几秒。评委席有人咳了一声。' },
          { nar: '最后是周薇自己把剩下的话说完了。' }
        ]);
      }
    } else {
      await UI.script([
        { nar: '下午是主题问答。温书瑶接得稳，你只补了两句。' },
        { nar: '没有卡壳，也没有意外。' }
      ]);
      talk = '顺利';
      result = '金奖';
    }

    State.flag('接话方式', talk);
    State.flag('市赛结果', result);
    State.flag('完美通关', perfect ? '是' : '否');

    await UI.fade('下午四点 · 公布', 620);
    await UI.script([
      { nar: '广播先响了一阵电流声，然后才开始念名字。' },
      { nar: '小林老师在台下先站了起来。' }
    ]);
    await UI.panel({
      title: '市赛结果',
      tag: perfect ? '完美通关' : '任务达成',
      gold: perfect,
      body: rows([
        ['奖项', result],
        ['搭档', partnerWen ? '温书瑶' : '周薇'],
        ['接话方式', talk === '接' ? '接话' : (talk === '递' ? '递回话筒' : (talk === '僵' ? '僵住' : '顺利'))]
      ]) + '<p class="panel-note">台下没有哄笑。评委把分数写进了表里。</p>',
      actions: [{ text: '知道了', value: 'ok' }]
    });

    if (State.s.tasks.emerge !== '达成') {
      State.s.tasks.emerge = '达成';
      State.coin(10);
      State.s.exp += 1000;
      State.log('任务「崭露头角」达成：硬币 +10、经验 +1000');
      UI.toast('叮');
      await taskPanel('任务达成', '完美人生系统', rows([
        ['任务', '崭露头角'],
        ['结果', result],
        ['奖励', '硬币 +10、经验 +1000'],
        ['备注', perfect ? '完美通关（结算等级，不是完美人生时刻）' : '任务条件为金奖及以上']
      ]) + '<p class="panel-note">回忆录仍是 2 / 4。</p>');
    }

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 196, y: 416 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 700, y: 436 });
    await UI.script([
      { who: '妈妈', text: '拿的什么？' },
      { who: '方洛', text: result + '。' },
      { nar: '妈妈把菜又热了一遍。爸爸在饭桌边问了第二遍。' }
    ]);
    await dayEnd(16);
  }

  /* ---------------- 第十七日 · 倒垃圾与期中任务（10 月 27 日 周三） ---------------- */

  async function day17() {
    Stage.loadScene('classroom2', { variant: 'autumn', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 640, y: 440 });
    Stage.add({ id: 'letianyang', kind: 'npc', char: 'letianyang', label: '乐天阳', x: 800, y: 456 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 456 });

    await UI.script([
      { nar: '10 月 27 日，星期三。后墙的值日表换了新纸。' },
      { nar: '乐天阳的名字被擦过又写回，铅笔灰还在。' }
    ]);

    var duty = await UI.choose('值日表上有一层灰。', [
      { text: '摸一下', note: '演出' },
      { text: '不碰' }
    ]);
    if (duty === 0) {
      State.flag('看过值日表', '是');
      await UI.script([{ nar: '指腹上沾了一层灰。' }]);
    }

    await UI.script([
      { nar: '放学后轮到大扫除。垃圾桶在乐天阳脚边。' },
      { who: '乐天阳', text: '我跟你们说，这不该我倒。' },
      { who: '楚涵雅', text: '值日表上写着你的名字。', mood: 'angry' },
      { nar: '两个人争起来。乐天阳把桶往自己脚边挪了半寸，人不动。' }
    ]);

    var trash = await UI.choose('楚涵雅把本子翻开又合上。', [
      { text: '替她去倒', note: '原著 · 楚 +1', rel: true },
      { text: '劝乐天阳', note: '乐天阳记「欠你一次」' },
      { text: '看戏' }
    ]);

    if (trash === 0) {
      State.flag('倒垃圾', '替');
      State.rel('chu', 1, 2);
      State.log('替她倒垃圾；' + State.relLog('chu'));
      await Stage.awaitTarget('trash', '走到垃圾桶边');
      await UI.script([
        { nar: '你拎起桶，桶底在地面上拖出一点声音。' },
        { who: '楚涵雅', text: '……谢谢。' },
        { nar: '她说完就別过脸，把记名本收进书包。' }
      ]);
    } else if (trash === 1) {
      State.flag('倒垃圾', '劝');
      State.flag('乐天阳欠你一次', '是');
      State.log('劝乐天阳；乐天阳记「欠你一次」');
      await UI.script([
        { who: '方洛', text: '倒一次，少说两句。' },
        { who: '乐天阳', text: '行行行，我给你面子。' },
        { nar: '他拎起桶，走两步又回头瞪了楚涵雅一眼。' }
      ]);
    } else {
      State.flag('倒垃圾', '看');
      await UI.script([{ nar: '最后是楚涵雅自己把桶拎走的。她走过你身边，没有停。' }]);
    }

    State.s.tasks.further = '进行中';
    State.log('任务「更进一步」发布');
    UI.toast('叮');
    await taskPanel('任务发布', '完美人生系统', rows([
      ['任务', '更进一步'],
      ['条件', '期中考试第一'],
      ['奖励', '硬币 10、经验 1000'],
      ['截止', '第十八日放榜']
    ]));

    var countdown = await UI.choose('黑板角用白粉笔写着：期中 距 2 天。', [
      { text: '擦掉重写', note: '演出' },
      { text: '不管' }
    ]);
    if (countdown === 0) {
      State.flag('改过倒计时', '是');
      await UI.script([{ nar: '你把 2 擦掉，写成了 1。粉笔灰落在袖口上。' }]);
    }

    /* 月目标完成演出（CHAPTER2_DESIGN 3.7 D17-05） */
    var done = false;
    if (State.s.monthGoal === 'music') {
      done = State.s.piano >= 6;
      await UI.script([
        { nar: '辅导手册上，「音乐神童之路」那一行跳到了 ' + State.s.piano + ' 次。' },
        { nar: done ? '进度条走满，奖励行停了两秒才淡出。' : '进度条停在当前次数。' }
      ]);
      if (done && optional()) await UI.script([{ inner: '六次，够了。' }]);
    } else if (State.s.monthGoal === 'fame') {
      await UI.fade('校门口', 620);
      Stage.loadScene('corridor2', { variant: 'day', spawn: { x: 760, y: 470 } });
      Stage.add({ id: 'jizhe', kind: 'npc', char: 'jizhe', label: '记者', x: 860, y: 470, look: '他背着一台相机，站在栅栏外面。' });
      await UI.script([
        { nar: '校门口有个记者在等。他背着相机，胸前别着证件。' },
        { who: '记者', text: '就两句。这次比赛最难的是哪一段？' }
      ]);
      var interview = await UI.choose('相机已经举起来了。', [
        { text: '接受采访', note: '月目标达成' },
        { text: '走开', note: '月目标未达成' }
      ]);
      if (interview === 0) {
        done = true;
        State.flag('晚报采访', '是');
        await UI.script([
          { who: '方洛', text: '接话那一段。台上停了两秒。' },
          { who: '记者', text: '平时怎么练的？' },
          { who: '方洛', text: '每天读一段，读给自己听。' },
          { nar: '他按下快门。闪光灯亮了一下，很快就灭了。' },
          { inner: '县城名人。原来这么容易。' }
        ]);
      } else {
        await UI.script([{ nar: '你摆了摆手，绕开相机走了。' }]);
      }
    } else {
      done = State.s.km >= 30;
      await UI.script([
        { nar: '辅导手册上，「强健体魄」的进度条走到 ' + State.s.km + ' / 30 公里。' },
        { nar: done ? '进度条走满，奖励行停了两秒才淡出。' : '进度条停在当前公里。' }
      ]);
      if (done && optional()) await UI.script([{ inner: '三十天，三十公里。' }]);
    }
    State.flag('月目标达成', done ? '是' : '否');

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '回家路上，考试周像被人从日历上抽走了一页。' },
      { nar: '10 月 28 日，期中考试，按过场处理。' }
    ]);
    await dayEnd(17);
  }

  /* ---------------- 第十八日 · 期中放榜（10 月 29 日 周五） ---------------- */

  async function day18() {
    Stage.loadScene('classroom2', { variant: 'autumn', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 486, y: 384 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 640, y: 440 });
    Stage.add({ id: 'letianyang', kind: 'npc', char: 'letianyang', label: '乐天阳', x: 800, y: 456 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 456 });

    /* T-CH2-07：县城名人线次日报纸，只给 16×12 贴件，不给正文 */
    if (State.get('晚报采访') === '是') {
      Stage.add({ id: 'newspaper', kind: 'prop', label: '晚报剪报', x: 412, y: 150 });
      await UI.script([
        { nar: '后墙公告栏上多了一张剪报。标题八个字，照片留着白边，正文被裁掉了。' },
        { inner: '这就是「县城名人」的全部篇幅。' }
      ]);
      State.flag('报纸贴件', '是');
    }

    await UI.script([
      { nar: '10 月 29 日，星期五。老王拿着成绩单进来，还是从倒数第一念起。' },
      { who: '王建国', text: '方洛，295，第一。' },
      { who: '王建国', text: '楚涵雅，291。刘怀瑾，289。' },
      { nar: '教室里没有人起哄。楚涵雅攥着笔，听完自己的分数。' }
    ]);
    State.s.midterm = { total: 295, rank: '第一', done: true };
    State.flag('期中成绩', '295/291/289');

    await Stage.awaitTarget('podium', '走到讲台边看成绩单');
    if (optional()) {
      await UI.script([{ nar: '她只看了一眼自己那一栏，就把成绩单传了下去。' }]);
    }

    await UI.script([
      { who: '乐天阳', text: '你现在又不是全班第一了。' },
      { nar: '他这句话是对着楚涵雅说的。教室里安静了一下。' }
    ]);

    var defend = await UI.choose('楚涵雅没有回话。', [
      { text: '反刺他一句', note: '原著 · 楚 +1', rel: true },
      { text: '附和', note: '楚 −1', rel: true },
      { text: '沉默' }
    ]);

    if (defend === 0) {
      State.flag('放榜解围', '反刺');
      State.rel('chu', 1, 2);
      State.log('放榜反刺；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '你第几？' },
        { nar: '乐天阳张了张嘴，没接上来。' },
        { nar: '楚涵雅抬眼看你一下，又低下去。' }
      ]);
    } else if (defend === 1) {
      State.flag('放榜解围', '附和');
      State.rel('chu', -1);
      State.log('放榜附和；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '是啊。' },
        { nar: '楚涵雅的脸色变了一下。她把笔帽扣上，没有再打开。' }
      ]);
    } else {
      State.flag('放榜解围', '沉默');
      await UI.script([{ nar: '没有人接话。乐天阳自己觉得没意思，坐回去了。' }]);
    }

    await UI.fade('办公室门口', 620);
    Stage.loadScene('corridor2', { variant: 'day', spawn: { x: 700, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 780, y: 470 });

    await UI.script([
      { nar: '办公室的门没有关严。里面有人在打电话，声音听不清。' },
      { nar: '楚涵雅在门口站住，脸色变了一下。' }
    ]);
    var listen = await UI.choose('门缝里只漏出半句话。', [
      { text: '停一下', note: '演出' },
      { text: '走过去' }
    ]);
    if (listen === 0) {
      State.flag('停过门口', '是');
      await UI.script([
        { nar: '你只听到「……座位」两个字，后面的都被门挡住了。' },
        { nar: '她推门进去，把门带上了。' }
      ]);
    }

    await UI.fade('教室 · 换座', 620);
    Stage.loadScene('classroom2', { variant: 'autumn', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 486, y: 384 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 560, y: 440 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 160, y: 456 });
    Stage.add({ id: 'letianyang', kind: 'npc', char: 'letianyang', label: '乐天阳', x: 800, y: 456 });

    await UI.script([
      { who: '王建国', text: '座位调一下。方洛，第二排中间靠窗。' },
      { who: '王建国', text: '温书瑶，你到乐天阳旁边。' },
      { nar: '温书瑶开始收抽屉，东西数了两遍才起身。' }
    ]);

    if (optional() && await Stage.optionalTarget('wenshuyao', '温书瑶的抽屉（可跳过）', 9000)) {
      await UI.script([
        { nar: '抽屉最里面有一张叠好的纸。她看了一眼，又放了回去。' },
        { inner: '那是什么？' }
      ]);
      State.flag('问过那张纸', '是');
    }

    var bye = await UI.choose('她抱着书包站起来。', [
      { text: '「图书馆见。」', note: '原著 · 温 +1', rel: true },
      { text: '点头就走' }
    ]);
    if (bye === 0) {
      State.flag('座位', '与楚同桌');
      State.rel('wen', 1, 3);
      State.log('换座道别：图书馆见；' + State.relLog('wen'));
      await UI.script([
        { who: '方洛', text: '图书馆见。' },
        { who: '温书瑶', text: '嗯。', mood: 'smile' },
        { nar: '她抬头看了你一眼，抱着书包走了。' }
      ]);
    } else {
      State.flag('座位', '与楚同桌');
      await UI.script([{ nar: '你点了下头。她也点了下头，抱着书包走了。' }]);
    }

    await UI.script([
      { nar: '楚涵雅把桌角对齐，再搬书。搬到一半停下来，把袖章扶正。' }
    ]);
    if (optional()) {
      await UI.script([{ nar: '她先对齐桌角，才把第一摞书放上去。' }]);
    }

    await UI.script([
      { nar: '换完座位，她坐到你旁边，脸还有点红。' },
      { who: '楚涵雅', text: '这次是我没考好。' }
    ]);
    var ease = await UI.choose('她的手指在桌沿上按了一下。', [
      { text: '「数学也是碰巧。」', note: '原著 · 楚 +1', rel: true },
      { text: '「你英语一直很稳。」' },
      { text: '什么都不说' }
    ]);

    if (ease === 0) {
      State.flag('解围', '自嘲');
      State.rel('chu', 1, 2);
      State.log('解围：自嘲；' + State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '数学也是碰巧。' },
        { who: '楚涵雅', text: '……谢谢。' },
        { nar: '她别过脸，把书一本一本码好。' }
      ]);
    } else if (ease === 1) {
      State.flag('解围', '夸');
      await UI.script([
        { who: '方洛', text: '你英语一直很稳。' },
        { nar: '她点了一下头，没有多说。' }
      ]);
    } else {
      State.flag('解围', '不说');
      await UI.script([{ nar: '她低头收拾文具。铅笔盒关上的声音很轻。' }]);
    }

    /* 任务结算与发布（D18-07） */
    if (State.s.tasks.further !== '达成') {
      State.s.tasks.further = '达成';
      State.coin(10);
      State.s.exp += 1000;
      State.log('任务「更进一步」达成：硬币 +10、经验 +1000');
      UI.toast('叮');
    }
    State.s.tasks.body = '已发布';
    State.log('任务「少年意气强体魄」发布');
    await taskPanel('任务结算', '完美人生系统', rows([
      ['更进一步', '达成（期中第一）'],
      ['奖励', '硬币 +10、经验 +1000'],
      ['新任务', '少年意气强体魄'],
      ['新任务条件', '运动会自选项目拿一项年级第一（第三章判定）']
    ]) + '<p class="panel-note">任务行更新了两段。台词里没有人提任务名。</p>');

    /* 日末：回家，例行五选一 → 辅导手册（CHAPTER2_DESIGN 2.1，八日一律） */
    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home2', { variant: 'night', spawn: { x: 470, y: 480 } });
    await dayEnd(18);

    await monthEnd();

    await UI.fade('十月月结', 700, 'chapter');
    await UI.panel({
      title: '十月 · 月结',
      tag: '第二章 · 崭露头角',
      body: rows([
        ['系统任务', '崭露头角 达成；更进一步 达成'],
        ['新增任务', '少年意气强体魄（已发布）'],
        ['期中成绩', '295 分 · 第一'],
        ['市赛结果', State.get('市赛结果') || '—'],
        ['完美通关', State.get('完美通关') || '否'],
        ['月目标', goalText()],
        ['目标进度', progressText()],
        ['月目标达成', State.get('月目标达成') || '否'],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['周薇', relLine('zhou')],
        ['完美时刻', '2 / 4']
      ]) + '<p class="panel-note">' + verdict() + '</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });

    await UI.script([
      { nar: '挂历翻到了十一月。红圈还没有画。' },
      { inner: '下个月是运动会。' }
    ]);

    await chapterEnd();
  }

  /* 月目标结算（奖励只发一次） */
  async function monthEnd() {
    State.s.tasks = State.s.tasks || {};
    if (State.get('月目标达成') === '是' && !State.s.tasks.monthPaid) {
      State.s.tasks.monthPaid = true;
      State.coin(5);
      State.s.exp += 500;
      State.log('十月月目标达成：硬币 +5、经验 +500');
      UI.toast('叮');
    }
  }

  function verdict() {
    var result = State.get('市赛结果') || '金奖';
    var goal = State.get('月目标达成') === '是' ? '十月目标走满。' : '十月目标没有走满。';
    if (State.get('完美通关') === '是') {
      return '市赛' + result + '，完美通关；' + goal + '同桌换回来，期中第一。这一章没有时刻。';
    }
    return '市赛' + result + '；' + goal + '期中第一，同桌换回来。这一章没有时刻。';
  }

  /* ---------------- 第二章结束卡 ---------------- */

  async function chapterEnd() {
    State.s.chapterDone = '2';
    if (window.Game && Game.saveMeta) Game.saveMeta();
    if (window.Game && Game.saveEnd) Game.saveEnd();

    var choice = await UI.panel({
      title: '第二章 · 崭露头角 · 完',
      tag: '第二章灰盒',
      body:
        '<p class="panel-note">第 11–18 日已接入：家访与任务发布、西瓜、走廊、集训排座、校内选拔与名额让渡、市赛与完美通关、倒垃圾与月目标、期中放榜与换座。</p>' +
        '<p class="panel-note">状态已写入浏览器本地：每日日初快照、任务链、期中成绩、市赛结果、搭档、称呼（含周薇）、硬币与钢镚、月目标、标记。</p>' +
        '<p class="panel-note">未做：第三章至第四章、501 与深秋教室的正式底图、新增角色与道具的正式美术、音频；回忆录仍不显示。</p>',
      actions: [
        { text: '继续（待续）', value: 'continue' },
        { text: '回到第十八日开头', value: 'replay' },
        { text: '回到标题', value: 'title', ghost: true }
      ]
    });

    if (choice === 'continue') {
      var next = await UI.panel({
        title: '第三章 · 少年意气',
        tag: '施工中',
        body: '<p class="panel-note">第十九日期末赌约、运动会与长廊尚未开工。你的存档会保留在这一章结束处。</p>',
        actions: [
          { text: '回到标题', value: 'title' },
          { text: '重玩第十八日', value: 'replay', ghost: true }
        ]
      });
      return next === 'replay' ? 'replay' : 'title';
    }
    return choice;
  }

  /* ---------------- 入口 ---------------- */

  var SCRIPTS = { 11: day11, 12: day12, 13: day13, 14: day14, 15: day15, 16: day16, 17: day17, 18: day18 };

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
