'use strict';

/* 第一章灰盒 · 界面层：对话框、选项四态、系统面板、钱包、提示、转场、事件特效、提示音
   规范出处：design/ART_DIRECTION.md 第 15.3 节（AD-71…AD-84）与 15.4.2（AD-85…AD-89）。 */

var UI = (function () {
  var el = function (id) { return document.getElementById(id); };

  var dlg = el('dialogue');
  var speaker = el('speaker');
  var dtext = el('dtext');
  var choicesBox = el('choices');
  var panelBox = el('panel');
  var panelTitle = el('panel-title');
  var panelTag = el('panel-tag');
  var panelBody = el('panel-body');
  var panelActions = el('panel-actions');
  var fadeBox = el('fade');
  var fadeText = el('fade-text');
  var toastBox = el('toast');
  var failBox = el('fail');
  var failText = el('fail-text');
  var momentBox = el('moment');
  var momentTitle = el('moment-title');
  var momentSub = el('moment-sub');
  var timingBox = el('timing');
  var timingLabel = el('timing-label');
  var timingTip = el('timing-tip');
  var optToggle = el('opt-toggle');
  var btnLog = el('btn-log');
  var btnFast = el('btn-fast');
  var btnSkipRead = el('btn-skipread');

  var modalCount = 0;
  var typer = null;
  var typing = false;
  var toastTimer = null;
  var optionalOn = true;

  /* 回看／快进／已读跳过（CH1-D01-14、CH1-I-06） */
  var SEEN_KEY = 'perfect_life.seen.v1';
  var history = [];
  var seen = {};
  var fastMode = false;
  var skipRead = false;
  try {
    var savedSeen = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
    if (savedSeen && typeof savedSeen === 'object') seen = savedSeen;
  } catch (e) { /* 本地存储不可用时只在本次会话内记 */ }

  function lineKey(line) {
    return (line.who || '') + '|' + (line.inner ? 'i' : (line.nar ? 'n' : 's')) + '|' + lineText(line);
  }

  function recordLine(line) {
    var text = lineText(line);
    if (!text) return;
    history.push({ who: line.inner ? '心声' : (line.who || ''), text: text });
    if (history.length > 200) history.shift();
    seen[lineKey(line)] = 1;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) { /* ignore */ }
  }

  function logPanel() {
    var html = history.slice(-60).map(function (h) {
      return '<div class="panel-row"><span>' + (h.who || '旁白') + '</span><span>' + h.text + '</span></div>';
    }).join('') || '<p class="panel-note">还没有可回看的台词。</p>';
    panel({
      title: '回看',
      tag: '最近 ' + Math.min(60, history.length) + ' 句',
      body: html,
      actions: [{ text: '关掉', value: 'ok' }]
    });
  }

  btnLog.addEventListener('click', function (ev) { ev.stopPropagation(); logPanel(); });
  btnFast.addEventListener('click', function (ev) {
    ev.stopPropagation();
    fastMode = !fastMode;
    btnFast.classList.toggle('on', fastMode);
  });
  btnSkipRead.addEventListener('click', function (ev) {
    ev.stopPropagation();
    skipRead = !skipRead;
    btnSkipRead.classList.toggle('on', skipRead);
  });

  /* 胸像：说话人 → 像素角色 key，表情按台词 mood 字段（默认平静） */
  var NAME2KEY = {
    '方洛': 'fangluo', '张伟': 'zhangwei', '楚涵雅': 'chuhanya', '苏小晴': 'suxiaoqing',
    '温书瑶': 'wenshuyao', '爸爸': 'baba', '妈妈': 'mama', '王建国': 'wang',
    '老大爷': 'laodaye', '黑壮男生': 'classmate', '同学': 'classmate',
    '向文杰': 'classmate', '李博': 'classmate', '侯建': 'classmate',
    '刘老师': 'wang', '赵永刚': 'wang', '老李': 'laodaye',
    '小林老师': 'xiaolin', '周薇': 'zhouwei', '乐天阳': 'letianyang',
    '陈子昂': 'chenziang', '苏父': 'sufu', '记者': 'jizhe',
    /* 第三章 */
    '刘怀瑾': 'liuhuaijin', '王姨': 'wangyi', '体育老师': 'tiyu', '裁判': 'tiyu',
    '校医李老师': 'xiaoyi', '赵飞扬': 'zhaofeiyang', '于泽禁': 'yuzejin',
    '董大力': 'dongdali', '周小虎': 'zhouxiaohu', '孙浩': 'sunhao',
    '侯建': 'classmate', '向文杰': 'classmate',
    /* 第四章 */
    '吉他老师': 'wang', '老师': 'wang'
  };

  /* C 版圆形大立绘（design/C_STYLE_SPEC.md 1.3／1.6／1.7）
     画布 328×328（960 显示坐标），圆心 (164,164)、半径 124、羽化 14、金环 2；
     五人走 256 WebP，其他角色回退 64×64 像素胸像，几何与动效不变。 */
  var BUST5_FOR = { fangluo: 1, chuhanya: 1, suxiaoqing: 1, wenshuyao: 1, zhangwei: 1 };
  var BUST5_MOOD = {
    calm: 'calm', 'default': 'calm',
    smile: 'smile', happy: 'smile',
    angry: 'angry',
    sad: 'sad', cry: 'sad'
  };
  var PORTRAIT_SIZE = 328;
  var PORTRAIT_C = 164;
  var PORTRAIT_R = 124;
  var PORTRAIT_FEATHER = 14;
  var PORTRAIT_RING = 2;
  var portraitBox = null;
  var portraitLayers = [];
  var portraitOff = null;
  var portraitActive = 0;
  var portraitTimer = null;
  var lastFace = null;
  var lastPortrait = null;

  function initPortrait() {
    portraitBox = el('portrait');
    portraitLayers = [el('portrait-a'), el('portrait-b')];
    portraitOff = document.createElement('canvas');
    portraitOff.width = PORTRAIT_SIZE;
    portraitOff.height = PORTRAIT_SIZE;
  }

  function paintPortrait(ctx, source) {
    ctx.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    /* 外发光 #FFD9A0：24 扩散、峰值 27%、14 模糊 */
    ctx.save();
    ctx.shadowColor = 'rgba(255, 217, 160, .27)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255, 217, 160, .18)';
    ctx.beginPath();
    ctx.arc(PORTRAIT_C, PORTRAIT_C, PORTRAIT_R - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* 整张 256 的内切圆，外圈 14px 用径向渐变羽化到 0 */
    var off = portraitOff.getContext('2d');
    off.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    off.globalCompositeOperation = 'source-over';
    off.imageSmoothingEnabled = !!source.smooth;
    if ('imageSmoothingQuality' in off) off.imageSmoothingQuality = 'high';
    var d = PORTRAIT_R * 2;
    off.drawImage(source.img, PORTRAIT_C - PORTRAIT_R, PORTRAIT_C - PORTRAIT_R, d, d);
    off.globalCompositeOperation = 'destination-in';
    var mask = off.createRadialGradient(PORTRAIT_C, PORTRAIT_C, PORTRAIT_R - PORTRAIT_FEATHER, PORTRAIT_C, PORTRAIT_C, PORTRAIT_R);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.5, 'rgba(0,0,0,.92)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    off.fillStyle = mask;
    off.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    off.globalCompositeOperation = 'source-over';
    ctx.drawImage(portraitOff, 0, 0);

    /* 金环：2px、内缩 2px，只描一圈 */
    ctx.beginPath();
    ctx.arc(PORTRAIT_C, PORTRAIT_C, PORTRAIT_R - PORTRAIT_RING - 1, 0, Math.PI * 2);
    ctx.lineWidth = PORTRAIT_RING;
    ctx.strokeStyle = 'rgba(232, 195, 90, .46)';
    ctx.stroke();
  }

  function hidePortrait() {
    if (!portraitBox) return;
    /* 只收起可见性，保留 lastPortrait：同一角色下一句不重播入场，换表情／换人才走 140／300ms */
    portraitBox.classList.add('hidden');
    portraitLayers.forEach(function (l) {
      l.style.transition = 'none';
      l.style.opacity = '0';
    });
  }

  function showPortrait(source, sig, key, moodKey) {
    if (!portraitBox) initPortrait();
    portraitBox.classList.remove('hidden');
    var mode = !lastPortrait ? 'enter' : (lastPortrait.key === key ? 'mood' : 'person');
    var dur = mode === 'enter' ? 220 : (mode === 'mood' ? 140 : 300);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) dur = 60;

    if (portraitTimer) { clearTimeout(portraitTimer); portraitTimer = null; }
    /* 上一次过渡未结束时先收干净，避免往淡出层上画新图 */
    portraitLayers.forEach(function (l, i) {
      if (i !== portraitActive) l.style.opacity = '0';
    });

    var idx = 1 - portraitActive;
    var layer = portraitLayers[idx];
    var prev = portraitLayers[portraitActive];
    paintPortrait(layer.getContext('2d'), source);

    layer.style.transition = 'none';
    layer.style.opacity = '0';
    layer.style.transform = mode === 'enter' ? 'translateY(6px) scale(.94)'
      : (mode === 'person' ? 'scale(.94)' : 'scale(1)');
    void layer.offsetWidth;

    layer.style.transition = 'opacity ' + dur + 'ms linear, transform ' + dur + 'ms ease-out';
    layer.style.opacity = '1';
    layer.style.transform = 'scale(1)';
    if (mode === 'mood') {
      layer.classList.remove('pulse');
      void layer.offsetWidth;
      layer.classList.add('pulse');
    }

    if (prev && prev !== layer) {
      var pd = reduce ? 60 : (mode === 'person' ? 120 : dur);
      prev.style.transition = 'opacity ' + pd + 'ms linear, transform ' + pd + 'ms ease-out';
      prev.style.opacity = '0';
      prev.style.transform = mode === 'person' ? 'scale(.96)' : 'scale(1)';
    }

    portraitActive = idx;
    portraitTimer = setTimeout(function () {
      portraitTimer = null;
      prev.style.opacity = '0';
      layer.style.transition = 'none';
      layer.classList.remove('pulse');
    }, dur + 200);
    lastPortrait = { key: key, mood: moodKey, sig: sig };
  }

  function setFace(who, mood) {
    if (!portraitBox) initPortrait();
    var kind = dlg.dataset.kind;
    var key = NAME2KEY[who];
    var raw = mood || 'calm';
    var m = BUST5_MOOD[raw] || 'calm';
    lastFace = { who: who, mood: mood };

    /* 心声与旁白隐藏立绘（CV-08）；没有角色 key 也不显示 */
    if (kind !== 'say' || !key) { hidePortrait(); return; }

    var photo = BUST5_FOR[key] && window.SceneAssets && SceneAssets.bust5
      ? SceneAssets.bust5(key, m) : null;
    var source = photo ? { img: photo, smooth: true } : { img: PIX.bust(key, raw), smooth: false };
    var sig = key + '|' + m + '|' + (photo ? 'photo' : 'pixel');
    if (lastPortrait && lastPortrait.sig === sig) {
      portraitBox.classList.remove('hidden');
      var cur = portraitLayers[portraitActive];
      cur.style.transition = 'none';
      cur.style.transform = 'scale(1)';
      cur.style.opacity = '1';
      return;
    }
    showPortrait(source, sig, key, m);
  }

  /* 胸像晚到时补画：只刷新当前说话人对应的 key/mood，避免换台词的竞态 */
  if (window.SceneAssets && SceneAssets.onBust5) {
    SceneAssets.onBust5(function (key, mood) {
      if (!lastFace || NAME2KEY[lastFace.who] !== key) return;
      if ((BUST5_MOOD[lastFace.mood || 'calm'] || 'calm') !== mood) return;
      setFace(lastFace.who, lastFace.mood);
    });
  }

  /* 系统提示音统一交给 GameAudio 的 sfx 总线（程序化合成，无音频文件） */
  function ding() {
    if (window.GameAudio) GameAudio.sfx('ding');
  }

  /* 上课铃：拉铃转场用（AD-83） */
  function bell() {
    if (window.GameAudio) GameAudio.sfx('bell');
  }

  function pushModal() {
    modalCount++;
    Stage.setLocked(true);
    if (toastTimer) clearTimeout(toastTimer);
    toastBox.classList.add('hidden');
  }

  function popModal() {
    modalCount = Math.max(0, modalCount - 1);
    if (modalCount === 0) Stage.setLocked(false);
  }

  function kindOf(line) {
    if (line.inner) return 'inner';
    if (line.nar) return 'nar';
    return 'say';
  }

  function lineText(line) {
    if (line.text !== undefined) return line.text;
    if (line.inner !== undefined) return line.inner;
    return line.nar || '';
  }

  function paintLine(line) {
    var kind = kindOf(line);
    dlg.dataset.kind = kind;
    dlg.classList.remove('hidden');
    speaker.textContent = kind === 'inner' ? '心声' : (line.who || '');
    dtext.textContent = lineText(line);
    setFace(line.who, line.mood);
  }

  function say(line) {
    return new Promise(function (resolve) {
      var alreadySeen = !!seen[lineKey(line)];
      recordLine(line);
      pushModal();
      var kind = kindOf(line);
      dlg.dataset.kind = kind;
      dlg.classList.remove('hidden');
      speaker.textContent = kind === 'inner' ? '心声' : (line.who || '');
      setFace(line.who, line.mood);

      var settled = false;
      var full = lineText(line);
      var i = 0;
      typing = true;
      dtext.textContent = '';
      if (typer) clearInterval(typer);
      typer = setInterval(function () {
        i += 2;
        dtext.textContent = full.slice(0, i);
        if (i >= full.length) {
          clearInterval(typer);
          typer = null;
          typing = false;
        }
      }, 14);

      function finishTyping() {
        if (typer) {
          clearInterval(typer);
          typer = null;
        }
        dtext.textContent = full;
        typing = false;
      }

      function cleanup() {
        if (settled) return false;
        settled = true;
        window.removeEventListener('keydown', onKey, true);
        document.removeEventListener('pointerdown', onDown, true);
        dlg.classList.add('hidden');
        hidePortrait();
        popModal();
        return true;
      }

      function advance() {
        if (settled) return;
        if (window.GameAudio) GameAudio.sfx('page');
        if (typing) {
          finishTyping();
          return;
        }
        if (cleanup()) resolve();
      }

      function onKey(ev) {
        var k = ev.key.toLowerCase();
        if (k === 'enter' || k === ' ' || k === 'e') {
          ev.preventDefault();
          ev.stopPropagation();
          advance();
        }
      }

      function onDown(ev) {
        if (ev.target.closest && ev.target.closest('#choices, #panel, #title, #panel-actions, #opt-toggle, #dlg-tools, #audio-panel, #btn-audio')) return;
        ev.preventDefault();
        ev.stopPropagation();
        advance();
      }

      window.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onDown, true);

      /* 快进与已读跳过：只自动推进对白，遇到选项与面板仍然停下 */
      if (fastMode || (skipRead && alreadySeen)) {
        finishTyping();
        setTimeout(function () {
          if (!settled && cleanup()) resolve();
        }, 40);
      }
    });
  }

  function script(lines) {
    return new Promise(function (resolve, reject) {
      var idx = 0;
      function next() {
        if (idx >= lines.length) {
          resolve();
          return;
        }
        say(lines[idx++]).then(next, reject);
      }
      next();
    });
  }

  /* 选项：常态 / 悬停 / 按下 / 条件不足 四态（AD-76）；locked 的只作示例，不可点 */
  function choose(prompt, options) {
    return new Promise(function (resolve) {
      pushModal();
      paintLine({ nar: prompt });
      choicesBox.innerHTML = '';
      choicesBox.classList.remove('hidden');

      options.forEach(function (opt, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice' + (opt.locked ? ' lock' : '');
        btn.disabled = !!opt.locked;

        var num = document.createElement('span');
        num.className = 'num';
        num.textContent = opt.locked ? '—' : String(idx + 1);
        btn.appendChild(num);

        var label = document.createElement('span');
        label.textContent = opt.text;
        btn.appendChild(label);

        if (opt.note) {
          var note = document.createElement('span');
          note.className = 'note' + (opt.rel ? ' rel' : '');
          note.textContent = opt.note;
          btn.appendChild(note);
        }

        if (!opt.locked) {
          btn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            pick(idx);
          });
        }
        choicesBox.appendChild(btn);
      });

      function onKey(ev) {
        if (/^[1-9]$/.test(ev.key)) {
          var idx = parseInt(ev.key, 10) - 1;
          if (idx < options.length && !options[idx].locked) {
            ev.preventDefault();
            ev.stopPropagation();
            pick(idx);
          }
        }
      }

      function pick(idx) {
        window.removeEventListener('keydown', onKey, true);
        choicesBox.classList.add('hidden');
        choicesBox.innerHTML = '';
        dlg.classList.add('hidden');
        hidePortrait();
        popModal();
        resolve(idx);
      }

      window.addEventListener('keydown', onKey, true);
    });
  }

  function panel(opts) {
    return new Promise(function (resolve) {
      pushModal();
      panelTitle.textContent = opts.title || '系统';
      panelTag.textContent = opts.tag || '系统';
      panelBody.innerHTML = opts.body || '';
      /* CH4-I-06：需要时可加「怎么收起」的提示行，不改变原有面板文案 */
      if (opts.hint) {
        var hint = document.createElement('p');
        hint.className = 'panel-note';
        hint.textContent = opts.hint;
        panelBody.appendChild(hint);
      }
      panelActions.innerHTML = '';
      /* T-CH2-06：完美通关只是结算演出等级，用金边外环标出，不触发时刻 */
      panelBox.classList.toggle('gold', !!opts.gold);

      var actions = opts.actions || [{ text: '关闭', value: 'close', ghost: true }];

      actions.forEach(function (action) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'act' + (action.ghost ? ' ghost' : '');
        btn.textContent = action.text;
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          close(action.value);
        });
        panelActions.appendChild(btn);
      });

      panelBox.classList.remove('hidden');

      var idleTimer = null;
      var lastValue = actions[actions.length - 1].value;

      /* CH4-I-06：闲置 autoClose 毫秒自动收起，收起值同「关闭」按钮 */
      function bump() {
        if (!opts.autoClose) return;
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { close(lastValue); }, opts.autoClose);
      }

      function onKey(ev) {
        if (ev.key === 'Escape' || opts.anyKeyClose) {
          ev.preventDefault();
          close(lastValue);
        }
      }

      function close(value) {
        if (idleTimer) clearTimeout(idleTimer);
        window.removeEventListener('keydown', onKey, true);
        panelBox.removeEventListener('pointerdown', bump);
        panelBox.removeEventListener('pointermove', bump);
        panelBox.classList.add('hidden');
        popModal();
        resolve(value);
      }

      window.addEventListener('keydown', onKey, true);
      if (opts.autoClose) {
        panelBox.addEventListener('pointerdown', bump);
        panelBox.addEventListener('pointermove', bump);
        bump();
      }
    });
  }

  function toast(text, ms) {
    if (text === '叮') ding();
    toastBox.textContent = text;
    toastBox.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.classList.add('hidden');
    }, ms || 2600);
  }

  /* 成功反馈：交互物外环扩 1px、0.15 秒 + 一声叮（AD-87） */
  function success(id) {
    if (window.GameAudio) GameAudio.sfx('success');
    if (id) Stage.flashTarget(id);
  }

  /* 失败反馈：600ms 灰边 + 1.5s 文字，不闪红、不震屏、不缩放（AD-88） */
  function fail(text, ms) {
    if (window.GameAudio) GameAudio.sfx('fail');
    return new Promise(function (resolve) {
      failText.textContent = text || '';
      failBox.classList.remove('hidden');
      setTimeout(function () {
        failBox.classList.add('hidden');
        resolve();
      }, ms || 1600);
    });
  }

  /* 完美人生时刻：1.2 秒定格（点按提前到 0.6 秒）→ 金框 + 辉光脉冲 + 叮（AD-85） */
  function moment(title, sub, ms) {
    return new Promise(function (resolve) {
      momentTitle.textContent = title || '完美人生时刻';
      momentSub.textContent = sub || '';
      momentBox.classList.remove('hidden');
      var done = false;
      var started = Date.now();

      function finish() {
        if (done) return;
        if (Date.now() - started < 600) return;      /* 至少 0.6 秒 */
        done = true;
        momentBox.classList.add('hidden');
        momentBox.removeEventListener('pointerdown', finish);
        window.removeEventListener('keydown', onKey, true);
        resolve();
      }

      function onKey(ev) {
        if (ev.key === 'Enter' || ev.key === ' ') finish();
      }

      momentBox.addEventListener('pointerdown', finish);
      window.addEventListener('keydown', onKey, true);
      setTimeout(finish, ms || 1200);
      ding();
    });
  }

  /* 单次时机点击（T-10 建议口径）：提示后随机等待 → 出现「现在」→ 在窗口内按空格／点按。
     返回 true 表示命中。只用于第六日投篮与第三节的操作用，失败可继续。 */
  function timing(label, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      pushModal();
      var delay = opts.delay || 900;
      var win = opts.window || 320;
      var goAt = 0;
      var done = false;
      var timer = null;
      var closeTimer = null;

      timingBox.classList.remove('hidden', 'go');
      timingLabel.textContent = label || '';
      timingTip.textContent = '准备';

      function cleanup() {
        window.removeEventListener('keydown', onKey, true);
        timingBox.removeEventListener('pointerdown', onPress);
        if (timer) clearTimeout(timer);
        if (closeTimer) clearTimeout(closeTimer);
        timingBox.classList.add('hidden');
        timingBox.classList.remove('go');
        popModal();
      }

      function finish(good) {
        if (done) return;
        done = true;
        cleanup();
        resolve(!!good);
      }

      function onPress(ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        if (!goAt) { finish(false); return; }
        finish(Date.now() - goAt <= win);
      }

      function onKey(ev) {
        var k = ev.key.toLowerCase();
        if (k === ' ' || k === 'enter' || k === 'e') {
          ev.preventDefault();
          ev.stopPropagation();
          onPress();
        }
      }

      window.addEventListener('keydown', onKey, true);
      timingBox.addEventListener('pointerdown', onPress);

      timer = setTimeout(function () {
        goAt = Date.now();
        timingBox.classList.add('go');
        timingTip.textContent = '现在！';
        closeTimer = setTimeout(function () { finish(false); }, win + 260);
      }, delay);
    });
  }

  /* 转场三种：翻页 / 拉铃 / 章节遮幅（AD-83） */
  function fade(text, ms, kind) {
    return new Promise(function (resolve) {
      if (toastTimer) clearTimeout(toastTimer);
      toastBox.classList.add('hidden');
      failBox.classList.add('hidden');
      var mode = kind || 'page';
      fadeText.textContent = text || '';
      fadeBox.dataset.kind = mode;
      fadeBox.classList.remove('hidden', 'out', 'in');
      fadeBox.style.opacity = '';

      if (mode === 'bell') {
        bell();
        setTimeout(function () {
          fadeBox.classList.add('out');
          setTimeout(function () {
            fadeBox.classList.add('hidden');
            fadeBox.classList.remove('out');
            resolve();
          }, 220);
        }, ms || 620);
        return;
      }

      if (mode === 'chapter') {
        setTimeout(function () {
          fadeBox.classList.add('out');
          setTimeout(function () {
            fadeBox.classList.add('hidden');
            fadeBox.classList.remove('out');
            resolve();
          }, 400);
        }, ms || 620);
        return;
      }

      /* 翻页：整屏 4px 步进横移 + 220ms 淡入 */
      window.requestAnimationFrame(function () {
        fadeBox.classList.add('in');
        setTimeout(function () {
          fadeBox.classList.remove('in');
          fadeBox.classList.add('out');
          setTimeout(function () {
            fadeBox.classList.add('hidden');
            fadeBox.classList.remove('out');
            fadeBox.style.opacity = '';
            resolve();
          }, 240);
        }, ms || 620);
      });
    });
  }

  /* 钢镚以「角」为整数内部单位，显示成「X 元 X 角」（T-11 暂定口径） */
  function changeText(n) {
    var v = Math.max(0, Math.round(n));
    if (v < 10) return v + ' 角';
    var yuan = Math.floor(v / 10);
    var jiao = v % 10;
    return yuan + ' 元' + (jiao ? ' ' + jiao + ' 角' : '');
  }

  function sync() {
    el('wcoin').textContent = State.s.wallet.coin.toFixed(1);
    el('wchange').textContent = changeText(State.s.wallet.change);
  }

  function objective(text) {
    el('objective').textContent = text || '';
  }

  function day(text) {
    el('daylabel').textContent = text || '';
  }

  /* 「增补」开关：整体关掉第一日的可选节拍（STORY 2.1 硬约束 4） */
  function setOptional(on) {
    optionalOn = !!on;
    Stage.setOptionalEnabled(optionalOn);
    optToggle.textContent = optionalOn ? '增补 开' : '增补 关';
    optToggle.setAttribute('aria-pressed', optionalOn ? 'true' : 'false');
    optToggle.classList.toggle('off', !optionalOn);
  }

  function isOptionalOn() {
    return optionalOn;
  }

  optToggle.addEventListener('click', function (ev) {
    ev.stopPropagation();
    setOptional(!optionalOn);
  });

  setOptional(true);

  return {
    sync: sync,
    objective: objective,
    day: day,
    say: say,
    script: script,
    choose: choose,
    panel: panel,
    toast: toast,
    fade: fade,
    ding: ding,
    bell: bell,
    success: success,
    fail: fail,
    moment: moment,
    timing: timing,
    changeText: changeText,
    setOptional: setOptional,
    isOptionalOn: isOptionalOn
  };
})();
