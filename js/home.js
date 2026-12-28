/* 🦄 서연이 유니콘 공부 — 홈 & 스티커함 */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const AREA_META = {
    hangul: { name: '한글', badge: '가', emoji: '가' },
    math: { name: '숫자', badge: '123', emoji: '🔢' },
    english: { name: '영어', badge: 'ABC', emoji: '🔤' },
    logic: { name: '사고력', badge: '🧩', emoji: '🧩' }
  };

  function areaDesc(area, w) {
    if (area === 'hangul') return w.hangul.desc;
    if (area === 'math') return w.math.desc;
    if (area === 'english') return w.english.desc;
    return w.logic.desc;
  }

  function areaCardHTML(area, w) {
    const meta = AREA_META[area];
    const ms = App.missions(area);
    const prog = App.areaProgress(area);
    const mins = App.state.halfMode ? Math.max(3, Math.round(w.mins[area] / 2)) : w.mins[area];
    const list = ms.map(function (m) {
      const c = Math.min(App.count(area, m.key), m.goal);
      const done = c >= m.goal;
      return '<li class="' + (done ? 'done' : '') + '"><span class="m-ic">' + (done ? '✓' : '○') + '</span><span class="m-lb">' + App.esc(m.label) + '</span><b>' + c + '/' + m.goal + '</b></li>';
    }).join('');
    return '<button class="area-card ' + area + (prog.complete ? ' complete' : '') + '" data-area="' + area + '">' +
      '<div class="ac-top">' +
      '  <span class="ac-badge ' + area + '">' + meta.badge + '</span>' +
      '  <span class="ac-name">' + meta.name + '</span>' +
      '  <span class="ac-mins">⏱ ' + mins + '분</span>' +
      '</div>' +
      '<div class="ac-desc">' + App.esc(areaDesc(area, w)) + '</div>' +
      '<ul class="ac-missions">' + list + '</ul>' +
      '<div class="ac-foot">' +
      '  <div class="ac-progress"><i style="width:' + prog.pct + '%"></i></div>' +
      '  <span class="ac-go">' + (prog.complete ? '또 놀기 →' : '시작 →') + '</span>' +
      '</div>' +
      (prog.complete ? '<div class="stamp" aria-label="도장 완성"><span>참 잘했어요</span><em>도장!</em></div>' : '') +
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
    const w = App.weekData();
    const stamps = App.AREAS.filter(function (a) { return App.isAreaDone(a); }).length;
    const ts = todayStickerInfo();
    const nextN = st.week < 4 ? st.week + 1 : null;
    const nextW = nextN ? D.WEEKS[nextN] : null;

    root.innerHTML =
      '<section class="home" data-view="home">' +
      '  <div class="home-top">' +
      '    <div class="week-strip">' +
      '      <div class="week-chips" role="tablist" aria-label="주차 선택">' +
      [1, 2, 3, 4].map(function (n) {
        return '<button class="week-chip' + (n === st.week ? ' active' : '') + '" data-week="' + n + '" role="tab" aria-selected="' + (n === st.week) + '">' + n + '주차</button>';
      }).join('') +
      '      </div>' +
      '      <div class="week-title"><b>' + w.label + ' · ' + App.esc(w.title) + '</b> <span class="wt-tag">' + App.esc(w.tagline) + '</span></div>' +
      '    </div>' +
      '    <button id="halfToggle" class="half-toggle' + (st.halfMode ? ' on' : '') + '" role="switch" aria-checked="' + (st.halfMode ? 'true' : 'false') + '" aria-label="절반 모드 10분">' +
      '      <span class="ht-text"><b>🍃 절반 모드</b><small>' + (st.halfMode ? '켜짐 · 오늘은 10분만 가볍게!' : '지친 날 10분 코스') + '</small></span>' +
      '      <span class="ht-switch"><i></i></span>' +
      '    </button>' +
      '  </div>' +

      '  <div class="area-grid">' +
      App.AREAS.map(function (a) { return areaCardHTML(a, w); }).join('') +
      '  </div>' +

      '  <div class="home-bottom">' +
      '    <button class="today-sticker' + (ts ? ' unlocked' : '') + '" id="todayStickerCard">' +
      '      <div class="ts-left">' +
      '        <div class="ts-label">오늘의 유니콘 스티커</div>' +
      '        <div class="ts-name">' + (ts ? '🎉 ' + App.esc(ts.name) + ' 획득!' : '4칸 도장을 모두 채우면 열려요! <small>(' + stamps + '/4)</small>') + '</div>' +
      '        <div class="ts-sub">' + (ts ? '스티커함에서 확인해 봐 💜' : '스티커 <b>' + st.stickers.length + '</b> / 20 · 별 <b>' + st.stars + '</b>') + '</div>' +
      '      </div>' +
      '      <div class="ts-slot">' + (ts ? (ts.crown ? '<span class="ts-crown">👑</span>🦄' : ts.emoji) : '❔') + '</div>' +
      '    </button>' +
      '    <button class="next-week" id="nextWeekCard">' +
      (nextW
        ? '  <div class="nw-head">👀 다음 주차 미리 보기 <span>' + nextW.label + ' · ' + App.esc(nextW.title) + '</span></div>' +
          '  <ul class="nw-list">' + nextW.preview.slice(0, 2).map(function (p) { return '<li>' + App.esc(p) + '</li>'; }).join('') + '</ul>' +
          '  <div class="nw-more">미리 보기 →</div>'
        : '  <div class="nw-head">👑 마지막 주차예요! <span>4주차 · 첫 문장·복습</span></div>' +
          '  <ul class="nw-list"><li>' + (st.crownUnlocked ? '왕관 유니콘 스티커를 모았어요! 정말 대단해요 🎉' : '4주차에 4칸 도장을 모두 채우면 <b>왕관 유니콘 스티커</b>가 열려요!') + '</li></ul>' +
          '  <div class="nw-more">진도표 보기 →</div>') +
      '    </button>' +
      '  </div>' +
      '  <p class="ipad-tip">📲 아이패드 사파리에서 <b>공유 ⬆️ → 홈 화면에 추가</b>를 누르면 앱처럼 열려요!</p>' +
      '</section>';

    root.querySelectorAll('.week-chip[data-week]').forEach(function (b) {
      b.addEventListener('click', function () {
        const n = parseInt(b.getAttribute('data-week'), 10) || 1;
        if (n === App.state.week) return;
        App.sfx('tap');
        App.state.week = n;
        App.save();
        App.confetti(10, { emojis: ['✨', '💜'] });
        App.toast(n + '주차 진도표로 바꿨어!', '📅');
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
    document.getElementById('nextWeekCard').addEventListener('click', function () {
      App.sfx('tap');
      App.showPreviewModal(nextN || 4);
    });
  }

  function renderStickers(root) {
    App.ensureDay();
    const st = App.state;
    const have = {};
    st.stickers.forEach(function (s) { have[s.id] = s.date; });
    const crownHave = st.crownUnlocked;
    const crownDate = st.stickers.find(function (s) { return s.id === 'crown'; });
    const totalUnlocked = st.stickers.length;

    const slots = D.STICKERS.map(function (s, i) {
      const date = have[s.id];
      return '<div class="stk-slot' + (date ? ' unlocked' : ' locked') + '" data-sticker="' + s.id + '">' +
        '<div class="stk-emoji">' + (date ? s.emoji : '❔') + '</div>' +
        '<div class="stk-name">' + (date ? App.esc(s.name) : '???') + '</div>' +
        '<div class="stk-date">' + (date ? date.slice(5).replace('-', '.') : (i + 1) + '번 스티커') + '</div>' +
        '</div>';
    }).join('');

    root.innerHTML =
      '<section class="stickers" data-view="stickers">' +
      '  <div class="stk-head">' +
      '    <h2>🦄 내 스티커함</h2>' +
      '    <div class="stk-count">모은 스티커 <b id="stkCount">' + totalUnlocked + '</b> / 20</div>' +
      '  </div>' +
      '  <div class="crown-card' + (crownHave ? ' unlocked' : '') + '">' +
      '    <div class="cc-emoji">' + (crownHave ? '<span class="ts-crown">👑</span>🦄' : '🔒') + '</div>' +
      '    <div class="cc-text">' +
      '      <b>왕관 유니콘 스티커</b>' +
      '      <span>' + (crownHave ? '4주차 완주! ' + (crownDate ? crownDate.date.slice(5).replace('-', '.') : '') + ' 획득 👑' : '4주차에 4칸 도장을 모두 채우면 열려요!') + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="stk-grid">' + slots + '</div>' +
      '  <div class="stk-stats">' +
      '    <span>⭐ 총 별 <b>' + st.stars + '</b></span>' +
      '    <span>✨ 오늘 모은 별 <b>' + st.day.starsToday + '</b></span>' +
      '    <span>📅 스티커 모은 날 <b>' + st.daysDone.length + '일</b></span>' +
      '    <button class="parent-mini" id="stkParentBtn">👩‍👧 부모님</button>' +
      '  </div>' +
      '  <p class="ipad-tip">📲 아이패드 사파리에서 <b>공유 ⬆️ → 홈 화면에 추가</b>를 누르면 앱처럼 열려요!</p>' +
      '</section>';

    const pb = document.getElementById('stkParentBtn');
    if (pb) pb.addEventListener('click', function () { App.sfx('tap'); App.showParentModal(); });
  }

  Views.home = { render: renderHome };
  Views.stickers = { render: renderStickers };
})();
