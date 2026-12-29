/* 🦄 서연이 유니콘 공부 v2 — 숫자 놀이 (넘버블럭스 블럭 · 더하기·빼기 · 순서 · 2씩 · 도형 + 자동 다음!) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUBS = {
    blocks: { ic: '🧱', l: '블럭' }, add: { ic: '➕', l: '더하기' }, sub: { ic: '➖', l: '빼기' },
    order: { ic: '🔢', l: '순서' }, skip: { ic: '🐰', l: '2씩' }, shapes: { ic: '🟦', l: '도형' }
  };
  const FOCUS = { 1: 11, 2: 14, 3: 17, 4: 14 };
  const BLOCK_COLOR = { R: '#F87171', O: '#FB923C', Y: '#FBBF24', G: '#34D399', S: '#60A5FA', P: '#F472B6', V: '#A78BFA' };
  const BOARD_SHORT = { house: '집', rocket: '로켓' };
  const AUTO_MS = 1300;
  const QUEST_MS = 1250;
  const AUTO_SPEAK_MS = 260;

  const M = {
    sub: 'blocks', week: null,
    num: null,
    q: null, qKind: null, qSolved: false, qWrong: [], qPlayed: 0,
    order: null, orderPlaced: 0, orderWrong: [],
    skipRound: 0, skipPlaced: 0,
    boardIdx: 0, color: null, filled: {},
    _readT: null, _autoT: null
  };
  let speakT = null, introSub = null;

  function md() { return App.levelData().math; }
  function numColor(n) { return D.NUM_COLORS[n] || D.NUM_COLORS[10]; }
  function blockEl(color, extra) {
    return '<span class="blk' + (extra ? ' ' + extra : '') + '" style="--c:' + color + '"></span>';
  }
  function bump(el) {
    if (!el) return;
    el.classList.remove('bumped');
    void el.offsetWidth;
    el.classList.add('bumped');
  }
  function alive() { return App.tab === 'math' && !!document.getElementById('mathBody'); }
  function stopSpeakT() { clearTimeout(speakT); speakT = null; }
  /* 새 문제가 뜨면 잠깐 뒤 소리를 자동으로 들려줘요 */
  function autoSpeak(sub, texts, lang) {
    stopSpeakT();
    speakT = setTimeout(function () {
      speakT = null;
      if (!alive() || M.sub !== sub) return;
      if (Array.isArray(texts)) App.speakSeq(texts, lang || 'ko-KR');
      else App.speak(texts, lang || 'ko-KR', { rate: 0.8 });
    }, AUTO_SPEAK_MS);
  }

  function applyPending() {
    const p = App.pendingFor('math');
    if (!p) return;
    App.consumePending();
    if (p.sub) M.sub = p.sub;
    if (p.sub === 'blocks' && p.item) {
      const n = parseInt(p.item, 10);
      if (!isNaN(n) && md().nums.indexOf(n) !== -1) M.num = n;
    }
  }

  function render(root) {
    if (M.week !== App.state.lv) {
      M.week = App.state.lv;
      M.sub = 'blocks'; M.num = FOCUS[M.week] || 1;
      M.q = null; M.qSolved = false; M.qWrong = [];
      M.order = null; M.orderPlaced = 0; M.orderWrong = [];
      M.skipRound = 0; M.skipPlaced = 0;
      M.boardIdx = 0; M.color = null; M.filled = {};
    }
    applyPending();
    if (M.week !== App.state.lv) { M.week = App.state.lv; }
    const w = App.levelData();
    const acts = w.math.activities.slice();
    if (acts.indexOf(M.sub) === -1) M.sub = 'blocks';
    root.innerHTML =
      '<section class="area-view area-math" data-area="math">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge math-badge">123</span>' +
      '      <h2>숫자</h2>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="math">' + App.chipsHTML('math') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      acts.map(function (k) {
        const s = SUBS[k] || { ic: '✨', l: k };
        return '<button class="sub-tab' + (M.sub === k ? ' active' : '') + '" data-sub="' + k + '" role="tab" aria-selected="' + (M.sub === k) + '"><span class="st-ic">' + s.ic + '</span>' + s.l + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="area-body" id="mathBody"></div>' +
      '</section>';

    root.querySelectorAll('.sub-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        if (M.sub === b.getAttribute('data-sub')) return;
        App.sfx('tap');
        M.sub = b.getAttribute('data-sub');
        root.querySelectorAll('.sub-tab').forEach(function (x) {
          x.classList.toggle('active', x === b);
          x.setAttribute('aria-selected', x === b ? 'true' : 'false');
        });
        renderSub();
      });
    });
    renderSub();
  }

  function renderSub() {
    if (M._readT) { clearTimeout(M._readT); M._readT = null; }
    if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
    stopSpeakT();
    /* 끝난 문제·판으로 다시 들어오면 새 문제·다음 판으로 (자동 넘김 중에 나갔던 경우) */
    if (M.sub === 'add' || M.sub === 'sub') { if (M.qSolved) newQuestion(M.sub); }
    if (M.sub === 'order' && M.order && M.orderPlaced >= 5) newOrderPuzzle();
    if (M.sub === 'skip' && M.skipPlaced >= 10) { M.skipRound = M.skipRound === 0 ? 1 : 0; M.skipPlaced = 0; }
    if (M.sub === 'shapes' && M._shapesAwarded) {
      const bds = (md().shapesBoards && md().shapesBoards.length) ? md().shapesBoards : ['house'];
      M.boardIdx = (M.boardIdx + 1) % bds.length; M.filled = {}; M._shapesAwarded = false; M.color = null;
    }
    introSub = M.sub;
    const body = document.getElementById('mathBody');
    if (!body) return;
    body.className = 'area-body sub-' + M.sub;
    if (M.sub === 'blocks') renderBlocks(body);
    else if (M.sub === 'add') renderCalc(body, 'add');
    else if (M.sub === 'sub') renderCalc(body, 'sub');
    else if (M.sub === 'order') renderOrder(body);
    else if (M.sub === 'skip') renderSkip(body);
    else if (M.sub === 'shapes') renderShapes(body);
  }

  /* ================= 블럭 (넘버블럭스) ================= */
  function renderBlocks(body) {
    const m = md();
    const nums = m.nums;
    if (nums.indexOf(M.num) === -1) M.num = FOCUS[M.week] || nums[0];
    const n = M.num;
    const done = App.doneList('math', 'blocks');

    let stageHTML = '';
    if (n <= 10) {
      let blocks = '';
      for (let i = 0; i < n; i++) blocks += blockEl(numColor(n));
      stageHTML = '<div class="tower single" data-kind="single" data-count="' + n + '">' + blocks + '</div>';
    } else {
      const ones = n - 10;
      let pillar = '';
      for (let i = 0; i < 10; i++) pillar += blockEl(D.PILLAR_COLOR);
      let oneBlocks = '';
      for (let i = 0; i < ones; i++) oneBlocks += blockEl(numColor(ones));
      stageHTML =
        '<div class="pillar-wrap">' +
        '  <div class="tower pillar" data-kind="pillar" data-count="10">' + pillar + '</div>' +
        '  <span class="plus-mini">+</span>' +
        '  <div class="tower ones" data-kind="ones" data-count="' + ones + '">' + oneBlocks + '</div>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="blocks-wrap">' +
      '  <aside class="panel num-list-panel' + (nums.length > 13 ? ' dense' : '') + '">' +
      '    <div class="num-chips">' +
      nums.map(function (x) {
        return '<button class="num-chip' + (x === n ? ' active' : '') + (done.indexOf(String(x)) !== -1 ? ' done' : '') + '" data-n="' + x + '" style="--c:' + numColor(x > 10 ? x - 10 : x) + '" aria-label="' + x + '">' + x + '</button>';
      }).join('') +
      '    </div>' +
      '  </aside>' +
      '  <div class="panel blocks-stage-panel">' +
      '    <div class="blocks-head">' +
      '      <span class="bn-big" id="bnBig">' + n + '</span>' +
      '      <span class="bn-eq" id="bnEq">' + (n > 10 ? '10 + ' + (n - 10) : '') + '</span>' +
      '    </div>' +
      '    <div class="blocks-stage" id="blocksStage">' + stageHTML + '</div>' +
      '    <div class="blocks-actions">' +
      '      <button class="btn soft round mini" id="blockPrev" aria-label="이전 숫자">◀</button>' +
      '      <button class="replay-btn compact" id="blockSpeak" aria-label="다시 듣기"><span class="rp-ic">🔊</span> 다시 듣기</button>' +
      '      <button class="btn primary big done-btn" id="blockDone"><span>✓</span> 따라했어요</button>' +
      '      <button class="btn soft round mini" id="blockNext" aria-label="다음 숫자">▶</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    /* ① 숫자 소리를 자동으로 먼저 들려줘요 */
    autoSpeak('blocks', App.NUM_NATIVE[n], 'ko-KR');

    function goNum(x) {
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      M.num = x;
      if (alive() && M.sub === 'blocks') renderBlocks(body);
    }

    body.querySelectorAll('.num-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        const x = parseInt(c.getAttribute('data-n'), 10) || 1;
        App.sfx('tap');
        goNum(x);
      });
    });

    function lightBlocks() {
      const blks = Array.prototype.slice.call(body.querySelectorAll('.blocks-stage .blk'));
      blks.forEach(function (b, i) {
        b.classList.remove('lit');
        setTimeout(function () { b.classList.add('lit'); }, 120 + i * 70);
        setTimeout(function () { b.classList.remove('lit'); }, 120 + i * 70 + 520);
      });
    }
    const speakBtn = document.getElementById('blockSpeak');
    speakBtn.addEventListener('click', function () {
      bump(speakBtn);
      stopSpeakT();
      App.speak(App.NUM_NATIVE[n], 'ko-KR', { rate: 0.72 });
      lightBlocks();
    });
    const blockDone = document.getElementById('blockDone');
    blockDone.addEventListener('click', function () {
      bump(blockDone);
      stopSpeakT();
      App.speak(App.NUM_NATIVE[n], 'ko-KR', { rate: 0.72 });
      lightBlocks();
      const res = App.award('math', 'blocks', String(n));
      const chip = body.querySelector('.num-chip[data-n="' + n + '"]');
      if (chip) chip.classList.add('done');
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '🧱'] });
      App.praise();
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      if (App.journey(res, QUEST_MS)) return;
      M._autoT = setTimeout(function () {
        if (!alive() || M.sub !== 'blocks') return;
        const i = nums.indexOf(M.num);
        M.num = nums[(i + 1) % nums.length];
        renderBlocks(body);
      }, AUTO_MS);
    });
    const prevBtn = document.getElementById('blockPrev');
    prevBtn.addEventListener('click', function () {
      App.sfx('tap');
      const i = nums.indexOf(M.num);
      goNum(nums[(i - 1 + nums.length) % nums.length]);
    });
    const nextBtn = document.getElementById('blockNext');
    nextBtn.addEventListener('click', function () {
      App.sfx('tap');
      const i = nums.indexOf(M.num);
      goNum(nums[(i + 1) % nums.length]);
    });
  }

  /* ================= 더하기 / 빼기 ================= */
  function makeChoices(answer, min, max) {
    const set = [answer];
    const cands = App.shuffle([answer - 1, answer + 1, answer - 2, answer + 2, answer + 3, answer - 3]);
    for (let i = 0; i < cands.length && set.length < 4; i++) {
      const v = cands[i];
      if (v >= min && v <= max && set.indexOf(v) === -1) set.push(v);
    }
    let v = min;
    while (set.length < 4 && v <= max) { if (set.indexOf(v) === -1) set.push(v); v++; }
    return App.shuffle(set);
  }

  function newQuestion(kind) {
    const m = md();
    const done = App.doneList('math', kind);
    if (kind === 'add') {
      const limit = m.addLimit || 5;
      let a = 1, b = 1, id = '', tries = 0;
      do {
        a = App.randInt(1, limit - 1);
        b = App.randInt(1, limit - a);
        id = a + '+' + b;
        tries++;
      } while (done.indexOf(id) !== -1 && tries < 60);
      M.q = { a: a, b: b, ans: a + b, id: id, limit: limit };
    } else {
      const limit = m.subLimit || 10;
      let t = 3, b = 1, id = '', tries = 0;
      do {
        t = App.randInt(3, limit);
        b = App.randInt(1, t - 1);
        id = t + '-' + b;
        tries++;
      } while (done.indexOf(id) !== -1 && tries < 60);
      M.q = { t: t, b: b, ans: t - b, id: id, limit: limit };
    }
    M.qKind = kind;
    M.qSolved = false;
    M.qWrong = [];
    M.qPlayed = (M.qPlayed || 0) + 1;
  }

  function renderCalc(body, kind) {
    if (!M.q || M.qKind !== kind) newQuestion(kind);
    const q = M.q;
    const solved = M.qSolved;

    let eqHTML, stageHTML;
    if (kind === 'add') {
      eqHTML = '<span class="eq-n" style="color:#F97316">' + q.a + '</span><span class="eq-op">+</span>' +
        '<span class="eq-n" style="color:#38BDF8">' + q.b + '</span><span class="eq-op">=</span>' +
        '<span class="eq-q" id="eqQ">' + (solved ? q.ans : '?') + '</span>';
      let ta = '', tb = '';
      for (let i = 0; i < q.a; i++) ta += blockEl(numColor(q.a));
      for (let i = 0; i < q.b; i++) tb += blockEl(numColor(q.b));
      stageHTML =
        '<div class="calc-group group-a"><div class="tower" data-count="' + q.a + '">' + ta + '</div><div class="g-label">' + q.a + '</div></div>' +
        '<div class="calc-op-big">+</div>' +
        '<div class="calc-group group-b' + (solved ? ' merged' : '') + '"><div class="tower" data-count="' + q.b + '">' + tb + '</div><div class="g-label">' + q.b + '</div></div>' +
        '<div class="calc-eqsign' + (solved ? ' show' : '') + '">=</div>' +
        '<div class="calc-result' + (solved ? ' show' : '') + '" id="calcResult">' + (solved ? q.ans : '') + '</div>';
    } else {
      eqHTML = '<span class="eq-n" style="color:#8B5CF6">' + q.t + '</span><span class="eq-op">−</span>' +
        '<span class="eq-n" style="color:#F472B6">' + q.b + '</span><span class="eq-op">=</span>' +
        '<span class="eq-q" id="eqQ">' + (solved ? q.ans : '?') + '</span>';
      let tb = '';
      for (let i = 0; i < q.t; i++) {
        const leaving = i >= q.t - q.b;
        tb += blockEl(numColor(q.t), (leaving ? 'leaving' : '') + (solved && leaving ? ' gone' : ''));
      }
      stageHTML =
        '<div class="calc-group sub-group"><div class="tower" data-count="' + (solved ? q.ans : q.t) + '">' + tb + '</div><div class="g-label">' + (solved ? q.ans : q.t) + '</div></div>' +
        '<div class="calc-eqsign' + (solved ? ' show' : '') + '">=</div>' +
        '<div class="calc-result' + (solved ? ' show' : '') + '" id="calcResult">' + (solved ? q.ans : '') + '</div>';
    }

    const choices = makeChoices(q.ans, 1, q.limit);
    body.innerHTML =
      '<div class="panel calc-panel">' +
      '  <div class="calc-top">' +
      '    <div class="calc-eq" id="calcEq">' + eqHTML + '</div>' +
      '    <button class="replay-btn compact" id="calcHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span> 다시 듣기</button>' +
      '  </div>' +
      '  <div class="calc-stage' + (solved ? ' solved' : '') + '">' + stageHTML + '</div>' +
      '  <div class="calc-choices">' +
      choices.map(function (v) {
        return '<button class="ans-btn' + (solved && v === q.ans ? ' correct' : '') + (M.qWrong.indexOf(v) !== -1 ? ' wrong' : '') + '" data-ans="' + v + '"' + (v === q.ans ? ' data-correct="1"' : '') + (solved ? ' disabled' : '') + '>' + v + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="calc-foot">' +
      '    <span class="done-emoji' + (solved ? ' show' : '') + '" id="calcDone" aria-hidden="true">🎉</span>' +
      '    <button class="btn soft round mini" id="calcSkip" aria-label="다른 문제">🔄</button>' +
      '    <button class="btn soft round mini" id="calcNext" aria-label="다음 문제">▶</button>' +
      '  </div>' +
      '</div>';

    function sayQuestion() {
      if (kind === 'add') App.speakSeq([App.NUM_SINO[q.a], '더하기', App.NUM_SINO[q.b], '몇일까?'], 'ko-KR');
      else App.speakSeq([App.NUM_SINO[q.t], '빼기', App.NUM_SINO[q.b], '몇일까?'], 'ko-KR');
    }
    function nextQuestion() {
      if (M._readT) { clearTimeout(M._readT); M._readT = null; }
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      stopSpeakT();
      newQuestion(kind);
      if (alive() && M.sub === kind) renderCalc(body, kind);
    }
    const hear = document.getElementById('calcHear');
    hear.addEventListener('click', function () { bump(hear); sayQuestion(); });

    body.querySelectorAll('.ans-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (M.qSolved) return;
        const v = parseInt(btn.getAttribute('data-ans'), 10);
        if (v === q.ans) {
          M.qSolved = true;
          if (M._readT) { clearTimeout(M._readT); M._readT = null; }
          App.sfx('pop');
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔢'] });
          App.speak(App.NUM_SINO[q.ans], 'ko-KR', { rate: 0.82 });
          const res = App.award('math', kind, q.id);
          App.praise();
          renderCalc(body, kind);
          if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
          if (App.journey(res, QUEST_MS + 100)) return;
          M._autoT = setTimeout(function () {
            if (!alive() || M.sub !== kind) return;
            newQuestion(kind);
            renderCalc(body, kind);
          }, AUTO_MS + 250);
        } else {
          M.qWrong.push(v);
          App.sfx('wrong');
          btn.classList.add('wrong');
          bump(btn);
        }
      });
    });
    const next = document.getElementById('calcNext');
    next.addEventListener('click', function () { App.sfx('tap'); nextQuestion(); });
    const skipBtn = document.getElementById('calcSkip');
    skipBtn.addEventListener('click', function () { App.sfx('tap'); nextQuestion(); });
    if (!solved) {
      const t = setTimeout(function () {
        if (alive() && M.sub === kind && M.week === App.state.lv && !M.qSolved && document.getElementById('calcEq')) sayQuestion();
      }, 260);
      M._readT = t;
    }
  }

  /* ================= 순서 맞추기 (3주차) ================= */
  function newOrderPuzzle() {
    const m = md();
    const range = m.orderRange || [1, 20];
    const done = App.doneList('math', 'order');
    let nums = [], id = '', tries = 0;
    do {
      const set = [];
      while (set.length < 5) {
        const v = App.randInt(range[0], range[1]);
        if (set.indexOf(v) === -1) set.push(v);
      }
      nums = set.sort(function (a, b) { return a - b; });
      id = nums.join(',');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 40);
    M.order = { nums: nums, id: id };
    M.orderPlaced = 0;
    M.orderWrong = [];
  }

  function renderOrder(body) {
    if (!M.order) newOrderPuzzle();
    const o = M.order;
    const placed = M.orderPlaced;
    const pool = App.seededShuffle(o.nums, App.hashStr(o.id));
    const doneAll = placed >= 5;
    body.innerHTML =
      '<div class="panel order-panel">' +
      '  <div class="order-slots">' +
      o.nums.map(function (v, i) {
        return '<div class="order-slot' + (i < placed ? ' filled' : '') + '" data-slot="' + i + '">' + (i < placed ? v : '<span>' + (i + 1) + '</span>') + '</div>';
      }).join('') +
      '  </div>' +
      '  <div class="order-pool">' +
      pool.map(function (v) {
        const used = o.nums.indexOf(v) < placed;
        return '<button class="order-tile' + (used ? ' used' : '') + '" data-v="' + v + '"' + (used ? ' disabled' : '') + '>' + v + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="order-foot">' +
      '    <span class="done-emoji' + (doneAll ? ' show' : '') + '" id="orderDone" aria-hidden="true">🎉</span>' +
      '    <button class="replay-btn compact" id="orderHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span> 다시 듣기</button>' +
      '    <button class="btn soft round mini" id="orderNext" aria-label="새 문제">' + (doneAll ? '▶' : '🔄') + '</button>' +
      '  </div>' +
      '</div>';

    /* ① 안내 소리 자동 재생 (탭에 처음 들어올 때 한 번) */
    if (introSub === 'order' && placed === 0) { introSub = null; autoSpeak('order', '숫자를 순서대로 놓아 봐!', 'ko-KR'); }
    const orderHear = document.getElementById('orderHear');
    if (orderHear) orderHear.addEventListener('click', function () {
      bump(orderHear); stopSpeakT();
      App.speak('숫자를 순서대로 놓아 봐!', 'ko-KR', { rate: 0.85 });
    });

    body.querySelectorAll('.order-tile').forEach(function (t) {
      t.addEventListener('click', function () {
        if (M.orderPlaced >= 5) return;
        const v = parseInt(t.getAttribute('data-v'), 10);
        const want = o.nums[M.orderPlaced];
        if (v === want) {
          App.sfx('pop');
          App.speak(App.NUM_SINO[v], 'ko-KR', { rate: 0.82 });
          M.orderPlaced++;
          if (M.orderPlaced >= 5) {
            const res = App.award('math', 'order', o.id);
            App.confetti(18, { emojis: ['✨', '⭐', '💜', '🔢'] });
            App.praise();
            renderOrder(body);
            if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
            if (App.journey(res, QUEST_MS + 150)) return;
            M._autoT = setTimeout(function () {
              if (!alive() || M.sub !== 'order') return;
              newOrderPuzzle();
              renderOrder(body);
            }, AUTO_MS + 300);
            return;
          }
          renderOrder(body);
        } else {
          App.sfx('wrong');
          M.orderWrong.push(v);
          t.classList.add('wrong');
          bump(t);
        }
      });
    });
    document.getElementById('orderNext').addEventListener('click', function () {
      App.sfx('tap');
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      newOrderPuzzle();
      renderOrder(body);
    });
  }

  /* ================= 2씩 세기 (4주차) ================= */
  function renderSkip(body) {
    const round = M.skipRound; // 0: 앞으로 2..20, 1: 거꾸로 20..2
    const seq = round === 0 ? [2, 4, 6, 8, 10, 12, 14, 16, 18, 20] : [20, 18, 16, 14, 12, 10, 8, 6, 4, 2];
    const placed = M.skipPlaced;
    const id = round === 0 ? 'skip-up' : 'skip-down';
    const done = placed >= seq.length;
    body.innerHTML =
      '<div class="panel skip-panel">' +
      '  <div class="skip-head">' +
      '    <button class="replay-btn compact" id="skipHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span> 다시 듣기</button>' +
      '    <button class="btn soft round mini" id="skipSwitch" aria-label="' + (round === 0 ? '거꾸로 세기' : '앞으로 세기') + '">' + (round === 0 ? '⬆️' : '⬇️') + '</button>' +
      '  </div>' +
      '  <div class="skip-grid">' +
      seq.map(function (v, i) {
        const state = i < placed ? 'lit' : (i === placed ? 'next' : '');
        return '<button class="skip-card ' + state + '" data-idx="' + i + '" data-v="' + v + '" aria-label="' + v + '">' +
          '<span class="skip-pair"><i></i><i></i></span>' +
          '<span class="skip-num">' + v + '</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="skip-foot">' +
      '    <span class="done-emoji' + (done ? ' show' : '') + '" id="skipDone" aria-hidden="true">🎉</span>' +
      '    <button class="btn soft round mini" id="skipReset" aria-label="처음부터">🔄</button>' +
      '  </div>' +
      '</div>';

    const skipPrompt = round === 0 ? '둘씩 뛰어 세어 봐!' : '거꾸로 둘씩 세어 봐!';
    if (introSub === 'skip' && placed === 0) { introSub = null; autoSpeak('skip', skipPrompt, 'ko-KR'); }
    const skipHear = document.getElementById('skipHear');
    if (skipHear) skipHear.addEventListener('click', function () {
      bump(skipHear); stopSpeakT();
      App.speak(skipPrompt, 'ko-KR', { rate: 0.85 });
    });

    body.querySelectorAll('.skip-card').forEach(function (c) {
      c.addEventListener('click', function () {
        const idx = parseInt(c.getAttribute('data-idx'), 10);
        if (idx !== M.skipPlaced) {
          App.sfx('wrong');
          bump(c);
          return;
        }
        const v = seq[idx];
        App.sfx('pop');
        App.speak(App.NUM_SINO[v], 'ko-KR', { rate: 0.82 });
        M.skipPlaced++;
        if (M.skipPlaced >= seq.length) {
          const res = App.award('math', 'skip', id);
          App.confetti(20, { emojis: ['✨', '⭐', '💜', '🐰'] });
          App.praise();
          renderSkip(body);
          if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
          if (App.journey(res, QUEST_MS + 250)) return;
          M._autoT = setTimeout(function () {
            if (!alive() || M.sub !== 'skip') return;
            M.skipRound = round === 0 ? 1 : 0;
            M.skipPlaced = 0;
            renderSkip(body);
          }, AUTO_MS + 450);
          return;
        }
        renderSkip(body);
      });
    });
    document.getElementById('skipReset').addEventListener('click', function () {
      App.sfx('tap');
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      M.skipPlaced = 0;
      renderSkip(body);
    });
    document.getElementById('skipSwitch').addEventListener('click', function () {
      App.sfx('tap');
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      M.skipRound = round === 0 ? 1 : 0;
      M.skipPlaced = 0;
      renderSkip(body);
    });
  }

  /* ================= 도형 블럭 (4주차) ================= */
  function renderShapes(body) {
    const boards = (md().shapesBoards && md().shapesBoards.length) ? md().shapesBoards : ['house'];
    const key = boards[M.boardIdx % boards.length];
    const board = D.BLOCK_BOARDS[key];
    const filled = M.filled;
    const totalCells = board.grid.flat().filter(Boolean).length;
    const filledCount = Object.keys(filled).length;
    const done = filledCount >= totalCells;
    const palette = [];
    board.grid.forEach(function (row) { row.forEach(function (c) { if (c && palette.indexOf(c) === -1) palette.push(c); }); });
    if (!M.color || palette.indexOf(M.color) === -1) M.color = palette[0];
    const remaining = {};
    palette.forEach(function (c) { remaining[c] = 0; });
    board.grid.forEach(function (row, r) { row.forEach(function (c, col) { if (c && !filled[r + '-' + col]) remaining[c]++; }); });

    body.innerHTML =
      '<div class="shapeblk-wrap">' +
      '  <div class="panel shapeblk-board-panel">' +
      '    <div class="sb-title">' + App.esc(BOARD_SHORT[key] || '도형') + '</div>' +
      '    <div class="shapeblk-board" style="grid-template-columns:repeat(' + board.cols + ',1fr)">' +
      board.grid.map(function (row, r) {
        return row.map(function (c, col) {
          if (!c) return '<div class="sb-cell empty"></div>';
          const id = r + '-' + col;
          const isF = !!filled[id];
          return '<button class="sb-cell' + (isF ? ' filled' : '') + '" data-color="' + c + '" data-id="' + id + '" data-filled="' + (isF ? '1' : '0') + '"' + (isF ? ' disabled' : '') + ' style="--c:' + BLOCK_COLOR[c] + '" aria-label="' + id + '"></button>';
        }).join('');
      }).join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="panel shapeblk-side">' +
      '    <div class="sb-palette">' +
      palette.map(function (c) {
        return '<button class="sb-pal' + (M.color === c ? ' active' : '') + (remaining[c] === 0 ? ' done' : '') + '" data-color="' + c + '" style="--c:' + BLOCK_COLOR[c] + '" aria-label="' + c + '">' +
          '<span class="sb-swatch"></span><b>' + remaining[c] + '</b></button>';
      }).join('') +
      '    </div>' +
      '    <div class="sb-info" id="sbInfo">🧱 ' + filledCount + ' / ' + totalCells + '</div>' +
      '    <div class="sb-actions">' +
      '      <button class="replay-btn compact" id="sbHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span> 다시 듣기</button>' +
      '      <button class="btn soft round mini" id="sbReset" aria-label="다시">🔄</button>' +
      '      <button class="btn soft round mini" id="sbNext" aria-label="다음 그림"' + (done ? '' : ' disabled') + '>▶</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    if (introSub === 'shapes' && filledCount === 0) { introSub = null; autoSpeak('shapes', '같은 색 블록으로 채워 봐!', 'ko-KR'); }
    const sbHear = document.getElementById('sbHear');
    if (sbHear) sbHear.addEventListener('click', function () {
      bump(sbHear); stopSpeakT();
      App.speak('같은 색 블록으로 채워 봐!', 'ko-KR', { rate: 0.85 });
    });

    if (done && !M._shapesAwarded) {
      M._shapesAwarded = true;
      const res = App.award('math', 'shapes', 'board-' + key);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🟦'] });
      App.praise();
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      if (!App.journey(res, QUEST_MS + 150)) {
        M._autoT = setTimeout(function () {
          if (!alive() || M.sub !== 'shapes') return;
          M.boardIdx = (M.boardIdx + 1) % boards.length;
          M.filled = {}; M._shapesAwarded = false; M.color = null;
          renderShapes(body);
        }, AUTO_MS + 300);
      }
    }

    body.querySelectorAll('.sb-pal').forEach(function (p) {
      p.addEventListener('click', function () {
        App.sfx('tap');
        M.color = p.getAttribute('data-color');
        renderShapes(body);
      });
    });
    body.querySelectorAll('.sb-cell:not(.empty)').forEach(function (cell) {
      cell.addEventListener('click', function () {
        if (cell.getAttribute('data-filled') === '1') return;
        const c = cell.getAttribute('data-color');
        const id = cell.getAttribute('data-id');
        if (c === M.color) {
          App.sfx('pop');
          M.filled[id] = c;
          renderShapes(body);
        } else {
          App.sfx('wrong');
          bump(cell);
          cell.classList.add('wrong');
        }
      });
    });
    document.getElementById('sbReset').addEventListener('click', function () {
      App.sfx('tap');
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      M.filled = {}; M._shapesAwarded = false;
      renderShapes(body);
    });
    document.getElementById('sbNext').addEventListener('click', function () {
      App.sfx('tap');
      if (M._autoT) { clearTimeout(M._autoT); M._autoT = null; }
      M.boardIdx = (M.boardIdx + 1) % boards.length;
      M.filled = {}; M._shapesAwarded = false; M.color = null;
      renderShapes(body);
    });
  }

  Views.math = { render: render };
})();
