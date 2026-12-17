'use strict';

/* 第一章灰盒 · 界面层：对话框、选项、系统面板、钱包、提示、转场、提示音 */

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

  var modalCount = 0;
  var typer = null;
  var typing = false;
  var toastTimer = null;

  var audioCtx = null;

  /* 胸像：说话人 → 像素角色 key，表情按台词 mood 字段（默认平静） */
  var NAME2KEY = {
    '方洛': 'fangluo', '张伟': 'zhangwei', '楚涵雅': 'chuhanya', '苏小晴': 'suxiaoqing',
    '爸爸': 'baba', '妈妈': 'mama', '王建国': 'wang', '老大爷': 'laodaye',
    '黑壮男生': 'classmate'
  };

  var faceCv = null;
  var faceCtx = null;

  function setFace(who, mood) {
    if (!faceCv) {
      faceCv = document.getElementById('dface');
      faceCtx = faceCv.getContext('2d');
    }
    var key = NAME2KEY[who];
    faceCtx.clearRect(0, 0, 64, 64);
    if (!key) return;
    faceCtx.drawImage(PIX.bust(key, mood || 'calm'), 0, 0);
  }

  function ding() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      var t0 = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1320, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.11, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    } catch (e) {
      /* 灰度阶段没有音频也照常走 */
    }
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
      pushModal();
      var kind = kindOf(line);
      dlg.dataset.kind = kind;
      dlg.classList.remove('hidden');
      speaker.textContent = kind === 'inner' ? '心声' : (line.who || '');
      setFace(line.who, line.mood);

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
        window.removeEventListener('keydown', onKey, true);
        document.removeEventListener('pointerdown', onDown, true);
        dlg.classList.add('hidden');
        popModal();
      }

      function advance() {
        if (typing) {
          finishTyping();
          return;
        }
        cleanup();
        resolve();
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
        if (ev.target.closest && ev.target.closest('#choices, #panel, #title, #panel-actions')) return;
        ev.preventDefault();
        ev.stopPropagation();
        advance();
      }

      window.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onDown, true);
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

  function choose(prompt, options) {
    return new Promise(function (resolve) {
      pushModal();
      paintLine({ nar: prompt });
      choicesBox.innerHTML = '';
      choicesBox.classList.remove('hidden');

      options.forEach(function (opt, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice';

        var num = document.createElement('span');
        num.className = 'num';
        num.textContent = String(idx + 1);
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

        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          pick(idx);
        });
        choicesBox.appendChild(btn);
      });

      function onKey(ev) {
        if (/^[1-9]$/.test(ev.key)) {
          var idx = parseInt(ev.key, 10) - 1;
          if (idx < options.length) {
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
      panelActions.innerHTML = '';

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

      function onKey(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          close(actions[actions.length - 1].value);
        }
      }

      function close(value) {
        window.removeEventListener('keydown', onKey, true);
        panelBox.classList.add('hidden');
        popModal();
        resolve(value);
      }

      window.addEventListener('keydown', onKey, true);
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

  function fade(text, ms) {
    return new Promise(function (resolve) {
      if (toastTimer) clearTimeout(toastTimer);
      toastBox.classList.add('hidden');
      fadeText.textContent = text || '';
      fadeBox.classList.remove('hidden', 'out');
      setTimeout(function () {
        fadeBox.classList.add('out');
        setTimeout(function () {
          fadeBox.classList.add('hidden');
          fadeBox.classList.remove('out');
          resolve();
        }, 240);
      }, ms || 620);
    });
  }

  function sync() {
    el('wcoin').textContent = '硬币 ' + State.s.wallet.coin.toFixed(1);
    el('wchange').textContent = '钢镚 ' + State.s.wallet.change + ' 角';
  }

  function objective(text) {
    el('objective').textContent = text || '';
  }

  function day(text) {
    el('daylabel').textContent = text || '';
  }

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
    ding: ding
  };
})();
