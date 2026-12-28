/* 🦄 서연이 유니콘 공부 — 홈 & 스티커함 (초직관 UI: 큰 아이콘 · 동그라미 · 1단어) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const AREA_META = {
    hangul: { name: '한글', badge: '가' },
    math: { name: '숫자', badge: '123' },
    english: { name: '영어', badge: 'ABC' },
    logic: { name: '사고력', badge: '🧩' }
  };

  function areaCardHTML(area, w) {
    const meta = AREA_META[area];
    const ms = App.missions(area);
    const prog = App.areaProgress(area);
    const dots = ms.map(function (m) {
      const c = Math.min(App.count(area, m.key), m.goal);
      const done = c >= m.goal;
      return '<span class="adot' + (done ? ' done' : '') + '" data-mkey="' + m.key + '" data-count="' + c + '" data-goal="' + m.goal + '" aria-label="' + App.esc(m.label) + ' ' + c + '/' + m.goal + '"></span>';
    }).join('');
    return '<button class="area-card ' + area + (prog.complete ? ' complete' : '') + '" data-area="' + area + '" aria-label="' + meta.name + ' 놀이 시작">' +
      '<span class="ac-badge ' + area + '">' + meta.badge + '</span>' +
      '<span class="ac-name">' + meta.name + '</span>' +
      '<span class="ac-dots" aria-hidden="true">' + dots + '</span>' +
      '<span class="ac-start">시작 <i>▶</i></span>' +
      (prog.complete ? '<span class="ac-done" aria-hidden="true">⭐</span>' : '') +
      '</button>';
  }

  function todayStickerInfo() {
    const id = App.state.day.stickerId;
    if (!id) return null;
    if (id === 'crown') return { emoji: '🦄', crown: true, name: D.CROWN_STICKER.name };
    if (id === 'bonus') return { emoji: '🌟', name: '보너스 별 +3' };
    return D.STICKERS.find(function (s) { return s.id === id; }) || null;
  }

  function renderHome(root) {
    App.ensureDay();
    const st = App.state;
    const ts = todayStickerInfo();
    const areaDone = {};
    App.AREAS.forEach(function (a) { areaDone[a] = App.isAreaDone(a); });

    root.innerHTML =
      '<section class="home" data-view="home">' +
      '  <div class="home-top">' +
      '    <div class="week-chips" role="tablist" aria-label="주차">' +
      [1, 2, 3, 4].map(function (n) {
        return '<button class="week-chip' + (n === st.week ? ' active' : '') + '" data-week="' + n + '" role="tab" aria-selected="' + (n === st.week) + '" aria-label="' + n + '주차">' + n + '주</button>';
      }).join('') +
      '    </div>' +
      '    <button id="halfToggle" class="half-toggle' + (st.halfMode ? ' on' : '') + '" role="switch" aria-checked="' + (st.halfMode ? 'true' : 'false') + '" aria-label="절반 모드 10분">' +
      '      <span class="ht-emoji">🍃</span><span class="ht-label">10분</span>' +
      '      <span class="ht-switch"><i></i></span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="area-grid">' +
      App.AREAS.map(function (a) { return areaCardHTML(a, App.weekData()); }).join('') +
      '  </div>' +
      '  <button class="today-sticker' + (ts ? ' unlocked' : '') + '" id="todayStickerCard" aria-label="오늘의 유니콘 스티커">' +
      '    <span class="ts-slot">' + (ts ? (ts.crown ? '<span class="ts-crown">👑</span>🦄' : ts.emoji) : '?') + '</span>' +
      '    <span class="ts-dots" aria-hidden="true">' +
      App.AREAS.map(function (a) {
        return '<span class="tsdot' + (areaDone[a] ? ' done ' + a : '') + '" data-area="' + a + '"><i>' + AREA_META[a].badge + '</i></span>';
      }).join('') +
      '    </span>' +
      '  </button>' +
      '</section>';

    root.querySelectorAll('.week-chip[data-week]').forEach(function (b) {
      b.addEventListener('click', function () {
        const n = parseInt(b.getAttribute('data-week'), 10) || 1;
        if (n === App.state.week) return;
        App.sfx('tap');
        App.state.week = n;
        App.save();
        App.confetti(10, { emojis: ['✨', '💜'] });
        App.toast(n + '주차!', '📅');
        App.render();
      });
    });

    const ht = document.getElementById('halfToggle');
    ht.addEventListener('click', function () {
      App.setHalfMode(!App.state.halfMode);
    });
    root.querySelectorAll('.area-card').forEach(function (c) {
      c.addEventListener('click', function () {
        App.sfx('tap');
        App.go(c.getAttribute('data-area'));
      });
    });
    document.getElementById('todayStickerCard').addEventListener('click', function () {
      App.sfx('tap');
      App.go('stickers');
    });
  }

  function renderStickers(root) {
    App.ensureDay();
    const st = App.state;
    const have = {};
    st.stickers.forEach(function (s) { have[s.id] = s.date; });
    const crownHave = st.crownUnlocked;
    const week4 = st.day.stamped && st.day.stamped['4'] ? st.day.stamped['4'] : {};
    const crownDone = crownHave ? 4 : App.AREAS.filter(function (a) { return !!week4[a]; }).length;
    const totalUnlocked = st.stickers.length;
    const pairsFound = 0;

    const crownDots = [0, 1, 2, 3].map(function (i) {
      return '<span class="adot' + (i < crownDone ? ' done' : '') + '"></span>';
    }).join('');

    const slots = D.STICKERS.map(function (s) {
      const date = have[s.id];
      return '<div class="stk-slot' + (date ? ' unlocked' : ' locked') + '" data-sticker="' + s.id + '">' +
        '<div class="stk-emoji">' + (date ? s.emoji : '?') + '</div>' +
        (date ? '<div class="stk-name">' + App.esc(s.name) + '</div><div class="stk-date">' + date.slice(5).replace('-', '.') + '</div>' : '') +
        '</div>';
    }).join('');

    root.innerHTML =
      '<section class="stickers" data-view="stickers">' +
      '  <div class="stk-head">' +
      '    <h2>🦄 스티커</h2>' +
      '    <div class="stk-count">⭐ <b id="stkCount">' + totalUnlocked + '</b> / 20</div>' +
      '  </div>' +
      '  <div class="crown-card' + (crownHave ? ' unlocked' : '') + '" aria-label="왕관 유니콘 스티커 (4주차 4칸 도장)">' +
      '    <span class="cc-emoji">' + (crownHave ? '<span class="ts-crown">👑</span>🦄' : '👑') + '</span>' +
      '    <span class="cc-dots">' + crownDots + '</span>' +
      '    <span class="cc-week">4주</span>' +
      '  </div>' +
      '  <div class="stk-grid">' + slots + '</div>' +
      '  <div class="stk-stats">' +
      '    <span title="총 별">⭐ <b>' + st.stars + '</b></span>' +
      '    <span title="스티커 모은 날">📅 <b>' + st.daysDone.length + '</b></span>' +
      '    <button class="parent-mini" id="stkParentBtn" aria-label="부모님 메뉴">👩‍👧 부모님</button>' +
      '  </div>' +
      '</section>';

    const pb = document.getElementById('stkParentBtn');
    if (pb) pb.addEventListener('click', function () { App.sfx('tap'); App.showParentModal(); });
  }

  Views.home = { render: renderHome };
  Views.stickers = { render: renderStickers };
})();
