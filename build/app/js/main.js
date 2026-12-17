'use strict';

/* 第一章灰盒 · 启动、章节推进与存档
   存档（暂定口径 T-02，待用户复核）：run 层 = 每个故事日开头的快照 + 已到达天数；
   meta 层 = 已见判词、时刻图鉴、设置。浏览器 localStorage，无后端。 */

var Game = (function () {
  var RUN_KEY = 'perfect_life.graybox.v2';
  var META_KEY = 'perfect_life.graybox.meta.v2';
  /* 旧版单档：v1 只存一份第一日日初状态，没有 v、没有按日快照（P0-2 冲突事实） */
  var LEGACY_KEY = 'perfect_life.graybox.v1';
  var LEGACY_META_KEY = 'perfect_life.graybox.meta.v1';
  var MIGRATED_KEY = 'perfect_life.graybox.migrated';
  var lastMigration = null;

  var titleEl = document.getElementById('title');
  var btnStart = document.getElementById('btn-start');
  var btnContinue = document.getElementById('btn-continue');
  var btnDays = document.getElementById('btn-days');

  var Save = {
    readRun: function () {
      try {
        var raw = localStorage.getItem(RUN_KEY);
        if (!raw) return { v: 4, latest: 0, days: {} };
        var data = JSON.parse(raw);
        /* v4（第四章）只抬版本号，days 结构不变；v2／v3 存档照常读取 */
        if (!data || (data.v !== 2 && data.v !== 3 && data.v !== 4) || !data.days) return { v: 4, latest: 0, days: {} };
        data.v = 4;
        return data;
      } catch (e) {
        return { v: 4, latest: 0, days: {} };
      }
    },
    writeRun: function (run) {
      try {
        run.v = 4;
        localStorage.setItem(RUN_KEY, JSON.stringify(run));
      } catch (e) {
        /* 本地存储不可用时静默降级，游戏照常可玩 */
      }
    },
    clear: function () {
      try {
        localStorage.removeItem(RUN_KEY);
      } catch (e) { /* ignore */ }
    },
    day: function (d) {
      var run = this.readRun();
      return run.days[String(d)] || null;
    },
    writeDay: function (d, snapshot) {
      var run = this.readRun();
      run.days[String(d)] = snapshot;
      run.latest = Math.max(run.latest || 0, d);
      this.writeRun(run);
    },
    latest: function () {
      var run = this.readRun();
      return run.latest || 0;
    },
    writeEnd: function (snapshot) {
      var run = this.readRun();
      run.end = snapshot;
      this.writeRun(run);
    },
    readEnd: function () {
      var run = this.readRun();
      return run.end || null;
    },
    truncate: function (d) {
      var run = this.readRun();
      Object.keys(run.days).forEach(function (k) {
        if (parseInt(k, 10) > d) delete run.days[k];
      });
      if ((run.latest || 0) > d) run.latest = d;
      delete run.end;
      this.writeRun(run);
    },
    readMeta: function () {
      try {
        var raw = localStorage.getItem(META_KEY);
        return raw ? JSON.parse(raw) : { schemaVersion: 2, moments: {}, verdicts: {}, settings: {} };
      } catch (e) {
        return { schemaVersion: 2, moments: {}, verdicts: {}, settings: {} };
      }
    },
    writeMeta: function (meta) {
      try {
        localStorage.setItem(META_KEY, JSON.stringify(meta));
      } catch (e) { /* ignore */ }
    }
  };

  /* ---------------- v1 旧存档迁移（CH1-C-09／S-08） ----------------

     v1 只有单键、单份日初状态，没有 schemaVersion，也没有按日快照。
     迁移口径：识别旧版本 → 以当前默认状态补齐缺失字段 → 包成 v4 的
     run.days[day] 快照并抬到 schemaVersion 4；旧键原样保留作备份，
     另写一条迁移标记，避免用户「开始新游戏」后旧档复活。 */

  function fillDefaults(base, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return JSON.parse(JSON.stringify(base));
    }
    var out = {};
    Object.keys(base).forEach(function (k) {
      var b = base[k];
      var v = saved[k];
      if (v === undefined || v === null) {
        out[k] = JSON.parse(JSON.stringify(b));
      } else if (b && typeof b === 'object' && !Array.isArray(b) &&
                 v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = fillDefaults(b, v);
      } else {
        out[k] = v;
      }
    });
    Object.keys(saved).forEach(function (k) { if (!(k in out)) out[k] = saved[k]; });
    return out;
  }

  function migrateLegacySave() {
    try {
      if (localStorage.getItem(RUN_KEY) || localStorage.getItem(MIGRATED_KEY)) return null;
      var raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return null;

      var old = JSON.parse(raw);
      if (!old || typeof old !== 'object' || Array.isArray(old)) return null;
      var snap = old.state || old.s || old.snapshot || old;
      var day = parseInt(old.day || old.latestDay || old.latest || snap.day || 1, 10);
      if (!isFinite(day)) day = 1;
      day = Math.max(1, Math.min(31, day));

      var merged = fillDefaults(State.snapshot(), snap);
      merged.day = day;
      merged.chapter = day <= 10 ? 1 : (day <= 18 ? 2 : (day <= 27 ? 3 : 4));
      var def = dayDef(day);
      if (def) {
        if (!snap.date) merged.date = def.date;
        if (!snap.weekday) merged.weekday = def.week;
      }
      merged.changes = [];
      merged.todayCheckin = false;

      var run = { v: 4, latest: day, days: {} };
      run.days[String(day)] = merged;
      Save.writeRun(run);

      /* meta 层：v1 若带 meta 键就搬 moments／verdicts／settings，否则用默认 */
      var meta = Save.readMeta();
      meta.moments = meta.moments || {};
      meta.verdicts = meta.verdicts || {};
      try {
        var oldMeta = JSON.parse(localStorage.getItem(LEGACY_META_KEY) || 'null');
        if (oldMeta && typeof oldMeta === 'object') {
          ['moments', 'verdicts'].forEach(function (k) {
            var src = oldMeta[k];
            if (!src || typeof src !== 'object') return;
            Object.keys(src).forEach(function (key) { if (!meta[k][key]) meta[k][key] = src[key]; });
          });
          if (oldMeta.settings && typeof oldMeta.settings === 'object' && !meta.settings) {
            meta.settings = oldMeta.settings;
          }
        }
      } catch (e) { /* 旧 meta 坏了就只搬 run 层 */ }
      meta.schemaVersion = 4;
      meta.migratedFrom = 'v1';
      meta.migratedDay = day;
      Save.writeMeta(meta);

      localStorage.setItem(MIGRATED_KEY, JSON.stringify({ from: 'v1', day: day, at: Date.now() }));
      lastMigration = { from: 'v1', day: day };
      return lastMigration;
    } catch (e) {
      return null;
    }
  }

  function showMigrationNotice(m) {
    var note = document.getElementById('title-migrate');
    if (!note || !m) return;
    note.textContent = '已识别旧版存档（v1 · 第 ' + m.day + ' 日）：已按 schemaVersion 4 补齐缺失字段；' +
      '点「继续」接着玩，点「开始新游戏」从第一日重开。旧档保留作备份。';
    note.classList.remove('hidden');
  }

  function saveMeta() {
    var meta = Save.readMeta();
    /* P0-2 A／第四章 2.2：meta 抬到 schemaVersion 4，moments／verdicts／settings 结构不变 */
    meta.schemaVersion = 4;
    meta.moments = meta.moments || {};
    Object.keys(State.s.moments).forEach(function (k) {
      meta.moments[k] = State.s.moments[k];
    });
    meta.verdicts = meta.verdicts || {};
    if (State.s.verdictSeen) meta.verdicts[State.s.verdictSeen] = true;
    Save.writeMeta(meta);
  }

  function refreshContinue() {
    var latest = Save.latest();
    var done = Save.readEnd();
    btnContinue.disabled = latest < 1;
    var endChapter = done
      ? ((done.chapter >= 4 || (done.day || 0) >= 28) ? 4
        : ((done.chapter >= 3 || (done.day || 0) >= 19) ? 3
          : ((done.chapter >= 2 || (done.day || 0) >= 11) ? 2 : 1)))
      : 0;
    var endName = endChapter === 4 ? '第一部' : (endChapter === 3 ? '第三章' : (endChapter === 2 ? '第二章' : '第一章'));
    btnContinue.textContent = done
      ? '继续（' + endName + '结束）'
      : (latest >= 1 ? '继续（第' + latest + '日 · 日初存档）' : '继续（无存档）');
    btnDays.disabled = latest < 1;
  }

  function hideTitle() {
    titleEl.classList.add('gone');
    setTimeout(function () { titleEl.classList.add('hidden'); }, 320);
  }

  function showTitle() {
    titleEl.classList.remove('hidden');
    window.requestAnimationFrame(function () { titleEl.classList.remove('gone'); });
    refreshContinue();
    if (window.GameAudio) GameAudio.scene('title');
  }

  /* 逐日推进：每日先写日初快照，再播当日流程。
     第 1–10 日走第一章，第 11–18 日走第二章，第 19–27 日走第三章，第 28–31 日走第四章；
     四章共用同一份每日快照。 */
  async function playRange(fromDay, toDay, restored) {
    for (var d = fromDay; d <= toDay; d++) {
      State.s.chapter = d <= 10 ? 1 : (d <= 18 ? 2 : (d <= 27 ? 3 : 4));
      if (!(d === fromDay && restored)) {
        if (d <= 10) await Chapter1.preface(d);
        else if (d <= 18) await Chapter2.preface(d);
        else if (d <= 27) await Chapter3.preface(d);
        else await Chapter4.preface(d);
      } else {
        var def = dayDef(d);
        State.s.day = d;
        State.s.date = def.date;
        State.s.weekday = def.week;
        State.s.changes = [];
        State.s.todayCheckin = false;
        UI.day('第' + d + '日 · ' + def.date);
        UI.sync();
      }
      Save.writeDay(d, State.snapshot());

      if (d === 1) await Day.play();
      else if (d <= 10) await Chapter1.play(d);
      else if (d <= 18) await Chapter2.play(d);
      else if (d <= 27) await Chapter3.play(d);
      else await Chapter4.play(d);
    }
  }

  /* 章节交界：一章结束先出结束卡，选「继续」才进入下一章 */
  async function playChapter(fromDay, restored) {
    var start = fromDay;

    if (start <= 10) {
      await playRange(start, 10, restored);
      var action1 = await Chapter1.chapterEnd();
      if (action1 === 'replay') {
        await startAt(10);
        return;
      }
      if (action1 !== 'next') {
        showTitle();
        return;
      }
      Save.truncate(10);
      start = 11;
      restored = false;
    }

    if (start <= 18) {
      await playRange(start, 18, restored);
      var action2 = await Chapter2.chapterEnd();
      if (action2 === 'replay') {
        await startAt(18);
        return;
      }
      if (action2 !== 'next') {
        showTitle();
        return;
      }
      Save.truncate(18);
      start = 19;
      restored = false;
    }

    if (start <= 27) {
      await playRange(start, 27, restored);
      var action3 = await Chapter3.chapterEnd();
      if (action3 === 'replay') {
        await startAt(27);
        return;
      }
      if (action3 !== 'next') {
        showTitle();
        return;
      }
      Save.truncate(27);
      start = 28;
      restored = false;
    }

    await playRange(start, 31, restored);
    var action4 = await Chapter4.chapterEnd();
    if (action4 === 'replay') {
      await startAt(28);
      return;
    }
    showTitle();
  }

  async function startNew() {
    if (window.SceneAssets) await SceneAssets.whenReady();
    State.reset();
    Save.clear();
    try {
      await playChapter(1, false);
    } catch (err) {
      reportError(err);
    }
  }

  async function startAt(day) {
    if (window.SceneAssets) await SceneAssets.whenReady();
    Save.truncate(day);
    var snap = Save.day(day);
    if (!snap) {
      showTitle();
      return;
    }
    State.restore(snap);
    try {
      await playChapter(day, true);
    } catch (err) {
      reportError(err);
    }
  }

  async function continueGame() {
    var endSnap = Save.readEnd();
    if (endSnap) {
      State.restore(endSnap);
      var ch = (endSnap.chapter >= 4 || (endSnap.day || 0) >= 28) ? 4
        : ((endSnap.chapter >= 3 || (endSnap.day || 0) >= 19) ? 3
          : ((endSnap.chapter >= 2 || (endSnap.day || 0) >= 11) ? 2 : 1));
      State.s.chapter = ch;
      try {
        var action = ch === 4 ? await Chapter4.chapterEnd()
          : (ch === 3 ? await Chapter3.chapterEnd()
            : (ch === 2 ? await Chapter2.chapterEnd() : await Chapter1.chapterEnd()));
        if (action === 'replay') await startAt(ch === 4 ? 28 : (ch === 3 ? 27 : (ch === 2 ? 18 : 10)));
        else if (action === 'next') {
          if (ch === 1) {
            Save.truncate(10);
            await playChapter(11, false);
          } else if (ch === 2) {
            Save.truncate(18);
            await playChapter(19, false);
          } else if (ch === 3) {
            Save.truncate(27);
            await playChapter(28, false);
          }
        } else showTitle();
      } catch (err) {
        reportError(err);
      }
      return;
    }
    var latest = Save.latest();
    if (latest < 1) return;
    await startAt(latest);
  }

  function reportError(err) {
    if (window.console) console.error(err);
    UI.toast('流程出错：' + (err && err.message ? err.message : String(err)), 6000);
    showTitle();
  }

  /* 标题页「回到某一天」：列出已到达的故事日（S-04） */
  async function chooseDay() {
    var latest = Save.latest();
    if (latest < 1) return;
    hideTitle();
    var actions = [];
    for (var d = 1; d <= latest; d++) {
      var def = dayDef(d);
      if (!def) continue;
      actions.push({ text: '第' + d + '日 · ' + def.date, value: 'day' + d });
    }
    actions.push({ text: '取消', value: 'cancel', ghost: true });
    var v = await UI.panel({
      title: '回到某一天',
      tag: '已到达的故事日',
      body: '<p class="panel-note">载入该日日初快照，删除其后的日快照；已见判词与时刻图鉴保留。</p>',
      actions: actions
    });
    if (v && v.indexOf('day') === 0) {
      await startAt(parseInt(v.slice(3), 10));
    } else {
      showTitle();
    }
  }

  btnStart.addEventListener('click', function () {
    hideTitle();
    startNew();
  });

  btnContinue.addEventListener('click', function () {
    hideTitle();
    continueGame();
  });

  btnDays.addEventListener('click', function () {
    chooseDay();
  });

  document.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'touch') document.body.classList.add('touch');
  }, { passive: true });

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    document.body.classList.add('touch');
  }

  /* 像素素材：标题图与常驻界面小图标（一次性绘制，不占运行时开销） */
  (async function initPixelArt() {
    if (window.SceneAssets) await SceneAssets.whenReady();
    var t = document.getElementById('title-art');
    var tg = t.getContext('2d');
    tg.imageSmoothingEnabled = false;
    var base = PIX.titleArt();
    /* 标题动效只两处：旗面 1px 摆动（6 秒循环）、窗口暖光呼吸（CSS，AD-82） */
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function drawTitle() {
      tg.clearRect(0, 0, 480, 270);
      tg.drawImage(base, 0, 0);
      var sway = reduced ? 0 : [0, 1, 1, 0, -1, -1][Math.floor(Date.now() / 1000) % 6];
      tg.drawImage(PIX.titleFlag(sway), 128, 92);
      if (!reduced) window.requestAnimationFrame(drawTitle);
    }
    drawTitle();

    var icons = [['ico-coin', PIX.coinIcon], ['ico-change', PIX.changeIcon], ['ico-task', PIX.taskIcon]];
    icons.forEach(function (it) {
      var cv = document.getElementById(it[0]);
      var g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(it[1](), 0, 0);
    });
  })();

  if (window.GameAudio) GameAudio.init();
  var migrated = migrateLegacySave();
  UI.sync();
  refreshContinue();
  showMigrationNotice(migrated);

  return {
    saveMeta: saveMeta,
    saveEnd: function () { Save.writeEnd(State.snapshot()); },
    saveDay: function (d) { Save.writeDay(d, State.snapshot()); },
    backToTitle: showTitle,
    startAt: startAt,
    migration: function () { return lastMigration; },
    save: Save
  };
})();
