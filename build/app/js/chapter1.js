'use strict';

/* 第一章灰盒 · 第二日至第十日
   节拍与抉择取自 design/STORY.md 第 2 节，规则与数值取自 design/GAME_DESIGN.md 第 2、3 节，
   验收要素取自 analysis/REQUIREMENTS.md 2.3。场景优先使用 ART_DIRECTION 16.10–16.12 的四层底图，缺图时回退程序化底图。

   已拍板口径（P0-1 A／P0-2 A／P0-3 ①／P0-4 A）：
   P0-1 称呼：阶段整数 0–3 为唯一状态，±1 为一档，升档按事件目标档位封顶，第一章上限 2；
        在意度只读映射 CHARACTERS 阈值，不再按 ±5 分单轨累计；
   P0-2 存档：每日日初快照 + meta 两层；
   P0-4 技术栈：原生 HTML/CSS/JS，零构建；
   P0-3 数值冲突按最小改动口径落地（见 exam()、monthEnd()）。 */

var Chapter1 = (function () {

  var GOALS = {
    music: { id: '音乐神童之路', target: '练琴累计 6 次', desc: '每天多弹一遍，结课考更有把握。' },
    body: { id: '强健体魄', target: '累计 30 公里', desc: '过场日自动训练，运动能力升档。' },
    fame: { id: '县城名人', target: '接受一次晚报采访', desc: '第十七日有人来采访，情报「四大金刚」。' }
  };

  function rows(items) {
    return items.map(function (it) {
      return '<div class="panel-row"><span>' + it[0] + '</span><b>' + it[1] + '</b></div>';
    }).join('');
  }

  function relLine(name) {
    if (name === 'zhang') return State.relText(name);
    return State.relText(name) + '（' + State.score(name) + '）';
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

  function daysToExam(day) {
    return [28, 27, 24, 23, 19, 18, 16, 11, 0, 0][day - 1];
  }

  function taskText(day) {
    return day >= 10
      ? '学业的起点（已放榜）'
      : '学业的起点（距月考 ' + daysToExam(day) + ' 天）';
  }

  function scoreText() {
    var e = State.s.exam;
    if (!e.total) return '—';
    return e.total + ' 分 · ' + (e.rank || '—');
  }

  /* ---------------- 每日开场：过场日结算 + 日初快照前状态 ---------------- */

  async function preface(day) {
    var def = CHAPTER_DAYS[day];
    State.s.day = day;
    State.s.date = def.date;
    State.s.weekday = def.week;
    State.s.changes = [];
    State.s.todayCheckin = false;
    UI.day('第' + day + '日 · ' + def.date);
    UI.sync();
    Stage.setObjective('');

    var gains = [];
    var alreadySettled = !!State.s.settled['day-' + day];
    if (def.skip > 0 && !alreadySettled) {
      var contract = State.get('契约');
      var checkin = contract === '双人' || contract === '只苏' || State.s.lastRoutine === '写作业';
      if (checkin) {
        var coin = Math.round(def.skip * 0.1 * 10) / 10;
        State.coin(coin);
        State.s.exp += def.skip;
        State.log('过场打卡 ' + def.skip + ' 个上课日：硬币 +' + coin.toFixed(1) + '、经验 +' + def.skip);
        gains.push(['过场打卡 · ' + def.skip + ' 个上课日', '硬币 +' + coin.toFixed(1) + '、经验 +' + def.skip]);
      }
      if (State.s.monthGoal === 'body') {
        State.s.km += def.skip * 2;
        State.log('自动训练：公里 +' + (def.skip * 2));
        gains.push(['自动训练 · ' + def.skip + ' 个上课日', '公里 +' + (def.skip * 2)]);
      }
      if (State.s.monthGoal === 'music') {
        State.s.piano += def.skip;
        State.log('自动练琴：+' + def.skip + ' 次');
        gains.push(['自动练琴 · ' + def.skip + ' 个上课日', '练琴 +' + def.skip + ' 次']);
      }
    }
    State.s.settled['day-' + day] = true;

    if (day > 1) await UI.fade('第' + day + '日 · ' + def.date, 620, 'bell');

    if (gains.length) {
      await UI.panel({
        title: '过场日',
        tag: '自动结算 · 第' + day + '日前',
        body: rows(gains) + '<p class="panel-note">已记录结算日期，重进同一天不会重复发奖。</p>',
        actions: [{ text: '知道了', value: 'ok' }]
      });
    }
  }

  /* ---------------- 每晚例行（GAME_DESIGN 2.4） ---------------- */

  async function routine(day, opts) {
    opts = opts || {};
    if (opts.skip) {
      await UI.script([{ nar: '回家已经很晚，你洗了把脸就睡了。' }]);
      return;
    }

    var v = await UI.panel({
      title: '今晚',
      tag: '第' + day + '日 · 夜',
      body: '<p class="panel-note">书桌、琴和跑道之间，只够选一样。写作业与背课文会在过场日变成打卡；练琴与跑步记进月目标。</p>',
      actions: [
        { text: '写作业', value: 'write' },
        { text: '背课文', value: 'recite' },
        { text: '练琴', value: 'piano' },
        { text: '跑步', value: 'run' },
        { text: '早点睡', value: 'sleep', ghost: true }
      ]
    });

    if (v === 'write') {
      State.s.lastRoutine = '写作业';
      State.s.routine[day] = '写作业';
      State.flag('当晚作业', '写作业');
      if (!State.s.todayCheckin) {
        State.s.todayCheckin = true;
        State.coin(0.1);
        State.s.exp += 1;
        State.log('当日打卡：硬币 +0.1、经验 +1');
      }
      await UI.script([
        { nar: '作业写得很快，剩下的时间用来发呆。' },
        { nar: '「叮」——今日打卡。' }
      ]);
      UI.success();
    } else if (v === 'recite') {
      State.s.lastRoutine = '背课文';
      State.s.routine[day] = '背课文';
      State.flag('当晚作业', '背课文');
      State.flag('背课文', '是');
      if (!State.s.todayCheckin) {
        State.s.todayCheckin = true;
        State.coin(0.1);
        State.s.exp += 1;
        State.log('当日打卡：硬币 +0.1、经验 +1；背课文 = 是');
      }
      await UI.script([
        { nar: '你把课文读了三遍，读到能顺着背下去。' },
        { nar: '「叮」——今日打卡。' }
      ]);
      UI.success();
    } else if (v === 'piano') {
      State.s.routine[day] = '练琴';
      State.s.piano += 1;
      State.log('练琴 +1（累计 ' + State.s.piano + ' 次）');
      await UI.script([
        { nar: '你把吉他抱到窗边，练了半小时和弦。' },
        { inner: '手指疼。但比做数学题有意思。' }
      ]);
    } else if (v === 'run') {
      State.s.routine[day] = '跑步';
      State.s.km += 1;
      State.log('跑步 +1 公里（累计 ' + State.s.km + ' 公里）');
      await UI.script([
        { nar: '你在楼下跑了两圈，路灯把影子拉得很长。' },
        { inner: '九岁的身体，跑起来轻得不像自己的。' }
      ]);
    } else {
      State.s.lastRoutine = '早点睡';
      State.s.routine[day] = '早点睡';
      State.flag('当晚作业', '早点睡');
      State.log('未打卡');
      await UI.script([
        { nar: '你关了灯。' },
        { inner: '明天再说。' }
      ]);
    }
    UI.sync();
  }

  /* ---------------- 日末辅导手册 ---------------- */

  async function summary(day) {
    Stage.setObjective('');
    await UI.fade('日末 · 辅导手册', 560, 'chapter');

    var changeLines = State.s.changes.length
      ? State.s.changes.map(function (t) { return '<div class="panel-row"><span>' + t + '</span></div>'; }).join('')
      : '<div class="panel-row"><span>无</span></div>';

    var move = State.s.km >= 50 ? 'A-' : (State.s.km >= 30 ? 'B+' : 'B');

    await UI.panel({
      title: '辅导手册',
      tag: '第' + day + '日 · 日末',
      body: rows([
        ['姓名', '方洛'],
        ['年龄', '9 岁'],
        ['学习', 'S'],
        ['运动', move],
        ['相貌', 'B+'],
        ['当前任务', taskText(day)],
        ['当前成绩', scoreText()],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['书包', itemsText()],
        ['月目标', goalText()],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['张伟', relLine('zhang')]
      ]) + '<div class="panel-sub">今日变化</div>' + changeLines +
        '<p class="panel-note">已按约定在日初自动存档（浏览器本地，每日一份快照）。</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });
    State.log('第' + day + '日结束');
  }

  /* ---------------- 第二日 · 罚站与契约 ---------------- */

  async function day2() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 706, y: 404, look: '她把记名本摊在膝上，笔尖悬着。' });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 180, y: 452 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 770, y: 470 });
    Stage.add({ id: 'backdoor', kind: 'prop', label: '后门', x: 838, y: 350, look: '门框边那道粉笔灰还在。' });

    var punished = State.s.lastRoutine !== '写作业';

    await UI.script([
      { nar: '9 月 2 日，星期四。早自习。' },
      punished
        ? { nar: '你的名字被写在黑板右下角：未交作业。' }
        : { nar: '作业交了，但数学最后一题只写了得数。' },
      { who: '楚涵雅', text: punished ? '方洛，站到后门去。' : '方洛，最后一题的过程呢？', mood: 'angry' }
    ]);

    if (punished) {
      await Stage.awaitTarget('backdoor', '走到后门罚站位');
      State.flag('罚站', '是');
      await UI.script([
        { nar: '你站在后门边。全班的后脑勺朝着你，黑板上的字反着光。' },
        { who: '楚涵雅', text: '作业不写，来了也是白来。' }
      ]);
    } else {
      await Stage.walkTo('chuhanya', 424, 438, 800);
      await UI.script([
        { who: '楚涵雅', text: '过程。' },
        { inner: '……她盯的是本子，不是我。' }
      ]);
    }

    var excuse = await UI.choose('楚涵雅把记名本翻到新的一页。', [
      { text: '「其实我都会，只是不想写。」', note: '原著 · 楚 −1', rel: true },
      { text: '先道歉：「明天补上。」', note: '楚 +1', rel: true }
    ]);

    if (excuse === 0) {
      State.rel('chu', -1);
      State.flag('绝交', '楚');
      State.log(State.relLog('chu') + '；她单方面绝交一上午');
      await UI.script([
        { who: '方洛', text: '其实我都会，只是不想写。' },
        { who: '楚涵雅', text: '……那你更该写。' },
        { nar: '她把本子合上，一上午没再跟你说一句话。' },
        { inner: '行，安静。' }
      ]);
    } else {
      State.rel('chu', 1, 1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '明天补上。' },
        { who: '楚涵雅', text: '今天补。' },
        { nar: '她把笔递过来，笔尖朝着自己。' }
      ]);
    }

    /* 苏小晴与张伟的作业契约 */
    await Stage.walkTo('suxiaoqing', 352, 452, 800);
    await Stage.walkTo('zhangwei', 470, 468, 800);
    await UI.script([
      { who: '苏小晴', text: '方洛！应用题你教教我呗，就一页。' },
      { who: '张伟', text: '洛哥，英语……英语也借我抄一页。' },
      { nar: '张伟的本子上只抄了一页，后面全是空白。' }
    ]);

    var contract = await UI.choose('两个人一人拉住你一只袖子。', [
      { text: '都答应', note: '原著 · 张 +1、晴 +1', rel: true },
      { text: '只答应苏小晴', note: '晴 +1', rel: true },
      { text: '都拒绝' }
    ]);

    if (contract === 0) {
      State.flag('契约', '双人');
      /* P0-1：张伟不记分，契约成立直接到「洛哥」 */
      State.s.rel.zhang = 2;
      State.rel('qing', 1, 2);
      State.log('契约成立（双人）；' + State.relLog('qing') + '；' + State.relLog('zhang'));
      await UI.script([
        { who: '张伟', text: '洛哥！你是我亲哥！', mood: 'smile' },
        { who: '苏小晴', text: '够意思。以后球场有我罩你。' },
        { inner: '一份作业，两份人情。这买卖不亏。' }
      ]);
    } else if (contract === 1) {
      State.flag('契约', '只苏');
      State.rel('qing', 1, 2);
      State.log('契约成立（只苏）；' + State.relLog('qing'));
      await UI.script([
        { who: '方洛', text: '苏小晴的我教。张伟，你自己写。' },
        { who: '张伟', text: '完了完了完了……', mood: 'cry' },
        { who: '苏小晴', text: '切，算你有眼光。', mood: 'smile' }
      ]);
    } else {
      State.flag('契约', '拒绝');
      State.log('契约不成立');
      await UI.script([
        { who: '方洛', text: '不借。' },
        { who: '张伟', text: '啊——', mood: 'cry' },
        { nar: '苏小晴撇了撇嘴，抱着本子回座位了。' }
      ]);
    }

    /* 两分钟补完数学，首次打卡 */
    await UI.script([
      { nar: '你花两分钟把数学补完，笔一放。' }
    ]);
    if (!State.s.todayCheckin) {
      State.s.todayCheckin = true;
      State.coin(0.1);
      State.s.exp += 1;
      State.log('当日打卡：硬币 +0.1、经验 +1');
      await UI.script([{ nar: '「叮」——系统打卡。' }]);
      UI.success();
    } else {
      await UI.script([{ nar: '你在英语本上又写了两行字母，没有反应。' }]);
    }
    await UI.script([
      { nar: '面板角落有一行小字：每日仅结算一次。' },
      { inner: '……统子哥，真抠。' }
    ]);

    /* 楚涵雅盯简便算法：口气回收第一日的破书选择 */
    await Stage.walkTo('chuhanya', 470, 430, 800);
    var bookPick = State.get('破书');
    var shortcutLines = [
      { who: '楚涵雅', text: '你这道题，为什么不列竖式？' }
    ];
    if (bookPick === '我要了') {
      shortcutLines.push({ who: '楚涵雅', text: '……破书都用得这么顺手。' });
    } else if (bookPick === '楚涵雅自留') {
      shortcutLines.push({ nar: '她瞥了一眼自己抽屉里那本缺角的书，没说什么。' });
    } else if (bookPick === '留在讲台') {
      shortcutLines.push({ who: '楚涵雅', text: '连书都不要，题倒写得快。' });
    }
    shortcutLines.push({ nar: '她的笔停在你的草稿纸上，那个「820」被她圈了一下。' });
    await UI.script(shortcutLines);

    var teach = await UI.choose('她盯着你的简便算法，像在验一道题。', [
      { text: '「看一眼就会。」', note: '原著' },
      { text: '把凑整的思路教给她', note: '楚 +1', rel: true }
    ]);

    if (teach === 0) {
      await UI.script([
        { who: '方洛', text: '看一眼就会。' },
        { who: '楚涵雅', text: '……我知道。' },
        { nar: '她把笔收回去，耳尖有点红。' }
      ]);
    } else {
      State.rel('chu', 1, 1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '25 乘 32 先算 800，再把 0.8 乘 25 加上。' },
        { who: '楚涵雅', text: '……你这个写法，比竖式快。' },
        { nar: '她在自己的本子上重算了一遍。' }
      ]);
    }

    await routine(2);
    await summary(2);
  }

  /* ---------------- 第三日 · 少年宫（周日） ---------------- */

  async function day3() {
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 706, y: 436 });

    await UI.script([
      { nar: '9 月 5 日，星期天。你还没吃完早饭，妈妈已经把琴谱塞进你怀里。' },
      { who: '妈妈', text: '少年宫吉他班，试听一节。别给我丢人。' },
      { inner: '前世我连吉他弦都分不清。' }
    ]);
    State.flag('吉他班', '是');
    State.log('报名少年宫吉他班');

    await UI.fade('少年宫 · 中庭', 620);
    Stage.loadScene('palace', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 470, y: 420, look: '她提着一只装毛笔的小布袋，脚边放着字帖。' });

    var sawChart = !!State.get('看过课程表');
    var sawCicada = !!State.get('看过蝉壳');
    var palaceLines = [
      { nar: '课间，中庭的紫藤底下坐满了人。' },
      { nar: '一个提毛笔袋的女生在你旁边坐下，把字帖摊在膝盖上。' },
      { who: '温书瑶', text: '你是新来的那个……方洛？' },
      { who: '温书瑶', text: '我叫温书瑶。语文课代表。' }
    ];
    if (sawChart) {
      palaceLines.push({ who: '方洛', text: '温书瑶？课程表上见过这个名字。' });
      palaceLines.push({ who: '温书瑶', text: '……你连课程表都看过了呀。' });
    } else {
      palaceLines.push({ inner: '课程表上见过这个名字。' });
    }
    if (sawCicada) {
      palaceLines.push({ who: '方洛', text: '今天蝉不叫了。' });
      palaceLines.push({ who: '温书瑶', text: '嗯，夏天要过去了。' });
    }
    await UI.script(palaceLines);

    var praise = await UI.choose('她的字帖摊开着，最后一页写满了「永」字。', [
      { text: '「你的字真好看。」', note: '演出' },
      { text: '点一下头，不说话' }
    ]);

    if (praise === 0) {
      await UI.script([
        { who: '方洛', text: '你的字真好看。' },
        { who: '温书瑶', text: '呀……还、还没写好呢。', mood: 'smile' },
        { nar: '她把字帖往怀里收了收，又慢慢摊回来。' }
      ]);
    } else {
      await UI.script([
        { nar: '她等了一会儿，没等到话，就低头继续描字。' }
      ]);
    }

    await UI.script([
      { who: '温书瑶', text: '你会弹吉他？' },
      { who: '温书瑶', text: '……能弹一首吗？就一首。' },
      { inner: '琴是刚领的。手指还没按过热弦。' }
    ]);

    var play = await UI.choose('中庭安静下来，几个人回头看。', [
      { text: '弹一首', note: '原著 · 时刻一', rel: true },
      { text: '「还没学会。」' }
    ]);

    if (play === 0) {
      await UI.script([
        { nar: '你把琴抱正，试了两个和弦。' },
        { nar: '一首很慢的老歌，蝉声在紫藤叶子里替它打拍子。' }
      ]);
      await UI.moment('完美人生时刻 · 一', '少年宫的中庭，一首没弹完的老歌', 1400);
      State.moment('moment1', '时刻一 · 少年宫的琴声');
      State.rel('wen', 1, 2);
      State.coin(1);
      State.s.exp += 10;
      State.item('榛子巧克力', 1);
      State.log('时刻一；' + State.relLog('wen') + '；硬币 +1；得到榛子巧克力');
      await UI.script([
        { who: '温书瑶', text: '……好好听。', mood: 'smile' },
        { nar: '她从布袋里摸出一块榛子巧克力，放在琴箱上。' },
        { who: '温书瑶', text: '这是谢礼。别告诉别人我上课带糖。' },
        { inner: '这个年代的巧克力，包装纸都这么认真。' }
      ]);
    } else {
      await UI.script([
        { who: '方洛', text: '还没学会。' },
        { who: '温书瑶', text: '哦……那我先回三楼了。' },
        { nar: '她把字帖收进布袋，脚步很轻。' }
      ]);
    }

    await UI.fade('傍晚 · 家', 620);
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 470, y: 480 } });
    await UI.script([
      { nar: '回到家，妈妈问试听怎么样。你说还行。' },
      { inner: '吉他班的报名费，大概够买一百根棒棒糖。' }
    ]);

    await routine(3);
    await summary(3);
  }

  /* ---------------- 第四日 · 系统小卖部（周一） ---------------- */

  async function day4() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 706, y: 404 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 180, y: 452 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 560, y: 468 });
    Stage.add({ id: 'xiangwenjie', kind: 'npc', char: 'classmate', label: '向文杰', x: 800, y: 452, look: '他在课本封皮上画四驱车。' });

    await UI.script([
      { nar: '9 月 6 日，星期一。语文课。' },
      { nar: '老王在讲《秋天的雨》。你听着听着，眼前浮出一排货架。' },
      { inner: '系统小卖部。上课时间也开着。' }
    ]);

    var shopItems = [
      { key: '塑料放大镜', price: 1, desc: '对在场一人使用' },
      { key: '记忆干脆面', price: 2, desc: '开考前吃，默写视为已背' },
      { key: '神枪手弹珠', price: 2, desc: '弹珠小游戏必中，次日消失' }
    ];
    var shopOpts = shopItems.map(function (it) {
      return {
        text: '买' + it.key,
        note: '硬币 −' + it.price + ' · ' + it.desc,
        locked: State.s.wallet.coin < it.price
      };
    });
    shopOpts.push({ text: '不买，继续听课' });

    var buy = await UI.choose('货架浮在黑板前面，只有你看得见。', shopOpts);

    if (buy < shopItems.length && State.s.wallet.coin >= shopItems[buy].price) {
      var bought = shopItems[buy];
      State.coin(-bought.price);
      State.item(bought.key, 1);
      State.log('硬币 −' + bought.price + '；' + bought.key + ' ×1');
      await UI.script([
        { nar: bought.key + '落在你手心里。' },
        { inner: bought.key === '塑料放大镜' ? '能看见别人看不见的东西。这次是真的。' : '统子哥的货，总有点用。' }
      ]);
    } else {
      await UI.script([{ nar: '货架慢慢淡下去。老王还在讲秋天的雨。' }]);
    }

    if (hasItem('塑料放大镜')) {
      var target = await UI.choose('十字准星在教室里慢慢移动。', [
        { text: '对准楚涵雅', note: '原著 · 楚 +1', rel: true },
        { text: '对准苏小晴', note: '晴 +1', rel: true },
        { text: '对准温书瑶', note: '温 +1', rel: true },
        { text: '收起来' }
      ]);
      if (target >= 0 && target <= 2) {
        var key = ['chu', 'qing', 'wen'][target];
        var who = ['楚涵雅', '苏小晴', '温书瑶'][target];
        var line = [
          '「发书那天，谢谢你。」',
          '「放学一起走啊。」',
          '「巧克力很好吃。」'
        ][target];
        State.item('塑料放大镜', -1);
        State.rel(key, 1, [1, 1, 2][target]);
        State.flag('放大镜对象', who);
        State.log('放大镜：' + who + '；' + State.relLog(key));
        UI.success();
        await UI.panel({
          title: '放大镜 · ' + who,
          tag: '系统道具',
          body: rows([
            ['姓名', who],
            ['在意度', State.score(key) + '（' + State.relText(key) + '）'],
            ['可说的话', line]
          ]) + '<p class="panel-note">只有你知道内情，这句话才说得出口。放大镜已消耗。</p>',
          actions: [{ text: '记住了', value: 'ok' }]
        });
        await UI.script([
          { who: who, text: target === 0 ? '……嗯。' : (target === 1 ? '哟，今天嘴这么甜？' : '你也觉得好吃呀。'), mood: 'smile' }
        ]);
      }
    }

    await Stage.walkTo('xiangwenjie', 640, 452, 800);
    await UI.script([
      { nar: '一张纸条从前面传过来：放学去电玩室，新开的那家。' },
      { who: '向文杰', text: '去不去？我请。' }
    ]);

    var arcade = await UI.choose('纸条背面还画了一辆四驱车。', [
      { text: '「没空，练琴。」', note: '原著' },
      { text: '「国庆后去。」' }
    ]);

    if (arcade === 0) {
      State.flag('电玩室', '否');
      await UI.script([
        { who: '方洛', text: '没空，练琴。' },
        { who: '向文杰', text: '练琴？你还会这个？' },
        { nar: '他把纸条揉成团，又展开画他的四驱车去了。' }
      ]);
    } else {
      State.flag('电玩室', '是');
      State.log('答应向文杰：国庆后去电玩室');
      await UI.script([
        { who: '方洛', text: '国庆后去。' },
        { who: '向文杰', text: '一言为定！我带你打格斗！', mood: 'smile' }
      ]);
    }

    await routine(4);
    await summary(4);
  }

  /* ---------------- 第五日 · 辅导与月考赌约（周五） ---------------- */

  async function day5() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 470, y: 430 });

    await UI.script([
      { nar: '9 月 10 日，星期五。数学课。' },
      { nar: '你在草稿纸上画一艘船。楚涵雅从旁边伸手，把纸抽走了。' },
      { who: '楚涵雅', text: '上课走神。记名字。', mood: 'angry' }
    ]);

    var bet = await UI.choose('她把记名本翻开，笔尖停在你名字那一行。', [
      { text: '主动打赌：月考我第一', note: '原著 · 赌约成立' },
      { text: '认错，保证下次认真', note: '楚 +1', rel: true },
      { text: '顶嘴：「记就记。」', note: '楚 −1', rel: true }
    ]);

    if (bet === 0) {
      State.flag('月考赌约', '成立');
      State.log('月考赌约成立');
      var betBook = State.get('破书');
      var betLines = [
        { who: '方洛', text: '月考我第一。' },
        { who: '楚涵雅', text: '……你说什么？' }
      ];
      if (betBook === '我要了') {
        betLines.push({ who: '楚涵雅', text: '你那本破书，倒是没白要。' });
      } else if (betBook === '楚涵雅自留') {
        betLines.push({ nar: '她瞥了一眼抽屉里那本缺角的书，笔尖慢了一拍。' });
      } else if (betBook === '留在讲台') {
        betLines.push({ who: '楚涵雅', text: '先把讲台上那本书说清楚。' });
      }
      betLines.push({ who: '方洛', text: '我第一，你就把记名本上我的名字划掉。' });
      betLines.push({ nar: '全班安静了一秒。楚涵雅把笔帽扣上，扣了两次才扣严。' });
      betLines.push({ who: '楚涵雅', text: '好。' });
      await UI.script(betLines);
    } else if (bet === 1) {
      State.flag('月考赌约', '不成立');
      State.rel('chu', 1, 1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '我错了，下次认真。' },
        { who: '楚涵雅', text: '这还差不多。' },
        { nar: '她在本子上画了个勾，没有写名字。' }
      ]);
    } else {
      State.flag('月考赌约', '反向');
      State.rel('chu', -1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '记就记。' },
        { who: '楚涵雅', text: '方洛！' },
        { nar: '她把你的名字写得特别重，笔尖差点划破纸。' }
      ]);
    }

    await UI.fade('傍晚 · 家', 620);
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 762, y: 440 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 260, y: 446 });

    await UI.script([
      { nar: '门铃响了三下。苏小晴抱着练习册站在门口，头发被风吹得乱七八糟。' },
      { who: '苏小晴', text: '方洛！应用题……应用题我一道都不会。' },
      { who: '妈妈', text: '进来写，写完吃饭。' }
    ]);

    var guided = 0;

    async function ask(n, question, answer) {
      var pick = await UI.choose('第 ' + n + ' 题：' + question, [
        { text: '只报答案', note: '快' },
        { text: '引导她自己想', note: '准备度 +' }
      ]);
      if (pick === 0) {
        await UI.script([
          { who: '方洛', text: answer },
          { who: '苏小晴', text: '哦……那我抄上。' },
          { inner: '抄完这道，下一道还是不会。' }
        ]);
      } else {
        guided++;
        await UI.script([
          { who: '方洛', text: '先别算。题目里哪个量是单位「1」？' },
          { who: '苏小晴', text: '……这个？' },
          { who: '方洛', text: '对。那另一个量怎么表示？' },
          { who: '苏小晴', text: '哦！哦哦哦！我会了！', mood: 'smile' }
        ]);
      }
    }

    await ask(1, '果园里有梨树 120 棵，苹果树比梨树多四分之一。苹果树多少棵？', '150 棵。');
    await ask(2, '一本书看了五分之二，还剩 60 页。全书多少页？', '100 页。');
    await ask(3, '甲乙两数和是 48，甲是乙的三倍。甲是多少？', '36。');

    await UI.script([
      { nar: '第三题写完，苏小晴把笔一摔。' },
      { who: '苏小晴', text: '我不写了！我就是学不会！', mood: 'cry' }
    ]);

    var comfort = await UI.choose('她把脸埋在胳膊里，肩膀一抖一抖。', [
      { text: '训她：「那是懦夫的行为。」', note: '原著' },
      { text: '递一杯水，等她缓过来', note: '晴 +1', rel: true },
      { text: '让她先回去' }
    ]);

    var wentHome = false;
    if (comfort === 0) {
      await UI.script([
        { who: '方洛', text: '遇到难题就摔笔，那是懦夫的行为。' },
        { who: '苏小晴', text: '……你才懦夫。' },
        { nar: '她抹了一把脸，又把练习册翻开。' }
      ]);
    } else if (comfort === 1) {
      State.rel('qing', 1, 2);
      State.log(State.relLog('qing'));
      await UI.script([
        { nar: '你倒了杯水放在她手边，没说话。' },
        { nar: '过了一会儿，她自己把练习册拉回去。' },
        { who: '苏小晴', text: '……再来。', mood: 'calm' }
      ]);
    } else {
      wentHome = true;
      await UI.script([
        { who: '方洛', text: '今天先回去吧。' },
        { who: '苏小晴', text: '……哦。' },
        { nar: '她把练习册塞进书包，走得很快。' }
      ]);
    }

    if (!wentHome) {
      await UI.script([
        { who: '妈妈', text: '饭好了，留下吃。' },
        { who: '苏小晴', text: '不、不用了阿姨，我回家吃……', mood: 'cry' }
      ]);

      var dinnerOpts = [];
      if (State.get('契约') === '双人' || State.get('契约') === '只苏') {
        dinnerOpts.push({ text: '「这是劳动报酬。」', note: '原著 · 晴 +1', rel: true });
      }
      dinnerOpts.push({ text: '不出声，把碗筷摆好' });
      dinnerOpts.push({ text: '笑她：「还客气上了。」', note: '晴 −1', rel: true });

      var dinner = await UI.choose('妈妈已经多盛了一碗饭。', dinnerOpts);

      if (dinner === 0 && dinnerOpts.length === 3) {
        State.rel('qing', 1, 2);
        State.log(State.relLog('qing'));
        await UI.script([
          { who: '方洛', text: '这是劳动报酬。' },
          { who: '苏小晴', text: '……那我不客气了。' },
          { nar: '她吃了两碗。妈妈在厨房门口看了一眼，没说话。' }
        ]);
      } else if (dinner === dinnerOpts.length - 1) {
        State.rel('qing', -1);
        State.log(State.relLog('qing'));
        await UI.script([
          { who: '方洛', text: '还客气上了。' },
          { who: '苏小晴', text: '……我走了。', mood: 'angry' },
          { nar: '她把碗往桌上一放，真的走了。' }
        ]);
        wentHome = true;
      } else {
        await UI.script([
          { nar: '你摆了四副碗筷。她坐下了，只吃一小碗。' }
        ]);
      }
    }

    if (!wentHome) {
      State.flag('留饭', '是');
      await UI.script([
        { nar: '八点半，她收拾书包。你看见她把剩下的半个馒头塞进了兜里。' },
        { who: '方洛', text: '你真吃饱了吗？' }
      ]);

      var heart = await UI.choose('她攥着书包带，没看你。', [
        { text: '「就这？」', note: '原著 · 晴 +1', rel: true },
        { text: '认真说：「没吃饱就说。」', note: '晴 +1', rel: true },
        { text: '不再问了' }
      ]);

      if (heart === 0 || heart === 1) {
        State.rel('qing', 1, 2);
        State.flag('心事', '是');
        State.log(State.relLog('qing') + '；心事 = 是');
        await UI.script([
          heart === 0
            ? { who: '方洛', text: '就这？' }
            : { who: '方洛', text: '没吃饱就说。' },
          { who: '苏小晴', text: '……我妈今天跑夜车。' },
          { nar: '她说完就低头系鞋带，系了很久。' },
          { who: '苏小晴', text: '方洛，你以后别对我这么好。' },
          { inner: '这句话，前世也有人说过。' }
        ]);
        /* P0-1 连带口径：第一章阶段 3 不可达，这句改由「三题都引导 + 发生过留饭 + 说心事」触发 */
        if (guided >= 3 && State.get('留饭')) {
          await UI.script([{ who: '苏小晴', text: '……当一辈子的好朋友，行不行？' }]);
        }
      } else {
        await UI.script([
          { nar: '她「嗯」了一声，背着书包下楼了。' },
          { inner: '……我好像该多问一句。' }
        ]);
      }
    }

    var prepHigh = guided === 3 && !wentHome && comfort !== 2;
    State.flag('准备度', prepHigh ? '高' : '低');
    if (prepHigh) State.log('准备度：高（三题都引导，且没让她走）');

    await routine(5);
    await summary(5);
  }

  /* ---------------- 第六日 · 篮球（周六） ---------------- */

  async function day6() {
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 762, y: 440 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 200, y: 446 });

    await UI.script([
      { nar: '9 月 11 日，星期六。八点五十，张伟在楼下喊你。' },
      { who: '张伟', text: '洛哥！打球去！三缺一！' }
    ]);

    var go = await UI.choose('妈妈在厨房里听着。', [
      { text: '「不去。」', note: '原著 · 妈妈下命令' },
      { text: '「来了。」' }
    ]);

    if (go === 0) {
      await UI.script([
        { who: '方洛', text: '不去。' },
        { who: '妈妈', text: '去。整天闷在家里像什么。' },
        { nar: '妈妈把球鞋从鞋柜底下踢出来。' }
      ]);
    } else {
      await UI.script([
        { who: '方洛', text: '来了。' },
        { who: '妈妈', text: '早点回来吃饭。' }
      ]);
    }

    State.change(20);
    State.log('钢镚 +20（2 元）');
    await UI.script([
      { nar: '妈妈往你兜里塞了两块钱：「渴了买水。」' },
      { inner: '两块钱。能买四根棒棒糖。' }
    ]);

    await UI.fade('篮球场', 620);
    Stage.loadScene('court', { variant: 'day', spawn: { x: 300, y: 476 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 620, y: 460 });
    Stage.add({ id: 'zhangwei2', kind: 'npc', char: 'zhangwei', label: '张伟', x: 760, y: 470 });

    /* 篮球场购买入口（CH1-D06-03）：看台边的小摊，钢镚不足时提示且状态不变 */
    var courtBuy = await UI.choose('看台边的小摊支着遮阳伞。', [
      { text: '买一根棒棒糖', note: '钢镚 −5 角' },
      { text: '买一袋棒棒糖（10 根）', note: '钢镚 −30 角' },
      { text: '不买，上场' }
    ]);
    if (courtBuy === 0 || courtBuy === 1) {
      var cost = courtBuy === 0 ? 5 : 30;
      var count = courtBuy === 0 ? 1 : 10;
      if (State.s.wallet.change >= cost) {
        State.change(-cost);
        State.item('棒棒糖', count);
        State.log('篮球场小摊：钢镚 −' + cost + ' 角；棒棒糖 ×' + count);
        await UI.script([{ nar: courtBuy === 0 ? '摊主从铁盒里抽出一根草莓棒棒糖。' : '摊主把一袋棒棒糖推过来，塑料袋沙沙响。' }]);
        UI.success();
      } else {
        await UI.fail('钢镚不够，买不起');
        await UI.script([{ nar: '你把口袋翻了个底，摊主摆摆手。' }]);
      }
    }

    await UI.script([
      { nar: '球场上已经站了几个人。苏小晴把球扔给你。' },
      { who: '苏小晴', text: '新来的，投一个看看。' },
      { inner: '前世体育课，我连篮板都碰不到。' }
    ]);

    var hit = await UI.timing('球在手里。等提示出现再投。', { delay: 1000, window: 360 });

    if (hit) {
      State.flag('篮球', '好球');
      State.rel('qing', 1, 2);
      State.log('投篮命中；' + State.relLog('qing'));
      await UI.script([
        { nar: '球在篮筐上转了一圈，掉进去。' },
        { who: '苏小晴', text: '哟！可以啊！', mood: 'smile' },
        { who: '张伟', text: '洛哥你以前练过吧！' },
        { inner: '九岁的身体，手感比前世好。' }
      ]);
      UI.success();
    } else {
      State.flag('篮球', '没进');
      await UI.script([
        { nar: '球砸在篮板上，弹得很远。' },
        { who: '苏小晴', text: '哈哈哈哈——新来的，你这投篮像扔石头。', mood: 'smile' },
        { inner: '……至少姿势对。' }
      ]);
      await UI.fail('投篮没进：被笑了');
    }

    await UI.script([
      { nar: '又打了半个小时。张伟抢球的时候摔了一跤，爬起来接着跑。' },
      { who: '苏小晴', text: '下周六还来不来？' },
      { who: '方洛', text: '看情况。' }
    ]);

    await routine(6);
    await summary(6);
  }

  /* ---------------- 第七日 · 修罗场（周一） ---------------- */

  async function day7() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 560, y: 430 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 220, y: 460 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 770, y: 470 });

    await UI.script([
      { nar: '9 月 13 日，星期一。早自习。' },
      { nar: '老王在讲台上念一篇作文：「佚名同学写得好啊。」' },
      { who: '楚涵雅', text: '……佚名不是人名。' },
      { inner: '她声音很小，只有同桌听得见。' }
    ]);

    var joke = await UI.choose('楚涵雅低着头，笔尖在本子上戳出一个小点。', [
      { text: '「佚名确实不是人名。」', note: '楚 +1', rel: true },
      { text: '「你今天头发好看。」', note: '原著' },
      { text: '装没听见' }
    ]);

    if (joke === 0) {
      State.rel('chu', 1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '佚名确实不是人名。' },
        { who: '楚涵雅', text: '……你也知道。' },
        { nar: '她把笔尖从本子上抬起来，那个小点没再扩大。' }
      ]);
    } else if (joke === 1) {
      await UI.script([
        { who: '方洛', text: '你今天头发好看。' },
        { who: '楚涵雅', text: '——啊？', mood: 'smile' },
        { nar: '她抬手去摸发卡，摸到一半又放下。' },
        { who: '楚涵雅', text: '早自习不许说话。' }
      ]);
    } else {
      await UI.script([{ nar: '你继续看课文。她把那个小点涂成了一个圈。' }]);
    }

    await UI.script([
      { nar: '下课铃一响，苏小晴从左边拉住你的手，楚涵雅从右边拉住了另一只。' },
      { who: '苏小晴', text: '陪我去打弹珠！' },
      { who: '楚涵雅', text: '他答应过要读课文。' }
    ]);

    var side = await UI.choose('两个人都没松手。', [
      { text: '留下读课文', note: '原著 · 楚 +1 / 晴绝交', rel: true },
      { text: '去打弹珠', note: '楚 −1、晴 +1、张 +1', rel: true },
      { text: '「读完这篇就去。」' }
    ]);

    var breakup = false;
    if (side === 0) {
      State.rel('chu', 1, 2);
      State.rel('qing', -1);
      State.flag('站队', '读课文');
      State.flag('绝交', '苏');
      State.flag('背课文', '是');
      State.log('站队：读课文；' + State.relLog('chu') + '；' + State.relLog('qing') + '；背课文 = 是');
      await UI.script([
        { who: '方洛', text: '我留下读课文。' },
        { who: '苏小晴', text: '……叛徒。', mood: 'angry' },
        { nar: '她甩开你的手，一个人往操场去了。' },
        { who: '楚涵雅', text: '第二段，你读。' },
        { nar: '她把自己的课本往你那边推了推。' }
      ]);
      breakup = true;
    } else if (side === 1) {
      State.rel('chu', -1);
      State.rel('qing', 1, 2);
      State.rel('zhang', 1);
      State.flag('站队', '打弹珠');
      State.flag('弹珠', '是');
      State.log('站队：打弹珠；' + State.relLog('chu') + '；' + State.relLog('qing') + '；' + State.relLog('zhang'));
      await UI.script([
        { who: '方洛', text: '读完这篇就去。' },
        { who: '楚涵雅', text: '方洛！' },
        { nar: '楚涵雅松开手，转身走了。苏小晴拉着你往沙坑跑。' },
        { who: '张伟', text: '洛哥快！我占好位置了！' }
      ]);
      var sureMarble = hasItem('神枪手弹珠');
      if (sureMarble) State.item('神枪手弹珠', -1);
      var marble = sureMarble || await UI.timing('弹珠在坑边。等提示出现再弹。', { delay: 850, window: 360 });
      if (sureMarble) {
        await UI.script([{ nar: '你摸出系统小卖部那颗神枪手弹珠，一弹就进。' }]);
      }
      if (marble) {
        State.flag('弹珠', '赢');
        State.log('弹珠赢了');
        await UI.script([
          { nar: '你的弹珠撞开了张伟那颗，稳稳停在坑里。' },
          { who: '苏小晴', text: '可以啊！', mood: 'smile' }
        ]);
        UI.success();
      } else {
        State.flag('弹珠', '输');
        await UI.script([
          { nar: '弹珠擦着坑边过去了。张伟笑得直拍地。' }
        ]);
        await UI.fail('弹珠没进：被张伟笑了');
      }
    } else {
      State.flag('站队', '和稀泥');
      State.log('站队：和稀泥（两人都没讨好）');
      await UI.script([
        { who: '方洛', text: '读完这篇就去。' },
        { who: '苏小晴', text: '切，滑头。' },
        { who: '楚涵雅', text: '……随你。' },
        { nar: '两个人都松了手。课间你去沙坑站了一会儿，谁也没来找你。' }
      ]);
    }

    if (breakup) {
      await UI.script([
        { nar: '大课间，苏小晴一个人坐在花坛边。' }
      ]);

      var makeUpOpts = [];
      if (State.s.wallet.change >= 5) {
        makeUpOpts.push({ text: '去小卖部买一根草莓棒棒糖', note: '钢镚 −5 角 · 晴 +1', rel: true });
      }
      makeUpOpts.push({ text: '陪她打弹珠，赢给她看', note: '晴 +1', rel: true });
      makeUpOpts.push({ text: '空手过去道歉' });
      makeUpOpts.push({ text: '不理她', note: '晴 −1', rel: true });

      var makeUp = await UI.choose('她拿树枝在地上画圈。', makeUpOpts);
      var pickText = makeUpOpts[makeUp].text;

      if (pickText.indexOf('棒棒糖') >= 0) {
        State.change(-5);
        State.rel('qing', 1, 2);
        State.flag('绝交', '解除');
        State.log('钢镚 −5；' + State.relLog('qing'));
        await UI.script([
          { nar: '你把棒棒糖递过去。她愣了一下，接过去，剥开就咬。' },
          { who: '苏小晴', text: '……这次算你识相。' }
        ]);
      } else if (pickText.indexOf('弹珠') >= 0) {
        State.rel('qing', 1, 2);
        State.flag('绝交', '解除');
        State.log(State.relLog('qing'));
        var sureWin = hasItem('神枪手弹珠');
        if (sureWin) State.item('神枪手弹珠', -1);
        var win = sureWin || await UI.timing('弹珠在坑边。等提示出现再弹。', { delay: 850, window: 360 });
        await UI.script([
          win
            ? { nar: '你赢了她三颗弹珠，她气得追着你跑了半个操场。' }
            : { nar: '你输了。她笑了一声，把弹珠还给你。' },
          { who: '苏小晴', text: '看在你还算有趣的份上。' }
        ]);
      } else if (pickText.indexOf('空手') >= 0) {
        State.flag('绝交', '解除');
        await UI.script([
          { who: '方洛', text: '早上的事，对不起。' },
          { who: '苏小晴', text: '……知道了。' },
          { nar: '她站起来，拍了拍裤子上的土。' }
        ]);
      } else {
        State.rel('qing', -1);
        State.flag('绝交', '持续');
        State.log(State.relLog('qing') + '；绝交持续到第九日');
        await UI.script([
          { nar: '你从她旁边走过去。她画圈的手停了一下，又继续画。' },
          { inner: '……这次好像真的生气了。' }
        ]);
      }
    }

    await routine(7);
    await summary(7);
  }

  /* ---------------- 第八日 · 图书馆（周六） ---------------- */

  async function day8() {
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 470, y: 480 } });

    await UI.script([
      { nar: '9 月 18 日，星期六。上午没人管你。' },
      { inner: '去图书馆，还是在家写作业？' }
    ]);

    var out = await UI.choose('书包里还装着借书证。', [
      { text: '去图书馆' },
      { text: '不去，在家写作业' }
    ]);

    if (out === 1) {
      var homePick = await UI.panel({
        title: '书桌',
        tag: '星期六 · 上午',
        body: '<p class="panel-note">一上午够做一件事。写作业会在过场日变成打卡；背课文记进状态。</p>',
        actions: [
          { text: '写作业', value: 'write' },
          { text: '背课文', value: 'recite' },
          { text: '什么都不做', value: 'none', ghost: true }
        ]
      });
      if (homePick === 'write' || homePick === 'recite') {
        State.flag('当晚作业', homePick === 'write' ? '写作业' : '背课文');
        State.s.lastRoutine = homePick === 'write' ? '写作业' : '背课文';
        if (homePick === 'recite') State.flag('背课文', '是');
        if (!State.s.todayCheckin) {
          State.s.todayCheckin = true;
          State.coin(0.1);
          State.s.exp += 1;
          State.log('当日打卡：硬币 +0.1、经验 +1');
        }
      }
      await UI.script([
        { nar: '上午在书桌前过去了。窗外有人拍球，声音一直没停。' },
        { nar: '「叮」——今日打卡。' }
      ]);
      await routine(8);
      await summary(8);
      return;
    }

    await UI.fade('县图书馆', 620);
    Stage.loadScene('library', { variant: 'evening', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 470, y: 430, look: '她抱着两本奥数书，坐在长桌对面。' });

    await UI.script([
      { nar: '阅览室里只有翻书声。你刚坐下，楚涵雅抱着两本奥数书坐到对面。' },
      { who: '楚涵雅', text: '你果然在这儿。' },
      { who: '楚涵雅', text: '来图书馆看漫画，还装得挺像。' },
      { inner: '她连我来干嘛都查过了。' }
    ]);

    var reply = await UI.choose('她把书往桌上一放，声音压得很低。', [
      { text: '反问她：「那你来干嘛？」', note: '原著' },
      { text: '解释：「我看的是教电脑的书。」' },
      { text: '坦白：「来借漫画的。」', note: '楚 +1', rel: true }
    ]);

    if (reply === 0) {
      await UI.script([
        { who: '方洛', text: '那你来干嘛？' },
        { who: '楚涵雅', text: '……我做题。' },
        { nar: '她把奥数书翻开，翻到折角那一页。' }
      ]);
    } else if (reply === 1) {
      await UI.script([
        { who: '方洛', text: '我看的是教电脑的书。' },
        { who: '楚涵雅', text: '那本在第三排最上面。你够不着。' },
        { inner: '……她连书架都记。' }
      ]);
    } else {
      State.rel('chu', 1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '来借漫画的。' },
        { who: '楚涵雅', text: '……噗。' },
        { nar: '她笑出声，又立刻用手背挡住嘴。' },
        { who: '楚涵雅', text: '这里是图书馆。' }
      ]);
    }

    await UI.script([
      { nar: '她翻到一页鸡兔同笼，笔尖停在题目下面。' },
      { who: '楚涵雅', text: '这道题，你会不会？' }
    ]);

    var chicken = await UI.choose('笼子里有鸡和兔，共 35 个头、94 只脚。', [
      { text: '假设法，一口气讲完', note: '原著 · 楚 +1', rel: true },
      { text: '引导她自己想出来', note: '楚 +1', rel: true },
      { text: '「不感兴趣。」', note: '楚 −1', rel: true }
    ]);

    if (chicken === 0) {
      State.rel('chu', 1, 2);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '假设全是鸡，脚就是 70 只，少了 24 只。每换一只兔多两只脚，所以兔 12 只，鸡 23 只。' },
        { who: '楚涵雅', text: '……你讲得比老师快。' }
      ]);
    } else if (chicken === 1) {
      State.rel('chu', 1, 2);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '先假设全是鸡。脚会多出来还是少？' },
        { who: '楚涵雅', text: '……少。' },
        { who: '方洛', text: '少多少？' },
        { who: '楚涵雅', text: '24 只。那兔就是 12 只。' },
        { nar: '她算完，抬头看了你一眼，又很快低下去。' }
      ]);
    } else {
      State.rel('chu', -1);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '不感兴趣。' },
        { who: '楚涵雅', text: '……哦。' },
        { nar: '她把书翻回自己那一页，再没问过你。' }
      ]);
    }

    await UI.script([
      { nar: '闭馆前，你们一起走到门口。一辆黑色小轿车停在台阶下。' },
      { who: '楚涵雅', text: '下周六……你还来吗？' },
      { inner: '她问得很快，像怕自己反悔。' }
    ]);

    var nextSat = await UI.choose('司机把后门打开了。', [
      { text: '「看心情。」', note: '原著' },
      { text: '「来。」' }
    ]);

    if (nextSat === 0) {
      State.flag('下周六', '看心情');
      await UI.script([
        { who: '方洛', text: '看心情。' },
        { who: '楚涵雅', text: '……哦。' },
        { nar: '她上了车，车窗摇上去之前又看了你一眼。' }
      ]);
    } else {
      State.flag('下周六', '答应');
      State.log('答应楚涵雅下周六还来');
      await UI.script([
        { who: '方洛', text: '来。' },
        { who: '楚涵雅', text: '……那我占座。' },
        { nar: '车门关上了。她在车里坐得很直。' }
      ]);
    }

    await routine(8);
    await summary(8);
  }

  /* ---------------- 第九日 · 月考（9 月 29 日） ---------------- */

  async function exam() {
    var borrow = State.get('借答案');
    var prepHigh = State.get('准备度') === '高';
    var math = 100;
    var english = 100;
    var chinese = 93;
    var zero = false;
    var caught = false;
    var swallowed = false;
    var englishCaught = false;

    await UI.fade('9 月 29 日 · 考场', 700, 'bell');
    Stage.loadScene('exam', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'zhaoyonggang', kind: 'npc', char: 'wang', label: '赵永刚', x: 486, y: 384, look: '他沿过道慢慢走，眼睛只看手。' });

    if (State.get('火眼金睛')) {
      Stage.add({ id: 'shadow', kind: 'prop', label: '后门阴影', x: 838, y: 350, look: '赵永刚开考前就退到这儿。' });
    }

    await UI.script([
      { nar: '二班教室。07 在前，08 居中，09 在后。你在 08。' },
      { nar: '赵永刚把卷子发下来，软底布鞋踩过道，一点声音都没有。' },
      { nar: '开考二十分钟，苏小晴在你背后戳了一下。' }
    ]);

    if (borrow === '只数学' || borrow === '全借' || !borrow) {
      var note = borrow === '全借'
        ? '「整套，快。」'
        : (prepHigh ? '「最后一题得数没底。」' : '「应用题全不会。」');
      await UI.script([
        { nar: '一张字条从桌沿底下推过来：' + note },
        { inner: '赵永刚在后门那边。' }
      ]);

      var mathOpts = [
        { text: '传纸条', note: '会被抓' },
        { text: '把卷子往旁边挪', note: '没有物证' },
        { text: '不理' }
      ];
      var mouthAvail = prepHigh && borrow !== '全借';
      if (mouthAvail) {
        mathOpts.unshift({ text: '口型比划「先统一单位」', note: '她只要最后一题' });
      }
      var mathAction = await UI.choose('字条压在你的胳膊底下。', mathOpts);
      var mathAct = mouthAvail ? mathAction - 1 : mathAction;

      if (mouthAvail && mathAction === 0) {
        await UI.script([
          { nar: '你没有回头，只把嘴唇动了两下：先统一单位。' },
          { nar: '赵永刚在你身后停了三秒，鞋底在过道上来回蹭。' },
          { nar: '他没发现。几分钟后，苏小晴自己把最后一题算出来了。' },
          { inner: '……这比传纸条稳。' }
        ]);
        State.flag('考场行动', '口型比划');
      } else if (mathAct === 0) {
        caught = true;
        await UI.script([
          { nar: '你按住纸团，往桌沿推。松手的一瞬间，后门开了。' },
          { who: '赵永刚', text: '你！站起来！', mood: 'angry' },
          { nar: '苏小晴被点名，张伟也被点名。张伟一慌，供出「有源头」。' }
        ]);

        var answer = await UI.choose('赵永刚走到你桌边。全班都在看你。', [
          { text: '「是我丢的。」', note: '数学零分、全校通报' },
          { text: '沉默', note: '原著 · 她吞纸团' }
        ]);

        if (answer === 0) {
          math = 0;
          zero = true;
          State.flag('被追问', '是我丢的');
          await UI.script([
            { who: '方洛', text: '是我丢的。' },
            { nar: '赵永刚把卷子抽走，在封皮上写了两个字。' },
            { inner: '……行。认了。' }
          ]);
        } else {
          swallowed = true;
          State.flag('被追问', '沉默');
          await UI.script([
            { nar: '你没说话。苏小晴从桌下抠出纸团，一口吞了下去。' },
            { nar: '赵永刚慌了，拉她去厕所扣嗓子。十几分钟后她回来，眼睛通红。' },
            { nar: '方洛的纸条没有落地，卷面不扣分；苏小晴扣十分。' },
            { inner: '……这比我被通报还难受。' }
          ]);
        }

        if (borrow === '全借' && answer === 1) {
          await UI.script([
            { nar: '英语开考十分钟，她又戳你。你鬼使神差地又传了一次。' },
            { who: '赵永刚', text: '人赃并获。' },
            { nar: '数学、英语零分。全校通报。' }
          ]);
          math = 0;
          english = 0;
          zero = true;
        }
      } else if (mathAct === 1) {
        await UI.script([
          { nar: '你把卷子往旁边挪了挪。赵永刚走到桌边，敲了两下桌角。' },
          { who: '赵永刚', text: '把卷子摆正。' },
          { nar: '苏小晴没抄到，应用题扣了十分。没有物证，你无事。' }
        ]);
      } else {
        /* M-11：不理且准备度高时方洛仍写自己的卷子，数学不扣分，295 路线可达。 */
        await UI.script([
          { nar: '你把字条压回去，自己写自己的。' },
          { nar: prepHigh ? '身后传来一声很轻的叹气。最后一题她写错了。' : '身后的人自己瞎写了一通。' }
        ]);
      }
    } else {
      await UI.script([
        { nar: '苏小晴没戳你。她自己咬着笔杆，慢慢写。' }
      ]);
    }

    /* 英语 */
    if (!zero) {
      await UI.script([
        { nar: '英语开考十分钟。张伟从抽屉里摸出一块刻了字母的橡皮。' }
      ]);
      if (State.get('突击对象') === '张伟') {
        await UI.script([
          { nar: '他捏着橡皮犹豫了一会儿，又塞回抽屉，咬牙自己写。' },
          { who: '张伟', text: '完了完了完了……', mood: 'cry' }
        ]);
      } else {
        englishCaught = true;
        State.flag('张伟英语', '被抓');
        await UI.script([
          { who: '赵永刚', text: '张伟，橡皮收起来。', mood: 'angry' },
          { nar: '张伟的英语被抓了。赵永刚说，考完往他家打电话。' }
        ]);
      }
    }

    /* 语文 */
    if (!zero) {
      await UI.script([
        { nar: '语文默写。《秋天的雨》。' },
        { nar: (State.get('背课文') === '是' || hasItem('记忆干脆面'))
            ? '你一字不差地写完了。'
            : '你漏了两句，怎么想都想不起来。' }
      ]);
      if (State.get('背课文') !== '是' && !hasItem('记忆干脆面')) chinese -= 3;

      var essay = await UI.choose('作文题：写一件让你感动的事。', [
        { text: '套路：雨夜感冒的妈妈', note: '±0' },
        { text: '炫技：写成人的文笔', note: '−2' },
        { text: '真情：《爸爸的背影》', note: '需「鼻酸」· +2', locked: !State.get('鼻酸') }
      ]);

      if (essay === 0) {
        await UI.script([{ nar: '你写了一个雨夜，妈妈背着你去医院。字很工整。' }]);
      } else if (essay === 1) {
        chinese -= 2;
        await UI.script([
          { nar: '你写了一篇不像三年级学生能写出来的文章。' },
          { inner: '……过头了。' }
        ]);
      } else if (essay === 2) {
        chinese += 2;
        State.flag('作文', '真情');
        await UI.script([
          { nar: '你写爸爸的后背，写小电驴，写风把衬衫吹得鼓起来。' },
          { nar: '写完最后一个字，手心有点潮。' }
        ]);
      }
      if (essay === 0) State.flag('作文', '套路');
      if (essay === 1) State.flag('作文', '炫技');
    }

    var total = math + english + chinese;
    var rank;
    if (zero || math === 0 || english === 0) rank = '零分';
    else if (total > 293) rank = '独占第一';
    else if (total === 293) rank = '并列第一';
    else rank = '落后';

    State.s.exam = { math: math, english: english, chinese: chinese, total: total, rank: rank, zero: zero };
    State.flag('考场行动', borrow === '只数学' ? '只借数学'
      : borrow === '全借' ? '全借'
        : borrow === '讲十分钟' ? '考前讲十分钟' : '拒绝');
    State.flag('吞纸团', swallowed ? '是' : '否');
    State.log('月考：数学 ' + math + ' / 英语 ' + english + ' / 语文 ' + chinese + ' = ' + total + '（' + rank + '）');

    await UI.panel({
      title: '月考结束',
      tag: '9 月 29 日',
      body: rows([
        ['数学', String(math)],
        ['英语', String(english)],
        ['语文', String(chinese)],
        ['总分', String(total)],
        ['楚涵雅', '293'],
        ['温书瑶', '285']
      ]) + '<p class="panel-note">' + (zero
        ? '数学或英语零分：全校通报，升旗仪式念检讨。'
        : (total >= 293 ? '名次不低于并列，任务「学业的起点」达成。' : '总分低于 293，任务未达成，评语将带入第二章。')) + '</p>',
      actions: [{ text: '交卷', value: 'ok' }]
    });

    return { swallowed: swallowed, caught: caught, englishCaught: englishCaught };
  }

  async function day9() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'houjian', kind: 'npc', char: 'classmate', label: '侯建', x: 220, y: 446 });
    Stage.add({ id: 'libo', kind: 'npc', char: 'classmate', label: '李博', x: 300, y: 460 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 620, y: 460 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 720, y: 440 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 470, y: 420 });

    await UI.script([
      { nar: '9 月 29 日，星期三。月考。' },
      { nar: '早自习，侯建把橡皮切成小块，在上面刻字母。李博在手臂上抄口诀。' },
      { who: '张伟', text: '洛哥，这次监考是谁啊？' }
    ]);

    if (State.get('绝交') === '持续') {
      await UI.script([
        { nar: '苏小晴从你桌边走过去，把书包放在离你最远的位子上，没看你。' },
        { inner: '那天大课间那句「不理她」，她还记着。' }
      ]);
    }

    var intelOpts = [
      { text: '问侯建监考是谁', note: '情报' }
    ];
    if (State.get('同学拉伙')) {
      intelOpts.push({ text: '被李博、侯建拉进作战会议', note: '情报' });
    }
    intelOpts.push({ text: '不参与，自己复习' });

    var intel = await UI.choose('橡皮上刻着 A、B、C、D。', intelOpts);
    var intelPick = intelOpts[intel].text;
    if (intelPick.indexOf('不参与') < 0) {
      State.flag('火眼金睛', '是');
      State.log('情报：火眼金睛（后门阴影是埋伏位）');
      await UI.script([
        { who: '侯建', text: '赵永刚。软底鞋，走路没声。' },
        { who: '李博', text: '他一开考就往后门退，别在那儿传东西。' },
        { inner: '火眼金睛。记下了。' }
      ]);
    } else {
      await UI.script([{ nar: '你把课本翻到最后一页，自己看自己的。' }]);
    }

    var stillBroken = State.get('绝交') === '持续';
    await UI.script([
      { nar: '考场表贴出来了：07、08、09 连号。' },
      { who: '张伟', text: '洛哥，咱仨连号！' },
      stillBroken
        ? { nar: '苏小晴站在张伟另一边，嘴唇动了一下，没开口。' }
        : { who: '苏小晴', text: '照顾照顾呗。' }
    ]);

    var borrow = await UI.choose(stillBroken ? '张伟凑过来，苏小晴站在旁边没说话。' : '两个人一左一右看着你。', [
      { text: '只借数学', note: '原著' },
      { text: '全借' },
      { text: '拒绝' },
      { text: '考前给你们讲十分钟', note: '准备度高' }
    ]);

    if (borrow === 0) {
      State.flag('借答案', '只数学');
      State.log('借答案：只数学');
      await UI.script([
        { who: '方洛', text: '数学可以。英语自己写。' },
        { who: '张伟', text: '行行行！', mood: 'smile' },
        { who: '苏小晴', text: '够意思。' }
      ]);
    } else if (borrow === 1) {
      State.flag('借答案', '全借');
      State.log('借答案：全借');
      await UI.script([
        { who: '方洛', text: '都行。' },
        { who: '张伟', text: '洛哥你是我亲哥！', mood: 'smile' },
        { inner: '……这话好像听过。' }
      ]);
    } else if (borrow === 2) {
      State.flag('借答案', '拒绝');
      State.log('借答案：拒绝');
      await UI.script([
        { who: '方洛', text: '自己写。' },
        { who: '张伟', text: '完了完了完了……', mood: 'cry' },
        { who: '苏小晴', text: '切，小气。' }
      ]);
    } else {
      State.flag('借答案', '讲十分钟');
      State.flag('准备度', '高');
      State.log('借答案：考前讲十分钟；准备度 = 高');
      await UI.script([
        { who: '方洛', text: '考前十分钟，我给你们讲。' },
        { who: '苏小晴', text: '讲什么？' },
        { who: '方洛', text: '单位换算，还有文具单词。' }
      ]);
    }

    await Stage.walkTo('chuhanya', 470, 440, 700);
    await UI.script([
      { nar: '收书。楚涵雅的书包塞得鼓鼓的，拉链拉不上。' }
    ]);

    var help = await UI.choose('她抱着书包，腾不出手。', [
      { text: '帮她拿书包', note: '楚 +1', rel: true },
      { text: '不帮' }
    ]);

    if (help === 0) {
      State.rel('chu', 1, 2);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '楚涵雅', text: '……放讲台上就行。' },
        { nar: '她说完，又小声补了一句「谢谢」。' }
      ]);
    } else {
      await UI.script([{ nar: '她自己把书包抱起来，拉链一路开着。' }]);
    }

    /* 走廊：开考前十几分钟 */
    await UI.fade('开考前 · 走廊', 620);
    Stage.loadScene('corridor', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 620, y: 460 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 760, y: 470 });

    await UI.script([
      { nar: '走廊里挤满了人。有人抱着书背，有人趴在栏杆上。' }
    ]);

    var last = await UI.choose('还有十几分钟。', [
      { text: '自己背课文' },
      { text: '给苏小晴讲单位换算', note: '准备度高' },
      { text: '给张伟讲文具单词', note: '他英语不作弊' },
      { text: '发呆', note: '原著' }
    ]);

    if (last === 0) {
      State.flag('背课文', '是');
      State.log('考场行动：自己背课文');
      await UI.script([{ nar: '你把《秋天的雨》又背了一遍。' }]);
    } else if (last === 1) {
      State.flag('准备度', '高');
      State.log('考场行动：给苏小晴讲单位换算；准备度 = 高');
      await UI.script([
        { who: '方洛', text: '米换厘米乘一百，厘米换米除以一百。' },
        { who: '苏小晴', text: '哦！这个我会！' }
      ]);
    } else if (last === 2) {
      State.flag('突击对象', '张伟');
      State.log('考场行动：给张伟讲文具单词');
      await UI.script([
        { who: '方洛', text: 'pencil、ruler、eraser。' },
        { who: '张伟', text: 'pencil……pencil……', mood: 'cry' }
      ]);
    } else {
      State.flag('准备度', '低');
      await UI.script([
        { nar: '你趴在栏杆上看操场。风把旗子吹得啪啪响。' }
      ]);
    }

    var result = await exam();

    /* 回教室：楚涵雅问八卦 */
    await UI.fade('考后 · 教室', 620);
    Stage.loadScene('classroom', { variant: 'evening', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 470, y: 430 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 720, y: 450 });

    await UI.script([
      { nar: '考完，教室里一半人在对答案。' },
      { who: '楚涵雅', text: '走廊里那些话……是真的？' }
    ]);

    var gossip = await UI.choose('她没抬头，手里在整理卷子。', [
      { text: '照实说', note: '楚 +1', rel: true },
      { text: '含糊其辞' }
    ]);

    if (gossip === 0) {
      State.rel('chu', 1, 2);
      State.log(State.relLog('chu'));
      await UI.script([
        { who: '方洛', text: '真的。' },
        { who: '楚涵雅', text: '……我知道了。' },
        { nar: '她把卷子码得很齐。' }
      ]);
    } else {
      await UI.script([
        { who: '方洛', text: '不知道，别听他们瞎说。' },
        { who: '楚涵雅', text: '哦。' },
        { nar: '她没再问。' }
      ]);
    }

    /* 值日：苏小晴哭 */
    var cry = result.swallowed || result.caught;
    if (cry) {
      await UI.script([
        { nar: '值日。苏小晴蜷在教室角落，肩膀一抽一抽。' }
      ]);
      var carry = await UI.choose('她的手还捂着喉咙。', [
        { text: '背她去诊所', note: '原著 · 晴 +1', rel: true },
        { text: '让爸爸骑车送她回家' },
        { text: '劝她自己回去', note: '晴 −1', rel: true }
      ]);
      if (carry === 0) {
        State.rel('qing', 1, 2);
        State.flag('背她', '是');
        State.log(State.relLog('qing') + '；背她去诊所');
        await UI.script([
          { nar: '她比看上去轻。趴在你背上，一路没说话。' },
          { who: '苏小晴', text: '……方洛，你别告诉别人我哭了。' }
        ]);
      } else if (carry === 1) {
        await UI.script([
          { nar: '爸爸的小电驴停在楼下。苏小晴自己上了后座，没回头。' }
        ]);
      } else {
        State.rel('qing', -1);
        State.log(State.relLog('qing'));
        await UI.script([
          { who: '方洛', text: '你自己能回去吧？' },
          { who: '苏小晴', text: '……能。' },
          { nar: '她扶着墙站起来，走得比平时慢。' }
        ]);
      }
    } else {
      await UI.script([{ nar: '值日做完，天已经擦黑。苏小晴先走了。' }]);
    }

    /* 街道：爸爸塞五块钱 */
    await UI.fade('傍晚 · 街道', 620);
    Stage.loadScene('street', { variant: 'dusk', spawn: { x: 300, y: 476 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 200, y: 440 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 700, y: 460 });

    State.change(50);
    State.log('爸爸给五块钱（钢镚 +50 角）');
    await UI.script([
      { nar: '爸爸的小电驴停在街对面。他塞给你五块钱，说远远跟着。' },
      { who: '爸爸', text: '去吧。' }
    ]);

    var walkOpts = [
      { text: '「不会有事的。」', note: '原著' },
      { text: '「她有点沉。」' }
    ];
    if (hasItem('榛子巧克力')) {
      walkOpts.push({ text: '把榛子巧克力给她吃', note: '消耗巧克力' });
    }

    var walk = await UI.choose('苏小晴走在前头，脚步很慢。', walkOpts);
    var walkPick = walkOpts[walk].text;

    if (walkPick.indexOf('巧克力') >= 0) {
      State.item('榛子巧克力', -1);
      State.rel('qing', 1, 2);
      State.flag('巧克力', '给了苏小晴');
      State.log('巧克力 −1；' + State.relLog('qing'));
      await UI.script([
        { nar: '你把巧克力掰成两半，一半塞给她。' },
        { who: '苏小晴', text: '……哪来的？' },
        { who: '方洛', text: '别人给的。' },
        { nar: '她咬了一小口，把剩下的一半包回糖纸里。' }
      ]);
    } else if (walkPick.indexOf('沉') >= 0) {
      await UI.script([
        { who: '方洛', text: '她有点沉。' },
        { who: '爸爸', text: '……你背都背了。' },
        { nar: '爸爸没笑，把车骑得更慢。' }
      ]);
    } else {
      await UI.script([
        { who: '方洛', text: '不会有事的。' },
        { who: '爸爸', text: '嗯。' },
        { nar: '小电驴远远跟着，车灯照在你们脚后跟。' }
      ]);
    }

    /* 诊所：时刻二 */
    await UI.fade('街角诊所', 620);
    Stage.loadScene('clinic', { variant: 'dusk', spawn: { x: 300, y: 476 } });
    Stage.add({ id: 'laoli', kind: 'npc', char: 'laodaye', label: '老李', x: 520, y: 430, look: '老李戴着老花镜，正在收拾药柜。' });

    await UI.script([
      { nar: '诊所里一股酒精味。老李看了看苏小晴的喉咙，说没大事。' },
      { nar: '苏小晴坐在诊床上，攥着衣角。' },
      { who: '苏小晴', text: '我是不是很丢人。' },
      { inner: '她今天吞了一张纸团。' }
    ]);

    var show = await UI.choose('老李把听诊器挂回墙上。', [
      { text: '请老李「演一出」', note: '原著 · 时刻二', rel: true },
      { text: '让老李照实说' }
    ]);

    if (show === 0) {
      State.flag('诊所', '演');
      State.moment('moment2', '时刻二 · 三级台阶上的遗言');
      State.coin(2);
      State.s.exp += 20;
      State.log('时刻二；硬币 +2');
      await UI.script([
        { nar: '你朝老李使了个眼色。老李愣了一下，随即把脸沉下来。' },
        { who: '老李', text: '这纸团有毒。再晚来一步，肠子就烂了。' },
        { who: '苏小晴', text: '啊——？', mood: 'cry' },
        { who: '老李', text: '以后还敢不敢上课吃东西？' },
        { who: '苏小晴', text: '不敢了不敢了！', mood: 'cry' },
        { nar: '她哭得比刚才还响。你站在门口，没敢笑。' }
      ]);
      await UI.moment('完美人生时刻 · 二', '三级台阶上的遗言', 1400);
    } else {
      State.flag('诊所', '照实');
      await UI.script([
        { who: '老李', text: '没大事，回去多喝水。' },
        { who: '苏小晴', text: '……哦。' },
        { nar: '她从诊床上跳下来，走得比进来时快。' }
      ]);
    }

    await summary(9);
  }

  /* ---------------- 第十日 · 公布（9 月 30 日） ---------------- */

  async function day10() {
    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 486, y: 384 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 560, y: 430 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 220, y: 460 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 720, y: 460 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 800, y: 452 });
    Stage.add({ id: 'xiangwenjie', kind: 'npc', char: 'classmate', label: '向文杰', x: 820, y: 400 });

    var e = State.s.exam;
    var rank = e.rank || '落后';

    await UI.script([
      { nar: '9 月 30 日，星期四。老王拿着成绩单进来，从倒数第一念起。' },
      { who: '王建国', text: '张伟，142。' },
      { who: '张伟', text: '完了完了完了……', mood: 'cry' },
      { nar: '苏小晴' + (e.total >= 293 ? '一百九十多。' : '一百六十多。') + '楚涵雅 293，温书瑶 285。' }
    ]);

    if (rank === '独占第一') {
      State.s.task.done = true;
      await UI.script([
        { who: '王建国', text: '方洛，295。全班第一。' },
        { nar: '教室安静了两秒，然后炸开。' },
        { who: '王建国', text: '这篇作文，我念一下。' },
        { who: '楚涵雅', text: '……我说话算话。', mood: 'angry' },
        { nar: '她把记名本翻开，在你名字那一行停住，最后没有划。' }
      ]);
      if (State.get('月考赌约') === '成立') {
        State.rel('chu', 1, 2);
        State.log('赌约生效；' + State.relLog('chu'));
      }
    } else if (rank === '并列第一') {
      State.s.task.done = true;
      await UI.script([
        { who: '王建国', text: '方洛，293。和楚涵雅并列全班第一。' },
        { who: '楚涵雅', text: '……算你走运。', mood: 'angry' },
        { nar: '她把成绩单看了三遍，最后把它折成两半。' },
        { inner: '原著路线。赌约作废。' }
      ]);
      if (State.get('月考赌约') === '成立') {
        State.flag('月考赌约', '作废');
      }
    } else if (rank === '落后') {
      State.s.task.done = false;
      await UI.script([
        { who: '王建国', text: '方洛，' + e.total + '。' },
        { nar: '老王没多说，把成绩单翻到下一页。' },
        { who: '楚涵雅', text: '一切行动听从楚班长指挥。' },
        { nar: '她说完，自己先愣了一下，然后低下头。' },
        { inner: '……行。愿赌服输。' }
      ]);
      if (State.get('月考赌约') === '成立') {
        State.flag('月考赌约', '反向生效');
      }
    } else {
      State.s.task.done = false;
      await UI.script([
        { who: '王建国', text: '方洛，数学零分。' },
        { nar: '全班没有人说话。老王把成绩单拍在讲台上。' },
        { who: '王建国', text: '下周升旗，你上去念检讨。' },
        { inner: '……这一世第一次全校出名，是这么出的。' }
      ]);
      await UI.fail('月考零分：全校通报');
    }

    /* 公布日：向文杰喊不喊你，取决于第四日的电玩室之约 */
    if (State.get('电玩室') === '是') {
      await UI.script([
        { who: '向文杰', text: '方洛！国庆后电玩室，说好了啊！' },
        { nar: '他隔着两排喊，全班都听见了。楚涵雅抬头看了你一眼。' }
      ]);
    } else {
      await UI.script([
        { nar: '向文杰从你桌边走过去，没提电玩室。' }
      ]);
    }

    /* 系统结算 */
    if (State.s.task.done) {
      State.coin(5);
      State.s.exp += 100;
      State.moment('task1', '任务达成 · 学业的起点');
      State.log('任务「学业的起点」达成：硬币 +5、经验 +100');
      UI.toast('叮');
      await UI.panel({
        title: '任务达成',
        tag: '完美人生系统',
        body: rows([
          ['任务', '学业的起点'],
          ['结果', rank + '（' + e.total + ' 分）'],
          ['奖励', '硬币 +5、经验 +100'],
          ['解锁', '每月目标、技能面板（仅展示）']
        ]) + '<p class="panel-note">这个学期还有三个任务。统子哥把面板翻到了下一页。</p>',
        actions: [{ text: '知道了', value: 'ok' }]
      });
    } else {
      await UI.panel({
        title: '任务未达成',
        tag: '完美人生系统',
        body: rows([
          ['任务', '学业的起点'],
          ['结果', rank + '（' + e.total + ' 分）'],
          ['评语', '月考落后，将带入第二章']
        ]) + '<p class="panel-note">系统没有扣硬币，也没有说重来。</p>',
        actions: [{ text: '知道了', value: 'ok' }]
      });
    }

    /* 每月目标三选一 */
    var goal = await UI.panel({
      title: '每月目标 · 十月',
      tag: '三选一',
      body:
        '<p class="panel-note">选一个，之后每天自动推进；月结时结算，奖励硬币 5、经验 500。</p>' +
        rows([
          ['音乐神童之路', '练琴累计 6 次'],
          ['强健体魄', '累计 30 公里（原著）'],
          ['县城名人', '接受一次晚报采访']
        ]),
      actions: [
        { text: '音乐神童之路', value: 'music' },
        { text: '强健体魄', value: 'body' },
        { text: '县城名人', value: 'fame' }
      ]
    });
    State.s.monthGoal = goal || 'body';
    State.log('十月月目标：' + goalText());
    await UI.script([
      { nar: '你在面板上按了一下。' },
      { nar: '「十月目标：' + goalText() + '。」' },
      { inner: '选哪个，往后每天就都得算数。' }
    ]);

    /* 换座 */
    await UI.script([
      { nar: '老王开始念新座位表。你的名字在第二排中间靠窗，旁边是温书瑶。' }
    ]);
    if (State.get('下周六') === '答应') {
      await UI.script([
        { who: '楚涵雅', text: '下周六，图书馆。你答应过的。' },
        { nar: '她说完，把座位表往你这边推了推。' }
      ]);
    }
    State.flag('座位', '第二排中间靠窗；同桌温书瑶');
    var chuStage = State.stage('chu');
    if (chuStage >= 2) {
      await UI.script([
        { who: '楚涵雅', text: '温书瑶，他数学好，你多问他。' },
        { who: '温书瑶', text: '……好。' }
      ]);
    } else if (chuStage === 1) {
      await UI.script([
        { who: '楚涵雅', text: '温书瑶，他作业写得快，你别学他。' },
        { who: '温书瑶', text: '知道啦。' }
      ]);
    } else {
      await UI.script([
        { who: '楚涵雅', text: '温书瑶，看好他。' },
        { nar: '她说完就抱着书包走了，没看你。' }
      ]);
    }

    /* 换座落到场景：两排同桌布局、玩家与四位同学的坐标一起换（CH1-S-01／S-02） */
    Stage.loadScene('classroom', { variant: 'seated', spawn: { x: 516, y: 420 } });
    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 486, y: 352 });
    Stage.add({ id: 'wenshuyao', kind: 'npc', char: 'wenshuyao', label: '温书瑶', x: 596, y: 434 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 300, y: 438 });
    Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 812, y: 462 });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 150, y: 462 });
    await UI.script([
      { nar: '桌椅挪动的声音响成一片。你的新座位在第二排中间靠窗。' },
      { nar: '温书瑶把书放进你旁边的抽屉，楚涵雅在第一排坐下。' },
      { inner: '……真换了。' }
    ]);

    /* 手里的五块钱 */
    if (State.s.wallet.change >= 50) {
      var spend = await UI.choose('兜里还有爸爸给的五块钱。', [
        { text: '买一袋棒棒糖分给全班', note: '钢镚 −5 元' },
        { text: '存进储蓄罐' }
      ]);
      if (spend === 0) {
        State.change(-50);
        State.rel('qing', 1, 2);
        State.rel('zhang', 1);
        State.log('钢镚 −50 角；分糖给全班；' + State.relLog('qing') + '；' + State.relLog('zhang'));
        await UI.script([
          { nar: '一袋棒棒糖倒在讲台上。全班一人一根，苏小晴抓了两根。' },
          { who: '张伟', text: '洛哥大气！', mood: 'smile' },
          { who: '苏小晴', text: '这还差不多。', mood: 'smile' }
        ]);
      } else {
        State.flag('五块钱', '存进储蓄罐');
        State.log('五块钱存进储蓄罐');
        await UI.script([
          { nar: '你把五块钱夹进课本，压平。' },
          { inner: '留着。以后总有用得着的地方。' }
        ]);
      }
    }

    /* 九月全勤补记：对齐附录 A 的 9.6 硬币账本（QA CH1-B-01） */
    State.coin(0.3);
    State.log('九月全勤补记：硬币 +0.3');

    /* 日末辅导手册 → 月结面板 */
    await summary(10);
    await monthEnd();
    State.s.chapterDone = true;
  }

  async function monthEnd() {
    var e = State.s.exam;
    var goal = State.s.monthGoal ? GOALS[State.s.monthGoal] : null;
    var progress = '';
    if (State.s.monthGoal === 'music') progress = '练琴 ' + State.s.piano + ' / 6 次（月结在第二章第十八日）';
    else if (State.s.monthGoal === 'body') progress = '公里 ' + State.s.km + ' / 30（月结在第二章第十八日）';
    else if (State.s.monthGoal === 'fame') progress = '晚报采访在第十七日，尚未发生';

    var verdict = State.s.task.done
      ? (e.total >= 295
          ? '295 分，独占全班第一；赌约和那句「算你走运」都赢了。'
          : (e.total > 293 ? '你赢了赌约，也赢了那句「算你走运」。' : '名次不低于并列，任务达成。'))
      : (e.zero ? '零分，全校通报。这一章没有翻盘。' : '总分 ' + e.total + '，差了 ' + (293 - e.total) + ' 分。评语带进第二章。');

    await UI.fade('第一章 · 九月月结', 700, 'chapter');
    await UI.panel({
      title: '九月月结',
      tag: '第一章 · 学业的起点',
      body: rows([
        ['系统任务', State.s.task.done ? '达成' : '未达成'],
        ['月考总分', e.total + ' 分'],
        ['月考名次', e.rank || '—'],
        ['十月月目标', goal ? goal.id + '（' + goal.target + '）' : '未选'],
        ['目标进度', progress],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', UI.changeText(State.s.wallet.change)],
        ['楚涵雅', relLine('chu')],
        ['苏小晴', relLine('qing')],
        ['温书瑶', relLine('wen')],
        ['张伟', relLine('zhang')],
        ['完美时刻', Object.keys(State.s.moments).filter(function (k) { return k.indexOf('moment') === 0; }).length + ' / 4']
      ]) + '<p class="panel-note">' + verdict + '</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });
  }

  /* ---------------- 第一章结束卡 ---------------- */

  async function chapterEnd() {
    State.s.chapterDone = true;
    if (window.Game && Game.saveMeta) Game.saveMeta();
    if (window.Game && Game.saveEnd) Game.saveEnd();
    var choice = await UI.panel({
      title: '第一章 · 学业的起点 · 完',
      tag: '第一章灰盒',
      body:
        '<p class="panel-note">第一日至第十日已全部接入：罚站与契约、少年宫的时刻一、系统小卖部、辅导与月考赌约、篮球、修罗场、图书馆、月考考场、公布与换座。</p>' +
        '<p class="panel-note">状态已写入浏览器本地：每日日初快照、月考结果、十月月目标、四人称呼阶段、物品、硬币与钢镚、时刻集合。第二章可直接读取。</p>' +
        '<p class="panel-note">未做：系统小卖部轮换商品、第二部（寒假之后）、触屏竖屏 1× 字号打磨；第二至四章已接入，点「继续」直接进入第二章。</p>',
      actions: [
        { text: '继续（待续）', value: 'continue' },
        { text: '回到第十日开头', value: 'replay' },
        { text: '回到标题', value: 'title', ghost: true }
      ]
    });

    if (choice === 'continue') {
      /* 第一章结束卡「继续」直接进入第二章第 11 日（main.js 负责衔接与清空结束卡） */
      return 'next';
    }
    return choice;
  }

  /* ---------------- 入口 ---------------- */

  var SCRIPTS = { 2: day2, 3: day3, 4: day4, 5: day5, 6: day6, 7: day7, 8: day8, 9: day9, 10: day10 };

  async function play(day) {
    var fn = SCRIPTS[day];
    if (!fn) return;
    await fn();
  }

  return {
    preface: preface,
    play: play,
    chapterEnd: chapterEnd,
    monthEnd: monthEnd,
    summary: summary,
    routine: routine
  };
})();
