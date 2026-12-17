'use strict';

/* 第一章灰盒 · 启动与存档
   存档：每个故事日开头自动存一次，浏览器 localStorage；无后端。 */

var Game = (function () {
  var SAVE_KEY = 'perfect_life.graybox.v1';

  var titleEl = document.getElementById('title');
  var btnStart = document.getElementById('btn-start');
  var btnContinue = document.getElementById('btn-continue');

  var Save = {
    write: function (snapshot) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, day: 1, at: Date.now(), state: snapshot }));
      } catch (e) {
        /* 本地存储不可用时静默降级，游戏照常可玩 */
      }
    },
    read: function () {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        var data = JSON.parse(raw);
        return data && data.v === 1 ? data : null;
      } catch (e) {
        return null;
      }
    }
  };

  function refreshContinue() {
    var save = Save.read();
    btnContinue.disabled = !save;
    btnContinue.textContent = save ? '继续（第一日 · 日初存档）' : '继续（无存档）';
  }

  function hideTitle() {
    titleEl.classList.add('gone');
    setTimeout(function () { titleEl.classList.add('hidden'); }, 320);
  }

  function showTitle() {
    titleEl.classList.remove('hidden');
    window.requestAnimationFrame(function () { titleEl.classList.remove('gone'); });
    refreshContinue();
  }

  async function beginDay() {
    try {
      await Day.play();
    } catch (err) {
      if (window.console) console.error(err);
    }
  }

  btnStart.addEventListener('click', function () {
    State.reset();
    Save.write(State.snapshot());
    hideTitle();
    beginDay();
  });

  btnContinue.addEventListener('click', function () {
    var save = Save.read();
    if (!save) return;
    State.restore(save.state);
    hideTitle();
    beginDay();
  });

  document.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'touch') document.body.classList.add('touch');
  }, { passive: true });

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    document.body.classList.add('touch');
  }

  /* 像素素材：标题图与常驻界面小图标（一次性绘制，不占运行时开销） */
  (function initPixelArt() {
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

  UI.sync();
  refreshContinue();

  return {
    restartDay: function () {
      State.reset();
      beginDay();
    },
    backToTitle: function () {
      showTitle();
    },
    save: Save
  };
})();
