/* 🦄 서연이 유니콘 공부 v2 — 홈: 유니콘 구름섬 퀘스트 맵 (LV.1~LV.4) & 스티커함 */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  /* 섬 좌표(%) — 가로: 지그재그로 오르내리는 길 / 세로: 위아래 지그재그 */
  const POS = {
    land: [
      { lv: 1, x: 14, y: 65 },
      { lv: 2, x: 38, y: 29 },
      { lv: 3, x: 62, y: 69 },
      { lv: 4, x: 86, y: 27 }
    ],
    port: [
      { lv: 1, x: 28, y: 80 },
      { lv: 2, x: 72, y: 56 },
      { lv: 3, x: 28, y: 34 },
      { lv: 4, x: 72, y: 13 }
    ]
  };

  function isPortrait() { return window.innerHeight > window.innerWidth; }

  /* 점들을 부드러운 곡선(베지어)으로 잇는 path */
  function smoothPath(P) {
    if (!P || P.length < 2) return '';
    let d = 'M ' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ', ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }

  function layoutMap() {
    const stage = document.getElementById('qmStage');
    const svg = document.getElementById('qmSvg');
    if (!stage || !svg) return;
    const r = stage.getBoundingClientRect();
    const W = Math.max(240, Math.round(r.width));
    const H = Math.max(200, Math.round(r.height));
    const portrait = isPortrait();
    const pos = portrait ? POS.port : POS.land;

    pos.forEach(function (p) {
      const el = stage.querySelector('.island[data-lv="' + p.lv + '"]');
      if (el) { el.style.setProperty('--x', p.x + '%'); el.style.setProperty('--y', p.y + '%'); }
    });

    const pts = pos.map(function (p) { return [p.x / 100 * W, p.y / 100 * H]; });
    const a = pts[0], b = pts[pts.length - 1];
    const lead = [a[0] - (portrait ? 70 : 150), a[1] + (portrait ? 46 : 64)];
    const tail = [b[0] + (portrait ? 70 : 150), b[1] - (portrait ? 46 : 56)];
    const d = smoothPath([lead].concat(pts, [tail]));

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.querySelectorAll('path').forEach(function (p) { p.setAttribute('d', d); });
    const grad = svg.querySelector('#qmRainbow');
    if (grad) {
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      grad.setAttribute('x1', 0); grad.setAttribute('y1', H);
      grad.setAttribute('x2', W); grad.setAttribute('y2', 0);
    }
  }

  function islandHTML(lv) {
    const meta = App.levelMeta(lv);
    const open = App.isLevelOpen(lv);
    const cleared = App.isLevelCleared(lv);
    const prog = App.levelProgress(lv);
    const current = open && App.state.lv === lv;
    const dots = [];
    for (let i = 0; i < prog.total; i++) dots.push('<i class="' + (i < prog.done ? 'on' : '') + '"></i>');
    return '<button class="island lv' + lv + (open ? ' open' : ' locked') + (cleared ? ' cleared' : '') + (current ? ' current' : '') + '" data-lv="' + lv + '" aria-label="LV.' + lv + (open ? '' : ' 잠김') + '">' +
      '<span class="isl-disc">' +
      '<span class="isl-ic">' + (open ? meta.icon : '🔒') + '</span>' +
      '<span class="isl-lv">LV.' + lv + '</span>' +
      (cleared ? '<span class="isl-flag" aria-hidden="true">🎉</span>' : '') +
      (current && !cleared ? '<span class="isl-uni" aria-hidden="true">🦄</span>' : '') +
      '</span>' +
      (open ? '<span class="isl-dots" aria-hidden="true">' + dots.join('') + '</span>' : '') +
      '</button>';
  }

  function renderHome(root) {
    App.ensureDay();
    const st = App.state;
    root.innerHTML =
      '<section class="qm" data-view="home">' +
      '  <div class="qm-head">' +
      '    <div class="qm-title"><span class="qm-uni" aria-hidden="true">🦄</span><b>유니콘 구름섬</b></div>' +
      '    <button id="halfToggle" class="half-toggle' + (st.halfMode ? ' on' : '') + '" role="switch" aria-checked="' + (st.halfMode ? 'true' : 'false') + '" aria-label="절반 모드 10분">' +
      '      <span class="ht-emoji" aria-hidden="true">🍃</span><span class="ht-label">10분</span>' +
      '      <span class="ht-switch" aria-hidden="true"><i></i></span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="qm-stage" id="qmStage">' +
      '    <svg class="qm-svg" id="qmSvg" aria-hidden="true">' +
      '      <defs>' +
      '        <linearGradient id="qmRainbow" x1="0" y1="1" x2="1" y2="0">' +
      '          <stop offset="0%" stop-color="#B794F6"/><stop offset="16%" stop-color="#F9A8D4"/>' +
      '          <stop offset="33%" stop-color="#93C5FD"/><stop offset="50%" stop-color="#FDE68A"/>' +
      '          <stop offset="66%" stop-color="#A7E8D2"/><stop offset="83%" stop-color="#F9A8D4"/>' +
      '          <stop offset="100%" stop-color="#B794F6"/>' +
      '        </linearGradient>' +
      '      </defs>' +
      '      <path class="road-glow" d=""/><path class="road-rainbow" d=""/><path class="road-cloud" d=""/>' +
      '    </svg>' +
      '    <span class="qm-cloud c1" aria-hidden="true">☁️</span>' +
      '    <span class="qm-cloud c2" aria-hidden="true">☁️</span>' +
      '    <span class="qm-cloud c3" aria-hidden="true">☁️</span>' +
      '    <span class="qm-cloud c4" aria-hidden="true">☁️</span>' +
      '    <span class="qm-spark s1" aria-hidden="true">✨</span>' +
      '    <span class="qm-spark s2" aria-hidden="true">✨</span>' +
      '    <span class="qm-spark s3" aria-hidden="true">⭐</span>' +
      '    <span class="qm-spark s4" aria-hidden="true">✨</span>' +
      [1, 2, 3, 4].map(islandHTML).join('') +
      '  </div>' +
      '</section>';

    layoutMap();

    root.querySelectorAll('.island').forEach(function (b) {
      b.addEventListener('click', function () {
        const lv = parseInt(b.getAttribute('data-lv'), 10) || 1;
        App.ensureAudio();
        if (!App.isLevelOpen(lv)) {
          App.sfx('wrong');
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          App.toast('LV.' + (lv - 1) + '를 깨면 열려요!', '🔒');
          return;
        }
        App.sfx('tap');
        App.playLevel(lv);
      });
    });

    const ht = document.getElementById('halfToggle');
    if (ht) ht.addEventListener('click', function () { App.setHalfMode(!App.state.halfMode); });
  }

  /* ================= 스티커함 ================= */
  function renderStickers(root) {
    App.ensureDay();
    const st = App.state;
    const have = {};
    st.stickers.forEach(function (s) { have[s.id] = s.date; });
    const crownHave = st.crownUnlocked;
    const crownDone = [1, 2, 3, 4].filter(function (n) { return !!st.cleared[n]; }).length;
    const totalUnlocked = st.stickers.length;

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
      '  <div class="crown-card' + (crownHave ? ' unlocked' : '') + '" aria-label="왕관 유니콘 스티커 (LV.4 완주)">' +
      '    <span class="cc-emoji">' + (crownHave ? '<span class="ts-crown">👑</span>🦄' : '👑') + '</span>' +
      '    <span class="cc-dots">' + crownDots + '</span>' +
      '    <span class="cc-week">LV.4</span>' +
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

  Views.home = { render: renderHome, relayout: layoutMap };
  Views.stickers = { render: renderStickers };
})();
