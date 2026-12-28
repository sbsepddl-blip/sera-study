/* 🦄 서연이 유니콘 공부 — 숫자 놀이 (넘버블럭스 블럭 · 더하기 · 빼기 · 순서 · 2씩 세기 · 도형 블럭) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUB_LABEL = {
    blocks: '🧱 블럭', add: '➕ 더하기', sub: '➖ 빼기',
    order: '🔢 순서 맞추기', skip: '🐰 2씩 세기', shapes: '🟦 도형 블럭'
  };
  const FOCUS = { 1: 11, 2: 14, 3: 17, 4: 14 };
  const BLOCK_COLOR = { R: '#F87171', O: '#FB923C', Y: '#FBBF24', G: '#34D399', S: '#60A5FA', P: '#F472B6', V: '#A78BFA' };
  const BLOCK_NAME = { R: '빨강', O: '주황', Y: '노랑', G: '초록', S: '하늘', P: '핑크', V: '보라' };

  const M = {
    sub: 'blocks', week: null,
    num: null, numLit: [],
    q: null, qKind: null, qSolved: false, qWrong: [],
    order: null, orderPlaced: 0, orderWrong: [],
    skipRound: 0, skipPlaced: 0,
    boardIdx: 0, color: null, filled: {}
  };

  function md() { return App.weekData().math; }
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

  function render(root) {
    if (M.week !== App.state.week) {
      M.week = App.state.week;
      M.sub = 'blocks'; M.num = FOCUS[M.week] || 1;
      M.q = null; M.qSolved = false; M.qWrong = [];
      M.order = null; M.orderPlaced = 0; M.orderWrong = [];
      M.skipRound = 0; M.skipPlaced = 0;
      M.boardIdx = 0; M.color = null; M.filled = {};
    }
    const w = App.weekData();
    const acts = w.math.activities.slice();
    if (acts.indexOf(M.sub) === -1) M.sub = 'blocks';
    root.innerHTML =
      '<section class="area-view area-math" data-area="math">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge math-badge">123</span>' +
      '      <div class="ah-titles">' +
      '        <h2>숫자 놀이 <small>' + w.label + ' · ' + App.esc(w.title) + '</small></h2>' +
      '        <p class="ah-desc">' + App.esc(w.math.desc) + '</p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="math">' + App.chipsHTML('math') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      acts.map(function (k) {
        return '<button class="sub-tab' + (M.sub === k ? ' active' : '') + '" data-sub="' + k + '" role="tab" aria-selected="' + (M.sub === k) + '">' + (SUB_LABEL[k] || k) + '</button>';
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
    const body = document.getElementById('mathBody');
    if (!body) return;
    if (M._readT) { clearTimeout(M._readT); M._readT = null; }
    body.className = 'area-body sub-' + M.sub;
    if (M.sub === 'blocks') renderBlocks(body);
    else if (M.sub === 'add') renderCalc(body, 'add');
    else if (M.sub === 'sub') renderCalc(body, 'sub');
    else if (M.sub === 'order') renderOrder(body);
    else if (M.sub === 'skip') renderSkip(body);
    else if (M.sub === 'shapes') renderShapes(body);
  }

  /* ================= 블럭 ================= */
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
        '  <div class="pillar-col"><div class="pillar-tag">10 기둥</div><div class="tower pillar" data-kind="pillar" data-count="10">' + pillar + '</div></div>' +
        '  <span class="plus-mini">+</span>' +
        '  <div class="ones-col"><div class="pillar-tag">낱개 ' + ones + '</div><div class="tower ones" data-kind="ones" data-count="' + ones + '">' + oneBlocks + '</div></div>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="blocks-wrap">' +
      '  <aside class="panel num-list-panel' + (nums.length > 13 ? ' dense' : '') + '">' +
      '    <div class="np-title">번호를 골라 봐</div>' +
      '    <div class="num-chips">' +
      nums.map(function (x) {
        return '<button class="num-chip' + (x === n ? ' active' : '') + (done.indexOf(String(x)) !== -1 ? ' done' : '') + '" data-n="' + x + '" style="--c:' + numColor(x > 10 ? x - 10 : x) + '">' + x + '</button>';
      }).join('') +
      '    </div>' +
      '  </aside>' +
      '  <div class="panel blocks-stage-panel">' +
      '    <div class="blocks-head">' +
      '      <span class="bn-big" id="bnBig">' + n + '</span>' +
      '      <span class="bn-name" id="bnName">' + App.NUM_NATIVE[n] + '</span>' +
      '      <span class="bn-eq" id="bnEq">' + (n > 10 ? '10 + ' + (n - 10) + ' = ' + n : n + ' = ' + App.NUM_NATIVE[n]) + '</span>' +
      '    </div>' +
      '    <div class="blocks-stage" id="blocksStage">' + stageHTML + '</div>' +
      '    <div class="blocks-actions">' +
      '      <button class="btn primary" id="blockSpeak">🔊 세어 보기</button>' +
      '      <span class="blocks-hint" id="blocksHint">' + (n > 10 ? '10 기둥 하나 + 낱개 ' + (n - 10) + '개!' : '블럭을 하나씩 짚으며 세어 봐!') + '</span>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    body.querySelectorAll('.num-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        const x = parseInt(c.getAttribute('data-n'), 10) || 1;
        App.sfx('tap');
        M.num = x;
        if (M.sub === 'blocks') renderBlocks(body);
      });
    });

    const speakBtn = document.getElementById('blockSpeak');
    speakBtn.addEventListener('click', function () {
      bump(speakBtn);
      App.speak(App.NUM_NATIVE[n], 'ko-KR', { rate: 0.72 });
      App.award('math', 'blocks', String(n));
      const chip = body.querySelector('.num-chip[data-n="' + n + '"]');
      if (chip) chip.classList.add('done');
      // 블럭 하나씩 반짝
      const blks = Array.prototype.slice.call(body.querySelectorAll('.blocks-stage .blk'));
      blks.forEach(function (b, i) {
        b.classList.remove('lit');
        setTimeout(function () { b.classList.add('lit'); }, 120 + i * 70);
        setTimeout(function () { b.classList.remove('lit'); }, 120 + i * 70 + 520);
      });
      const hint = document.getElementById('blocksHint');
      if (hint) hint.textContent = App.NUM_NATIVE[n] + '! 별 ⭐ +1';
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
      '    <button class="btn soft small" id="calcHear">🔊 다시 듣기</button>' +
      '  </div>' +
      '  <div class="calc-stage' + (solved ? ' solved' : '') + '">' + stageHTML + '</div>' +
      '  <div class="calc-choices">' +
      choices.map(function (v) {
        return '<button class="ans-btn' + (solved && v === q.ans ? ' correct' : '') + (M.qWrong.indexOf(v) !== -1 ? ' wrong' : '') + '" data-ans="' + v + '"' + (v === q.ans ? ' data-correct="1"' : '') + (solved ? ' disabled' : '') + '>' + v + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="calc-foot">' +
      '    <span class="calc-msg" id="calcMsg">' + (solved ? '🎉 정답! ' + (kind === 'add' ? q.a + ' + ' + q.b + ' = ' + q.ans : q.t + ' − ' + q.b + ' = ' + q.ans) : '몇 개일까? 알맞은 수를 눌러 봐!') + '</span>' +
      '    <button class="btn primary" id="calcNext"' + (solved ? '' : ' disabled') + '>다음 문제 →</button>' +
      '  </div>' +
      '</div>';

    function sayQuestion() {
      if (kind === 'add') App.speak(App.NUM_SINO[q.a] + ' 더하기 ' + App.NUM_SINO[q.b] + '는 몇일까?', 'ko-KR', { rate: 0.82 });
      else App.speak(App.NUM_SINO[q.t] + ' 빼기 ' + App.NUM_SINO[q.b] + '는 몇일까?', 'ko-KR', { rate: 0.82 });
    }
    const hear = document.getElementById('calcHear');
    hear.addEventListener('click', function () { bump(hear); sayQuestion(); });

    body.querySelectorAll('.ans-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (M.qSolved) return;
        const v = parseInt(btn.getAttribute('data-ans'), 10);
        if (v === q.ans) {
          M.qSolved = true;
          App.sfx('pop');
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔢'] });
          App.speak(kind === 'add'
            ? App.NUM_SINO[q.a] + ' 더하기 ' + App.NUM_SINO[q.b] + '는 ' + App.NUM_SINO[q.ans]
            : App.NUM_SINO[q.t] + ' 빼기 ' + App.NUM_SINO[q.b] + '는 ' + App.NUM_SINO[q.ans], 'ko-KR', { rate: 0.82 });
          App.award('math', kind, q.id);
          renderCalc(body, kind);
        } else {
          M.qWrong.push(v);
          App.sfx('wrong');
          btn.classList.add('wrong');
          bump(btn);
          const msg = document.getElementById('calcMsg');
          if (msg) msg.textContent = '아쉬워! 블럭을 다시 세어 볼까? 🤔';
        }
      });
    });
    const next = document.getElementById('calcNext');
    next.addEventListener('click', function () {
      App.sfx('tap');
      newQuestion(kind);
      renderCalc(body, kind);
    });
    if (!solved) {
      // 문제 시작 시 한 번 읽어 주기 (터치 직후라 재생 가능)
      const t = setTimeout(function () {
        if (M.sub === kind && M.week === App.state.week && !M.qSolved && document.getElementById('calcEq')) sayQuestion();
      }, 250);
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
    body.innerHTML =
      '<div class="panel order-panel">' +
      '  <p class="hint">작은 수부터 차례대로 눌러서 칸에 넣어 봐! 👆</p>' +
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
      '    <span class="order-msg" id="orderMsg">' + (placed >= 5 ? '🎉 순서대로 척척! 정답이에요!' : placed === 0 ? '가장 작은 수부터 시작!' : '잘하고 있어! 다음은 뭘까?') + '</span>' +
      '    <button class="btn primary" id="orderNext">' + (placed >= 5 ? '새 문제 →' : '새 문제 🔄') + '</button>' +
      '  </div>' +
      '</div>';

    body.querySelectorAll('.order-tile').forEach(function (t) {
      t.addEventListener('click', function () {
        if (M.orderPlaced >= 5) return;
        const v = parseInt(t.getAttribute('data-v'), 10);
        const want = o.nums[M.orderPlaced];
        const msg = document.getElementById('orderMsg');
        if (v === want) {
          App.sfx('pop');
          App.speak(App.NUM_SINO[v], 'ko-KR', { rate: 0.82 });
          M.orderPlaced++;
          if (M.orderPlaced >= 5) {
            App.award('math', 'order', o.id);
            App.confetti(18, { emojis: ['✨', '⭐', '💜', '🔢'] });
          }
          renderOrder(body);
        } else {
          App.sfx('wrong');
          M.orderWrong.push(v);
          bump(t);
          if (msg) msg.textContent = v > want ? '조금 더 작은 수가 먼저야! 👇' : '조금 더 큰 수를 찾아볼까? 👆';
        }
      });
    });
    document.getElementById('orderNext').addEventListener('click', function () {
      App.sfx('tap');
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
      '    <p class="hint">' + (round === 0 ? '2씩 묶어서 세어 봐! 2 · 4 · 6 … 카드를 차례대로 눌러! 🐰' : '이번엔 20에서 2씩 거꾸로 세어 봐! 🐰') + '</p>' +
      '    <button class="btn soft small" id="skipSwitch">' + (round === 0 ? '↔️ 거꾸로 세기' : '↔️ 앞으로 세기') + '</button>' +
      '  </div>' +
      '  <div class="skip-grid">' +
      seq.map(function (v, i) {
        const state = i < placed ? 'lit' : (i === placed ? 'next' : '');
        return '<button class="skip-card ' + state + '" data-idx="' + i + '" data-v="' + v + '">' +
          '<span class="skip-pair"><i></i><i></i></span>' +
          '<span class="skip-num">' + v + '</span>' +
          '<span class="skip-tag">' + (i + 1) + '번째</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="skip-foot">' +
      '    <span class="skip-msg" id="skipMsg">' + (done ? '🎉 20까지 2씩! 곱셈 씨앗을 심었어요!' : placed === 0 ? (round === 0 ? '2부터 눌러 봐!' : '20부터 눌러 봐!') : '좋아! 다음 카드를 눌러!') + '</span>' +
      '    <button class="btn primary" id="skipReset">🔄 처음부터</button>' +
      '  </div>' +
      '</div>';

    body.querySelectorAll('.skip-card').forEach(function (c) {
      c.addEventListener('click', function () {
        const idx = parseInt(c.getAttribute('data-idx'), 10);
        if (idx !== M.skipPlaced) {
          App.sfx('wrong');
          bump(c);
          const msg = document.getElementById('skipMsg');
          if (msg) msg.textContent = '차례대로 눌러 봐! ' + (M.skipPlaced === 0 ? '처음 카드부터!' : (M.skipPlaced) + '번째 카드 다음이야!');
          return;
        }
        const v = seq[idx];
        App.sfx('pop');
        App.speak(App.NUM_SINO[v], 'ko-KR', { rate: 0.82 });
        M.skipPlaced++;
        if (M.skipPlaced >= seq.length) {
          App.award('math', 'skip', id);
          App.confetti(20, { emojis: ['✨', '⭐', '💜', '🐰'] });
          const msg0 = document.getElementById('skipMsg');
          if (msg0) msg0.textContent = '';
        }
        renderSkip(body);
        const doneNow = M.skipPlaced >= seq.length;
        const msg = document.getElementById('skipMsg');
        if (doneNow) msg.textContent = '🎉 2씩 세기 성공! 별 ⭐ +1';
      });
    });
    document.getElementById('skipReset').addEventListener('click', function () {
      App.sfx('tap');
      M.skipPlaced = 0;
      renderSkip(body);
    });
    document.getElementById('skipSwitch').addEventListener('click', function () {
      App.sfx('tap');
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
      '    <div class="sb-title">🟦 ' + App.esc(board.name) + ' — 같은 색 블럭으로 콕콕 채워 봐!</div>' +
      '    <div class="shapeblk-board" style="grid-template-columns:repeat(' + board.cols + ',1fr)">' +
      board.grid.map(function (row, r) {
        return row.map(function (c, col) {
          if (!c) return '<div class="sb-cell empty"></div>';
          const id = r + '-' + col;
          const isF = !!filled[id];
          return '<button class="sb-cell' + (isF ? ' filled' : '') + '" data-color="' + c + '" data-id="' + id + '" data-filled="' + (isF ? '1' : '0') + '"' + (isF ? ' disabled' : '') + ' style="--c:' + BLOCK_COLOR[c] + '">' + (isF ? '<span class="sb-inner"></span>' : '') + '</button>';
        }).join('');
      }).join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="panel shapeblk-side">' +
      '    <div class="sb-pal-title">색깔 블럭을 고르고 → 같은 색 칸을 눌러!</div>' +
      '    <div class="sb-palette">' +
      palette.map(function (c) {
        return '<button class="sb-pal' + (M.color === c ? ' active' : '') + (remaining[c] === 0 ? ' done' : '') + '" data-color="' + c + '" style="--c:' + BLOCK_COLOR[c] + '">' +
          '<span class="sb-swatch"></span>' + BLOCK_NAME[c] + ' <b>' + remaining[c] + '</b></button>';
      }).join('') +
      '    </div>' +
      '    <div class="sb-info" id="sbInfo">' + (done ? '🎉 도형 블럭 완성! 블럭 ' + totalCells + '개!' : '채운 블럭 ' + filledCount + ' / ' + totalCells) + '</div>' +
      '    <div class="sb-actions">' +
      '      <button class="btn soft" id="sbReset">🔄 다시</button>' +
      '      <button class="btn primary" id="sbNext"' + (done ? '' : ' disabled') + '>다음 그림 →</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    if (done && !M._shapesAwarded) {
      M._shapesAwarded = true;
      App.award('math', 'shapes', 'board-' + key);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🟦'] });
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
          const info = document.getElementById('sbInfo');
          if (info) info.textContent = '다른 색이야! ' + (BLOCK_NAME[c] || '') + ' 칸을 찾아볼까? 🤔';
        }
      });
    });
    document.getElementById('sbReset').addEventListener('click', function () {
      App.sfx('tap');
      M.filled = {}; M._shapesAwarded = false;
      renderShapes(body);
    });
    document.getElementById('sbNext').addEventListener('click', function () {
      App.sfx('tap');
      M.boardIdx = (M.boardIdx + 1) % boards.length;
      M.filled = {}; M._shapesAwarded = false; M.color = null;
      renderShapes(body);
    });
  }

  Views.math = { render: render };
})();
