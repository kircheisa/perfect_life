'use strict';

/* 第一章灰盒 · 第一日（开学日）流程
   节拍与抉择取自 design/STORY.md 第 2 节「第一日 · 开学日」，
   数值与规则取自 design/GAME_DESIGN.md。灰盒只做到第一日日末。 */

var Day = (function () {

  function rows(items) {
    return items.map(function (it) {
      return '<div class="panel-row"><span>' + it[0] + '</span><b>' + it[1] + '</b></div>';
    }).join('');
  }

  function relText(name) {
    var stage = State.s.rel[name] || 0;
    var names = { chu: ['略感嫌弃', '同桌而已', '认可', '在意'], qing: ['新来的', '糖友', '同盟', '一辈子的好朋友'] };
    var list = names[name] || [];
    return list[stage] || String(stage);
  }

  /* ---------- 第一日增补节拍（STORY.md 2.1 · D1-A01…A19） ----------
     全部 0 数值、全部可跳过：关掉「增补」开关或选回避项时，第一日与上一版逐字一致
     （2.1 硬约束 4）。这里只写演出级标记，不碰 State.rel / coin / change。 */

  function optOn() {
    return UI.isOptionalOn();
  }

  async function beat(lines) {
    if (!optOn()) return;
    await UI.script(lines);
  }

  async function micro(prompt, options) {
    if (!optOn()) return -1;
    return await UI.choose(prompt, options);
  }

  async function play() {
    UI.sync();
    UI.day('第一日 · 9 月 1 日');
    await UI.fade('第一日 · 开学日', 700, 'bell');

    /* ---------- 教室：拉链玩笑 ---------- */

    Stage.loadScene('classroom', { variant: 'day', spawn: { x: 300, y: 470 } });
    Stage.add({ id: 'zhangwei', kind: 'npc', char: 'zhangwei', label: '张伟', x: 120, y: 434 });
    Stage.add({ id: 'chuhanya', kind: 'npc', char: 'chuhanya', label: '楚涵雅', x: 706, y: 404, look: '班长袖章系得笔直，记名本摊在桌上。' });
    Stage.add({ id: 'classmate1', kind: 'npc', char: 'classmate', label: '同学', x: 606, y: 452 });
    /* D1-A02／A06／A09 的交互点：课程表、后排、后门（每屏交互点仍 ≤3 个新点） */
    Stage.add({ id: 'chart', kind: 'prop', label: '课程表', x: 424, y: 352, look: '课程表：班长 楚涵雅；语文课代表 温书瑶。' });
    Stage.add({ id: 'backrow', kind: 'npc', char: 'classmate', label: '后排', x: 770, y: 470, look: '李博和侯建在传一块橡皮。' });
    Stage.add({ id: 'backdoor', kind: 'prop', label: '后门', x: 838, y: 350, look: '门框边一道粉笔灰，大约到你的肩。' });

    await UI.script([
      { nar: '靠窗第三排。窗开着，蝉声一直没停。' },
      { inner: '我叫方洛。重生没几天，统子哥还在看广告。' },
      { inner: '三年级一班，靠窗第三排。安全，低调，把这学期摸过去。' }
    ]);

    /* D1-A01 窗台的蝉壳（可选） */
    if (await Stage.optionalTarget('window', '看看窗台（可跳过）', 9000)) {
      State.flag('看过蝉壳');
      await UI.script([
        { nar: '窗台上有一枚蝉壳，还完完整整地攀在窗框上。' },
        { inner: '二年级的夏天也这么吵。……别碰，被人看见像什么。' },
        { nar: '你把手收回来，改成把窗推开一点。' }
      ]);
    }
    Stage.setObjective('');

    await Stage.walkTo('zhangwei', 352, 436, 900);
    await UI.script([
      { who: '张伟', text: '新来的，你拉链开了。' },
      { who: '张伟', text: '真的，我不骗你。' }
    ]);

    /* D1-A04 加密：他说到一半停半秒，去抠玩偶的耳朵 */
    await beat([
      { nar: '他说到一半停了半秒，手指去抠怀里玩偶的耳朵。' }
    ]);

    var zipper = await UI.choose('张伟盯着你的书包，等着看笑话。', [
      { text: '绷住，低头去看', note: '原著' },
      { text: '回怼：「你拉链才开了。」', note: '张 +1', rel: true }
    ]);

    if (zipper === 0) {
      await UI.script([
        { nar: '你低头。拉链好着，是松紧带勒出的错觉。' },
        { inner: '……好，很好。' },
        { who: '张伟', text: '嘿嘿，新来的真好骗！', mood: 'smile' },
        { inner: '三年级。开学第一天。忍。' }
      ]);
    } else {
      State.rel('zhang', 1);
      State.log('张伟：新来的 → 洛哥');
      await UI.script([
        { who: '方洛', text: '你拉链才开了。' },
        { who: '张伟', text: '啊？我看看——' },
        { nar: '他低头找了半天，全班笑出声。' },
        { who: '张伟', text: '洛哥！你狠！', mood: 'smile' },
        { inner: '开学第一天就欠下一声「洛哥」。' }
      ]);
      /* D1-A04 玩偶掉在讲台边（微选择，无数值） */
      await beat([{ nar: '他跑开的时候，玩偶掉在讲台边，脸朝下。' }]);
      var doll = await micro('玩偶躺在讲台边。', [
        { text: '捡起来还给他', note: '演出' },
        { text: '不管', note: '跳过' }
      ]);
      if (doll === 0) {
        State.flag('玩偶', '还他');
        await UI.script([
          { who: '张伟', text: '洛哥你真好。' },
          { nar: '他把玩偶抱回怀里，又小声补了一句。' },
          { who: '张伟', text: '……你别告诉别人我玩这个。' }
        ]);
      } else if (doll === 1) {
        State.flag('玩偶', '在地上');
        await UI.script([{ nar: '玩偶在讲台边躺了一下午，没人捡。' }]);
      }
    }

    /* ---------- 教室：发书 ---------- */

    /* D1-A02 讲台左侧的课程表（可选） */
    if (await Stage.optionalTarget('chart', '看看课程表（可跳过）', 9000)) {
      State.flag('看过课程表');
      await UI.script([
        { nar: '课程表上写着「班长：楚涵雅」「语文课代表：温书瑶」。' },
        { inner: '名字都印在墙上了，比人还早到。' }
      ]);
    }
    Stage.setObjective('');

    await UI.script([
      { who: '楚涵雅', text: '都回座位！上课了！', mood: 'angry' },
      { nar: '一声娇喝，全班归位。左臂二道杠的班长站在讲台边。' },
      { who: '楚涵雅', text: '方洛，上来领书。' },
      { inner: '第一次移动引导。走到讲台前。' }
    ]);

    /* D1-A03 楚涵雅离座的一瞬，记名本摊在桌上（微选择，无数值） */
    await beat([
      { nar: '楚涵雅起身往讲台走。记名本摊在桌上，第一页最后一行写着上学期的名字，笔画压得很深。' }
    ]);
    var peek = await micro('记名本离你两张桌子。', [
      { text: '看一眼', note: '演出' },
      { text: '不看', note: '跳过' }
    ]);
    if (peek === 0) {
      State.flag('看过记名本');
      await UI.script([
        { inner: '一笔一笔，压得很深。' },
        { nar: '她回来的时候，用尺子把本子压平了。' }
      ]);
    }

    await Stage.awaitTarget('podium', '上讲台领书');

    await UI.script([
      { nar: '讲台上半捆新书。最上面那本缺了一角，书脊上粘着透明胶。' },
      { who: '黑壮男生', text: '这书是破的！我不要！' },
      { nar: '他把新书抱走了，破书留在讲台上。' },
      { inner: '……全班都在等我伸手。' }
    ]);

    /* D1-A05 发书的小动作：三个选项之前 */
    await beat([
      { nar: '楚涵雅把最上面那本新书往自己那边挪了半寸，又停住；指腹在书角抹了一下，才推回来。' }
    ]);

    var book = await UI.choose('破书躺在讲台上。', [
      { text: '「我来用吧。」', note: '楚 +1', rel: true },
      { text: '「那本坏的怎么办？」', note: '原著' },
      { text: '「我也不要。」', note: '楚 −1', rel: true }
    ]);

    if (book === 0) {
      State.rel('chu', 1);
      State.log('楚涵雅：略感嫌弃 → 同桌而已');
      await UI.script([
        { who: '楚涵雅', text: '……嗯。' },
        { nar: '她没多看你一眼，把破书收进自己抽屉，把自己的新书放回讲台。' },
        { inner: '行吧。反正前世看的是电子版。' }
      ]);
    } else if (book === 1) {
      State.flag('破书', '楚涵雅自留');
      await UI.script([
        { who: '楚涵雅', text: '……' },
        { nar: '她把自己那本新书放到你桌上，破书夹在腋下。' },
        { inner: '她把破书留给自己了。' },
        { inner: '正道的光。' }
      ]);
    } else {
      State.rel('chu', -1);
      State.log('楚涵雅：略感嫌弃（降）');
      await UI.script([
        { who: '楚涵雅', text: '那就放讲台上。' },
        { nar: '破书在讲台上放了一上午，没人碰。' },
        { inner: '……我好像被记下名字了。' }
      ]);
    }

    /* ---------- 教室：自我介绍 ---------- */

    Stage.add({ id: 'wang', kind: 'npc', char: 'wang', label: '王建国', x: 540, y: 358 });
    await UI.script([
      { nar: '班主任王建国挺着肚子进来，保温杯往讲台上一放。' },
      { who: '王建国', text: '新来的，自我介绍一下。' }
    ]);

    var intro = await UI.choose('三十六双眼睛又看过来了。', [
      { text: '「方洛。」', note: '原著' },
      { text: '「我叫方洛，请多关照。」' },
      { text: '多讲两句，逗全班一笑', note: '拉拢同学' }
    ]);

    if (intro === 0) {
      State.flag('高冷');
      await UI.script([
        { who: '方洛', text: '方洛。' },
        { who: '王建国', text: '……行，坐下吧。' },
        { nar: '当天下午，「高冷」两个字传遍了三年级。' },
        { inner: '低调的第一步，走得很稳。' }
      ]);
    } else if (intro === 1) {
      await UI.script([
        { who: '方洛', text: '我叫方洛，请多关照。' },
        { who: '王建国', text: '好。坐下。' },
        { nar: '没人在意，也没人记住。正合适。' }
      ]);
    } else {
      State.flag('同学拉伙');
      await UI.script([
        { who: '方洛', text: '我叫方洛。以前在别的学校，专门负责替老师擦黑板。' },
        { nar: '李博和侯建笑得趴到桌上，老王敲了两下黑板。' },
        { who: '王建国', text: '行了，都把嘴闭上。' },
        { inner: '开学第一天就找到两个搭子，也不算坏。' }
      ]);
    }

    /* D1-A06 后排（可选） */
    if (await Stage.optionalTarget('backrow', '去后排看看（可跳过）', 9000)) {
      var back = await micro('后排两个人在传东西。', [
        { text: '看那块橡皮', note: '演出' },
        { text: '看向文杰画的四驱车', note: '演出' },
        { text: '回座位', note: '跳过' }
      ]);
      if (back === 0) {
        State.flag('后排看过', '橡皮');
        await UI.script([{ nar: '橡皮在两个人手里来回。侧面刻着一个「李」字，笔画歪着。' }]);
      } else if (back === 1) {
        State.flag('后排看过', '画');
        await UI.script([{ nar: '向文杰在课本封皮上画四驱车，轮子描了两遍。' }]);
      }
    }
    Stage.setObjective('');

    /* ---------- 教室：数学课 ---------- */

    await UI.fade('上午第四节 · 数学', 620, 'bell');
    /* D1-A07 数学课的加密节拍 */
    await beat([
      { nar: '刘老师把粉笔头弹进盒里：「三年级了，收收心。」' },
      { nar: '楚涵雅验算的时候咬了一下笔帽，咬完立刻把笔放下，像怕被看见。' }
    ]);
    Stage.remove('wang');
    Stage.remove('classmate1');
    await Stage.walkTo('chuhanya', 424, 462, 900);

    await UI.script([
      { nar: '刘老师在黑板上写板书。你在走神，笔帽在指间转。' },
      { who: '楚涵雅', text: '这道题，你算一下。' },
      { nar: '练习册推到你面前：32.8 × 25。' },
      { inner: '……这也配叫提高题？' }
    ]);

    var math = await UI.choose('楚涵雅抱着手臂站在桌边，等你动笔。', [
      { text: '秒答，并说「太简单了」', note: '原著' },
      { text: '秒答，讲清凑整的思路', note: '楚 +1', rel: true },
      { text: '「你自己算。」', note: '楚 −1', rel: true }
    ]);

    if (math === 0) {
      await UI.script([
        { who: '方洛', text: '820。' },
        { who: '楚涵雅', text: '……你先写下来。' },
        { nar: '她验算了二十多秒，纸上还是 820。' },
        { who: '楚涵雅', text: '你偏科。' },
        { inner: '我全科都行，只是懒得写。' }
      ]);
    } else if (math === 1) {
      State.rel('chu', 1);
      State.log('楚涵雅：略感嫌弃 → 同桌而已');
      await UI.script([
        { who: '方洛', text: '820。25 乘 32 是 800，剩下 0.8 乘 25 是 20。' },
        { who: '楚涵雅', text: '……哦。' },
        { nar: '她把练习册收回去的时候，没有立刻走开。' },
        { inner: '这道题，好像换来了半秒钟的安静。' }
      ]);
    } else {
      State.rel('chu', -1);
      State.log('楚涵雅：略感嫌弃（降）');
      await UI.script([
        { who: '方洛', text: '你自己算。' },
        { who: '楚涵雅', text: '我是班长！' },
        { nar: '她把练习册拿回去了。这一整天没再跟你说话。' },
        { inner: '……安静得有点过头。' }
      ]);
    }

    /* ---------- 系统上线 ---------- */

    await UI.fade('放学', 620, 'bell');
    await UI.script([
      { nar: '窗外的影子拉长了。教室里只剩扫地的声音。' },
      { inner: '广告读完了没有。' }
    ]);

    /* D1-A08 值日生扫地经过（加密） */
    await beat([
      { nar: '值日生扫到你脚边，你才把视线从半空收回来，装作在看窗外。' },
      { inner: '跟空气说话这件事，得练。' }
    ]);

    UI.toast('叮');
    await UI.script([{ inner: '……叮了。统子哥上线了？' }]);

    await UI.panel({
      title: '完美人生系统',
      tag: '电子词典',
      body: rows([
        ['姓名', '方洛'],
        ['年龄', '9 岁'],
        ['学习', 'S'],
        ['运动', 'B'],
        ['相貌', 'B+'],
        ['当前任务', '学业的起点'],
        ['任务目标', '九月月考，班级第一'],
        ['期限', '9 月 29 日（还剩 28 天）'],
        ['奖励', '硬币 5']
      ]) + '<p class="panel-note">系统小卖部已开张，当前硬币 0.0：看看就好。</p>',
      actions: [{ text: '知道了', value: 'ok' }]
    });

    await UI.script([
      { inner: '一个学期，四个任务。奖励五枚硬币。' },
      { inner: '硬币能在系统小卖部买东西。不是校门口那个。' }
    ]);

    /* D1-A09 后门的罚站位（可选） */
    if (await Stage.optionalTarget('backdoor', '看看后门的罚站位（可跳过）', 9000)) {
      var stand = await micro('门框边有一道粉笔灰。', [
        { text: '站上去试一下', note: '演出' },
        { text: '看一眼就走', note: '跳过' }
      ]);
      if (stand === 0) {
        State.flag('试过罚站位');
        await UI.script([
          { nar: '你站上去。这个位置能看见全班的后脑勺。' },
          { inner: '……位置不错。' }
        ]);
      }
    }
    Stage.setObjective('');

    /* D1-A10 楚涵雅最后走（加密） */
    if (optOn()) {
      await UI.script([
        { nar: '楚涵雅最后一个走。她把每张桌子都对齐，路过你桌子时停了一下，只把椅子往里推了两指宽，没说话。' }
      ]);
      State.flag('椅子推过');
    }

    /* ---------- 家：小电驴 ---------- */

    await UI.fade('傍晚 · 家', 620);
    Stage.loadScene('home', { variant: 'evening', spawn: { x: 520, y: 480 } });
    Stage.add({ id: 'baba', kind: 'npc', char: 'baba', label: '爸爸', x: 196, y: 416 });
    Stage.add({ id: 'mama', kind: 'npc', char: 'mama', label: '妈妈', x: 706, y: 436, look: '妈妈在厨房和客厅之间来回走。' });

    await UI.script([
      { nar: '楼道里的声控灯亮了一下。爸爸的小电驴停在楼下。' }
    ]);

    /* D1-A11 进门后的挂历（可选） */
    if (await Stage.optionalTarget('calendar', '看看挂历（可跳过）', 9000)) {
      State.flag('看过挂历');
      await UI.script([
        { nar: '挂历上 9 月 29 日被红笔圈住，边上写着「月考」，是妈妈的字。' },
        { inner: '她比统子哥还早提醒我。' }
      ]);
    }
    Stage.setObjective('');

    await Stage.awaitTarget('baba', '走到爸爸的小电驴旁');
    /* D1-A12 爸爸先清嗓子（加密） */
    await beat([
      { nar: '爸爸先清了一下嗓子，腰上的钥匙串响了一声。' },
      { inner: '前世他也这样，一开口先清嗓子。' }
    ]);
    if (optOn()) State.flag('听过清嗓子');
    await UI.script([{ who: '爸爸', text: '抓紧了。' }]);

    var ride = await UI.choose('小电驴发动了，风从耳朵两边过去。', [
      { text: '靠着爸爸的后背坐一会儿', note: '原著' },
      { text: '「爸，骑快点。」' }
    ]);

    if (ride === 0) {
      State.flag('鼻酸');
      State.log('标记：鼻酸');
      await UI.script([
        { nar: '后背很宽，衬衫被风吹得鼓起来。' },
        { inner: '前世他走得太早。今生这条路，慢一点也行。' }
      ]);
    } else {
      await UI.script([
        { who: '方洛', text: '爸，骑快点。' },
        { who: '爸爸', text: '急什么，回家吃饭。' },
        { inner: '……好吧。' }
      ]);
    }

    /* ---------- 家：苦瓜 ---------- */

    await Stage.awaitTarget('table', '去饭桌吃晚饭');
    /* D1-A13 妈妈围裙擦手（加密） */
    await beat([
      { nar: '妈妈在围裙上擦了两下手才端盘子，擦完顺手把你面前的碗转正。' }
    ]);
    await UI.script([
      { who: '妈妈', text: '苦瓜，吃完。' },
      { nar: '盘子里是清炒苦瓜，绿得发亮。' },
      { inner: '前世的我不吃苦瓜。今生的我也……' }
    ]);

    var bitter = await UI.choose('妈妈在对面坐着，看你。', [
      { text: '吃完', note: '可出门' },
      { text: '趁她不注意倒进垃圾桶' }
    ]);

    if (bitter === 0) {
      State.flag('canGoOut');
      State.log('吃完苦瓜：今晚可以出门');
      await UI.script([
        { nar: '苦的。你还是吃完了。' },
        { who: '妈妈', text: '这才对。出去别跑远。' }
      ]);
    } else {
      await UI.script([
        { nar: '你把苦瓜拨进垃圾桶，刚盖上盖——' },
        { who: '妈妈', text: '方洛。', mood: 'angry' },
        { nar: '她端着碗站在你身后。今晚不出门。' },
        { inner: '……值了。' }
      ]);
    }

    /* ---------- 街道：小卖部 ---------- */

    /* D1-A14 楼道（可选；被罚时改为趴在门口听） */
    if (State.get('canGoOut')) {
      var listen = await micro('出门前，楼道里很静。', [
        { text: '站一会儿', note: '演出' },
        { text: '直接下楼', note: '跳过' }
      ]);
      if (listen === 0) {
        State.flag('楼道听过');
        await UI.script([
          { nar: '二楼的电视开得很响。四楼那家的灯亮着，厨房里没有炒菜声。' },
          { inner: '……算了。' }
        ]);
      }
    } else {
      await beat([{ nar: '你趴在门口听了一会儿：二楼电视很响，四楼没有炒菜声。' }]);
      if (optOn()) State.flag('楼道听过');
    }

    if (State.get('canGoOut')) {
      await UI.fade('傍晚 · 街道', 620);
      Stage.loadScene('street', { variant: 'dusk', spawn: { x: 320, y: 478 } });
      Stage.add({ id: 'laodaye', kind: 'npc', char: 'laodaye', label: '老大爷', x: 566, y: 414 });

      await UI.script([
        { nar: '校门口的小卖部。玻璃柜台里插着一把棒棒糖，五角的钢镚在兜里硌手。' },
        { inner: '钢镚五角。就这么多。' }
      ]);

      await Stage.awaitTarget('counter', '去小卖部看看');
      await UI.script([{ who: '老大爷', text: '看看？五角一根。' }]);

      var info = await UI.choose('塑料桶上贴着一张手写的小纸条。', [
        { text: '看桶上那张纸条', note: '情报' },
        { text: '听旁边高年级学生议论', note: '情报' },
        { text: '不看了，直接买' }
      ]);

      if (info !== 2) {
        State.flag('批发价');
        State.log('获得情报「批发价」');
        await UI.script([
          info === 0
            ? { nar: '纸条上写着：批发五角两根，零售五角一根。' }
            : { nar: '「这家五角能拿两根，别单买。」高年级学生丢下这句走了。' },
          { inner: '批发价。懂了。' }
        ]);
      }

      /* D1-A15 桶底的旧价签（可选） */
      if (State.get('批发价') && optOn()) {
        var squat = await UI.choose('你蹲下去，桶底压着一张更旧的价签。', [
          { text: '念出来', note: '演出' },
          { text: '不说', note: '跳过' }
        ]);
        State.flag('看过旧价签');
        if (squat === 0) {
          await UI.script([
            { nar: '五角三根。被圆珠笔划掉了。' },
            { who: '老大爷', text: '嘿嘿。' },
            { nar: '他没改价。' }
          ]);
        }
      }

      var payOpts = [];
      if (State.get('批发价')) payOpts.push({ text: '「五角两根。」', note: '情报·批发价' });
      payOpts.push({ text: '「五角一根。」' });
      payOpts.push({ text: '「不买了。」' });

      var pay = await UI.choose('老大爷把塑料桶往前推了推。', payOpts);
      var hasInfo = !!State.get('批发价');
      var buyTwo = hasInfo && pay === 0;
      var buyOne = (hasInfo && pay === 1) || (!hasInfo && pay === 0);

      if (buyTwo) {
        State.change(-5);
        State.item('棒棒糖', 2);
        State.log('钢镚 −5；棒棒糖 ×2（批发价）');
        await UI.script([
          { who: '老大爷', text: '拿好。' },
          { nar: '两根草莓味的棒棒糖，五角。' },
          { inner: '这个年代的物价，真是可爱。' }
        ]);
      } else if (buyOne) {
        State.change(-5);
        State.item('棒棒糖', 1);
        State.log('钢镚 −5；棒棒糖 ×1');
        await UI.script([
          { who: '老大爷', text: '一根。' },
          { nar: '剩下的钢镚没几个了。' }
        ]);
      } else {
        await UI.script([
          { who: '方洛', text: '不买了。' },
          { who: '老大爷', text: '不买别看那么久。' },
          { inner: '……行吧。' }
        ]);
      }

      /* ---------- 街道：张伟与苏小晴 ---------- */

      Stage.add({ id: 'zhangwei2', kind: 'npc', char: 'zhangwei', label: '张伟', x: 150, y: 444 });
      Stage.add({ id: 'suxiaoqing', kind: 'npc', char: 'suxiaoqing', label: '苏小晴', x: 70, y: 460 });
      await Stage.walkTo('zhangwei2', 660, 444, 900);
      await Stage.walkTo('suxiaoqing', 742, 462, 900);

      await UI.script([
        { nar: '张伟抱着变身英雄玩偶，苏小晴一路运球走过来。' },
        { who: '张伟', text: '新来的！你也来买糖？' },
        { who: '苏小晴', text: '新来的，给本女侠也来一个呗。' }
      ]);

      var zhang = await UI.choose('张伟把玩偶夹在腋下，等着看你。', [
        { text: '「你拉链开了。」', note: '张 +1', rel: true },
        { text: '不接话，蹲下来一起分糖', note: '三人同行' }
      ]);

      if (zhang === 0) {
        State.rel('zhang', 1);
        State.log('张伟：新来的 → 洛哥');
        await UI.script([
          { who: '方洛', text: '你拉链开了。' },
          { who: '张伟', text: '啊？我看看——' },
          { nar: '他低头的一瞬间，抱着玩偶冲向了球场：那边有铅笔。' },
          { who: '苏小晴', text: '哈哈哈哈哈！张伟你完了！', mood: 'smile' },
          { inner: '三年级第一天，我赢了。' }
        ]);

        /* D1-A16 球场（可选：仅反击张伟之后、给糖之前） */
        var watch = await micro('球场那边传来拍球声。', [
          { text: '走到球场边看一会儿', note: '演出' },
          { text: '直接过去', note: '跳过' }
        ]);
        if (watch === 0) {
          State.flag('球场看过');
          await UI.script([
            { nar: '张伟趴在地上找铅笔。苏小晴一个人投篮，球在指尖转了半圈才出手。' }
          ]);
        }

        var candyCount = State.s.items['棒棒糖'] || 0;
        var giveOpts = [];
        if (candyCount > 0) giveOpts.push({ text: '给一根', note: '晴 +1', rel: true });
        giveOpts.push({ text: '摊手：「没买。」' });

        /* D1-A17 加密：讨糖前球在指尖转半圈，不新增选项 */
        await beat([{ nar: '她把球顶在指尖上，转了半圈。' }]);
        var give = await UI.choose('苏小晴摊开手掌：「给我也来一个。」', giveOpts);
        var gaveCandy = candyCount > 0 && give === 0;

        if (gaveCandy) {
          State.item('棒棒糖', -1);
          State.rel('qing', 1);
          State.log('棒棒糖 −1；苏小晴：新来的 → 糖友');
          await UI.script([
            { who: '苏小晴', text: '够意思！本女侠记住了。' },
            { nar: '她撕开糖纸，一口咬掉半根。' },
            { inner: '五角的钢镚，换了一声「够意思」。' }
          ]);
        } else {
          await UI.script([
            { who: '苏小晴', text: '切。小气。', mood: 'angry' },
            { nar: '她把球在指尖上转了半圈，没再讨。' }
          ]);
          await beat([{ nar: '球转得更快了。糖纸被她捏成一团塞进兜里，没有扔。' }]);
        }

        var ask = await UI.choose('她把糖纸揉成一团，塞进兜里。', [
          { text: '转移话题：「街角那家两角一根。」', note: '晴 +1', rel: true },
          { text: '不问，各走各的' },
          { text: '追问她妈', note: '晴 −1', rel: true }
        ]);

        if (ask === 0) {
          State.rel('qing', 1);
          State.log('苏小晴：糖友（升）');
          await UI.script([
            { who: '方洛', text: '街角那家两角一根。' },
            { who: '苏小晴', text: '真的？你懂得还真多。' },
            { nar: '她把球往地上一拍，跑了两步又回头挥手。' }
          ]);
        } else if (ask === 1) {
          await UI.script([
            { nar: '她抱着球往球场走，走了两步又回头看你一眼。' },
            { inner: '算了。' }
          ]);
        } else {
          State.rel('qing', -1);
          State.log('苏小晴：新来的（降）');
          await UI.script([
            { who: '方洛', text: '你妈不管你吃饭吗？' },
            { who: '苏小晴', text: '……关你什么事。' },
            { nar: '她抱起球就走，球砸在地上，声音很闷。' },
            { inner: '……我这张嘴。' }
          ]);
        }
      } else {
        await UI.script([
          { nar: '三个人蹲在柜台边，一人一根棒棒糖。' },
          { who: '张伟', text: '洛哥你人真好！' },
          { who: '苏小晴', text: '切，新来的就是客气。' },
          { nar: '他们一路吵着走远了，谁也没提作业的事。' }
        ]);
      }
    } else {
      await UI.script([
        { nar: '你趴在窗台上看了一会儿路灯。' },
        { inner: '今晚出不了门。反正明天还得上学。' }
      ]);
    }

    /* ---------- 夜：书桌 ---------- */

    await UI.fade('夜 · 家', 620);
    Stage.loadScene('home', { variant: 'night', spawn: { x: 470, y: 480 } });
    Stage.add({ id: 'mama2', kind: 'npc', char: 'mama', label: '妈妈', x: 762, y: 440, look: '妈妈在给你缝校服上的扣子。' });

    await UI.script([
      { nar: '八点半。路灯把树影投在天花板上。' },
      { who: '妈妈', text: '作业写了没有？' }
    ]);

    await Stage.awaitTarget('desk', '回书桌');

    /* D1-A18 妈妈包的书皮（加密：走到书桌即触发） */
    if (optOn()) {
      await UI.script([
        { nar: '田字格本的书皮是妈妈包的，封面上「方洛」两个字是她的笔迹。' },
        { inner: '翻开第一页，是空的。' }
      ]);
      State.flag('看过书皮');
    }

    var routine = await UI.choose('书桌上摊着田字格作业本，铅笔还没削。', [
      { text: '写作业', note: '当日打卡 · 次日不罚站' },
      { text: '背课文', note: '当日打卡 · 次日仍罚站' },
      { text: '早点睡', note: '不打卡' }
    ]);

    if (routine === 0) {
      State.flag('作业', '写作业');
      State.coin(0.1);
      State.log('当日打卡：硬币 +0.1、经验 +1');
      await UI.script([
        { nar: '三年级上册的数学作业，二十分钟写完。' },
        { nar: '「叮」——系统打卡。' },
        { inner: '每天写作业换 0.1 枚硬币。统子哥这抠门劲儿。' }
      ]);
      UI.success('desk');
    } else if (routine === 1) {
      State.flag('作业', '背课文');
      State.flag('背课文', '是');
      State.coin(0.1);
      State.log('当日打卡：硬币 +0.1、经验 +1；背课文 = 是');
      await UI.script([
        { nar: '你把《秋天的雨》背了两遍，合上书还能顺着念下去。' },
        { nar: '「叮」——系统打卡。' },
        { inner: '背了。作业没写。明天大概要挨训。' }
      ]);
      UI.success('desk');
    } else {
      State.flag('作业', '早点睡');
      State.log('未打卡；次日罚站');
      await UI.script([
        { nar: '你关了灯。' },
        { inner: '作业这种东西，前世写了十几年。' },
        { inner: '……明天大概要罚站。' }
      ]);
      await UI.fail('今日未打卡：次日罚站');
      /* D1-A19 关灯后隔墙的两句（加密） */
      await beat([
        { nar: '隔着一堵墙，爸妈在小声说话。' },
        { who: '爸爸', text: '新学校，适应吗。' },
        { who: '妈妈', text: '睡了。明天再说。' }
      ]);
    }

    /* ---------- 日末：辅导手册 ---------- */

    Stage.setObjective('');
    await UI.fade('日末 · 辅导手册', 560, 'chapter');

    var changeLines = State.s.changes.length
      ? State.s.changes.map(function (t) { return '<div class="panel-row"><span>' + t + '</span></div>'; }).join('')
      : '<div class="panel-row"><span>无</span></div>';

    var items = Object.keys(State.s.items).filter(function (k) { return State.s.items[k] > 0; });
    var itemText = items.length
      ? items.map(function (k) { return k + ' ×' + State.s.items[k]; }).join('、')
      : '空';

    await UI.panel({
      title: '辅导手册',
      tag: '第一日 · 日末',
      body: rows([
        ['姓名', '方洛'],
        ['年龄', '9 岁'],
        ['学习', 'S'],
        ['运动', 'B'],
        ['相貌', 'B+'],
        ['当前任务', '学业的起点（距月考 28 天）'],
        ['当前成绩', '—'],
        ['硬币', State.s.wallet.coin.toFixed(1)],
        ['钢镚', State.s.wallet.change + ' 角'],
        ['书包', itemText],
        ['楚涵雅', relText('chu')],
        ['苏小晴', relText('qing')]
      ]) + '<div class="panel-sub">今日变化</div>' + changeLines +
        '<p class="panel-note">已按约定在第一日日初自动存档（浏览器本地）。</p>',
      actions: [{ text: '合上', value: 'ok' }]
    });

    /* ---------- 灰盒结束 ---------- */

    var end = await UI.panel({
      title: '第一章灰盒 · 到此为止',
      tag: '灰盒',
      body:
        '<p class="panel-note">第一日（9 月 1 日 开学日）已走完，包含：拉链玩笑、发书、自我介绍、数学课、系统上线、小电驴、苦瓜、小卖部情报与买糖、张伟与苏小晴、书桌例行、日末辅导手册。</p>' +
        '<p class="panel-note">已接入 STORY 2.1 的 19 处增补节拍（D1-A01～A19）：窗台蝉壳、课程表、记名本、玩偶、后排、咬笔帽、罚站位、推椅子、挂历、清嗓子、擦手、楼道、旧价签、球场、书皮、关灯后的两句等。全部 0 数值，右上「增补」按钮可整体关掉。</p>' +
        '<p class="panel-note">尚未接入：第二日「罚站与契约」到第十日月考公布、月考考场玩法、月目标三选一、第一章月结面板；第二至四章全部；音频。完美人生时刻与失败反馈的合成层已实现，第一日没有触发点，留给第三日「时刻一」。</p>' +
        '<p class="panel-note">画面按 ART_DIRECTION 第 15 节重画：32×48 行走图与 64×64 头肩胸像（描边分层、五官栅格、发型三阶），界面 2px 硬边框体与选项四态，后处理补上中景景深、辉光 0.66、光尘与分时段暗角，并按六档降级。</p>',
      actions: [
        { text: '重玩第一日', value: 'replay' },
        { text: '回到标题', value: 'title', ghost: true }
      ]
    });

    if (end === 'replay') {
      if (window.Game) Game.restartDay();
    } else if (window.Game) {
      Game.backToTitle();
    }
  }

  return { play: play };
})();
