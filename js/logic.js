/* 🦄 서연이 유니콘 공부 v2 — 사고력 (루크 타일 · 패턴 · 도형 · 다른 그림 · 짝맞추기 + 자동 다음!) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUBS = {
    luke: { ic: '🧩' }, pattern: { ic: '🔴' }, shapes: { ic: '🔺' },
    odd: { ic: '🔍' }, memory: { ic: '🧠' }
  };
  const SHAPE_KO = { circle: '동그라미', square: '네모', triangle: '세모', star: '별', heart: '하트', diamond: '마름모' };
  const SHAPE_TILE_COLOR = { circle: '#F472B6', square: '#60A5FA', triangle: '#34D399', star: '#FBBF24', heart: '#A78BFA', diamond: '#38BDF8' };
  const COUNT_EMOJI = { 1: '🍓', 2: '🐟', 3: '⭐', 4: '🌸', 5: '🍎', 6: '🦋' };
  const SHAPE_FILL = { C: '#7DD3FC', T: '#F9A8D4', S: '#FDE68A' };
  const SHAPE_ORDER = ['C', 'T', 'S'];
  const ODD_PAIRS = [
    ['🍎', '🍓'], ['🐱', '🐻'], ['🌞', '🌙'], ['🍌', '🍊'], ['🐰', '🐹'], ['🚗', '🚌'],
    ['⭐', '🌟'], ['🍦', '🍭'], ['🐟', '🐬'], ['🌸', '🌼'], ['⚽', '🏀'], ['🎈', '🎀']
  ];
  const MEMORY_EMOJIS = ['🦄', '🌈', '🐰', '🐱', '🍓', '⭐', '🎀', '🦋', '🌸', '🍭', '🐼', '🧁'];
  const AUTO_MS = 1300;
  const QUEST_MS = 1250;
  const AUTO_SPEAK_MS = 260;

  const L = {
    sub: 'luke', week: null,
    luke: null,
    pattern: null, patternSolved: null, patternWrong: [],
    shapesKey: 'house', shapesFilled: {}, shapesSel: 'C', shapesAwarded: false,
    odd: null, oddWrong: [],
    memory: null, memoryOpen: [], memoryLock: false, memoryAwarded: false
  };
  let patTimer = null, oddTimer = null, memTimer = null, lukeTimer = null, shapesTimer = null;
  let speakT = null, introSub = null;

  function ld() { return App.levelData().logic; }
  function bump(el) {
    if (!el) return;
    el.classList.remove('bumped');
    void el.offsetWidth;
    el.classList.add('bumped');
  }
  function alive() { return App.tab === 'logic' && !!document.getElementById('logicBody'); }
  function stopSpeakT() { clearTimeout(speakT); speakT = null; }
  function goalOf(key) {
    const list = App.levelQuests().filter(function (q) { return q.sub === key; });
    return Math.max(1, list.length);
  }
  function goalDots(key, filled) {
    let s = '';
    for (let i = 0; i < goalOf(key); i++) s += '<span class="adot' + (i < filled ? ' done' : '') + '"></span>';
    return s;
  }

  function applyPending() {
    const p = App.pendingFor('logic');
    if (!p) return;
    App.consumePending();
    if (p.sub) L.sub = p.sub;
  }

  function render(root) {
    if (L.week !== App.state.lv) {
      L.week = App.state.lv;
      L.sub = 'luke';
      L.luke = null; L.pattern = null; L.patternSolved = null; L.patternWrong = [];
      L.shapesKey = 'house'; L.shapesFilled = {}; L.shapesSel = 'C'; L.shapesAwarded = false;
      L.odd = null; L.oddWrong = [];
      L.memory = null; L.memoryOpen = []; L.memoryAwarded = false; L.memoryLock = false;
    }
    applyPending();
    const w = App.levelData();
    const acts = w.logic.activities.slice();
    if (acts.indexOf(L.sub) === -1) L.sub = acts[0] || 'luke';
    root.innerHTML =
      '<section class="area-view area-logic" data-area="logic">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge logic-badge">🧩</span>' +
      '      <h2>사고력</h2>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="logic">' + App.chipsHTML('logic') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      acts.map(function (k) {
        const s = SUBS[k] || { ic: '✨' };
        return '<button class="sub-tab' + (L.sub === k ? ' active' : '') + '" data-sub="' + k + '" role="tab" aria-selected="' + (L.sub === k) + '"><span class="st-ic">' + s.ic + '</span><span class="st-lb" aria-hidden="true"> </span></button>';
      }).join('') +
      '  </div>' +
      '  <div class="area-body" id="logicBody"></div>' +
      '</section>';

    root.querySelectorAll('.sub-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        if (L.sub === b.getAttribute('data-sub')) return;
        App.sfx('tap');
        L.sub = b.getAttribute('data-sub');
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
    clearTimeout(patTimer); clearTimeout(oddTimer); clearTimeout(memTimer); clearTimeout(lukeTimer); clearTimeout(shapesTimer);
    stopSpeakT();
    /* 끝난 판으로 다시 들어오면 새 판으로 (자동 넘김 중에 나갔던 경우) */
    if (L.sub === 'luke' && L.luke && L.luke.done) newLukeRound();
    if (L.sub === 'pattern' && L.pattern && L.patternSolved) newPattern();
    if (L.sub === 'odd' && L.odd && L.odd.solved) L.odd = null;
    if (L.sub === 'shapes' && L.shapesAwarded) { L.shapesFilled = {}; L.shapesAwarded = false; }
    if (L.sub === 'memory' && L.memory && L.memoryAwarded) newMemory();
    introSub = L.sub;
    const body = document.getElementById('logicBody');
    if (!body) return;
    body.className = 'area-body sub-' + L.sub;
    if (L.sub === 'luke') renderLuke(body);
    else if (L.sub === 'pattern') renderPattern(body);
    else if (L.sub === 'shapes') renderShapeBoard(body);
    else if (L.sub === 'odd') renderOdd(body);
    else if (L.sub === 'memory') renderMemory(body);
  }

  /* ================= 루크 타일 ================= */
  function lukeTokenPool(mode) {
    const colors = D.PATTERN_COLORS;
    const shapes = D.PATTERN_SHAPES;
    if (mode === 'color') return colors.map(function (c) { return { id: 'c-' + c.id, type: 'color', color: c.color, name: c.name }; });
    if (mode === 'shape') return shapes.map(function (s) { return { id: 's-' + s, type: 'shape', shape: s, color: SHAPE_TILE_COLOR[s], name: SHAPE_KO[s] }; });
    if (mode === 'count') return [1, 2, 3, 4, 5, 6].map(function (n) { return { id: 'n-' + n, type: 'count', n: n, name: n + '개' }; });
    return colors.map(function (c) { return { id: 'c-' + c.id, type: 'color', color: c.color, name: c.name }; })
      .concat(shapes.map(function (s) { return { id: 's-' + s, type: 'shape', shape: s, color: SHAPE_TILE_COLOR[s], name: SHAPE_KO[s] }; }))
      .concat([1, 2, 3, 4, 5, 6].map(function (n) { return { id: 'n-' + n, type: 'count', n: n, name: n + '개' }; }));
  }

  function newLukeRound() {
    const cfg = ld().luke;
    const N = cfg.cols * cfg.rows;
    const done = App.doneList('logic', 'luke');
    let cells = [], id = '', tries = 0;
    do {
      cells = [];
      if (cfg.mode === 'mix') {
        const perType = Math.ceil(N / 3);
        const col = App.shuffle(lukeTokenPool('color')).slice(0, perType);
        const sha = App.shuffle(lukeTokenPool('shape')).slice(0, perType);
        const cnt = App.shuffle(lukeTokenPool('count')).slice(0, N - col.length - sha.length);
        cells = App.shuffle(col.concat(sha, cnt));
      } else {
        cells = App.shuffle(lukeTokenPool(cfg.mode)).slice(0, N);
      }
      id = 'luke-w' + App.state.lv + '-' + cfg.mode + '-' + cells.map(function (t) { return t.id; }).sort().join('|');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 40);
    const tiles = App.shuffle(cells);
    L.luke = { cfg: cfg, cells: cells, tiles: tiles, placed: {}, sel: null, id: id, done: false, wrong: [] };
  }

  function lukeCellVisual(tok) {
    if (tok.type === 'color') return '<span class="luke-dot" style="background:' + tok.color + '"></span>';
    if (tok.type === 'shape') return App.shapeSVG(tok.shape, '#C4B5FD', 62);
    let s = '';
    for (let i = 0; i < tok.n; i++) s += '<span class="luke-emoji">' + COUNT_EMOJI[tok.n] + '</span>';
    return '<span class="luke-count">' + s + '</span>';
  }
  function lukeTileVisual(tok) {
    if (tok.type === 'color') return '<span class="lt-swatch" style="background:' + tok.color + '"></span>';
    if (tok.type === 'shape') return App.shapeSVG(tok.shape, tok.color, 50);
    return '<span class="lt-digit">' + tok.n + '</span>';
  }

  function renderLuke(body) {
    if (!L.luke) newLukeRound();
    const g = L.luke;
    const cols = g.cfg.cols, rows = g.cfg.rows, N = cols * rows;
    const placedCount = Object.keys(g.placed).length;
    const cellH = rows >= 3 ? 78 : 106;
    const boardW = cols >= 3 ? 470 : 320;
    const dots = [];
    for (let i = 0; i < N; i++) dots.push('<span class="adot' + (i < placedCount ? ' done' : '') + '"></span>');

    const cellsHTML = g.cells.map(function (tok, i) {
      const placedTile = g.placed[i];
      const isF = !!placedTile;
      const isWrong = L.luke.wrong.indexOf(i) !== -1;
      return '<button class="luke-cell' + (isF ? ' filled' : '') + (isWrong ? ' wrong' : '') + '" data-cell="' + i + '" data-answer-id="' + tok.id + '"' + (isF ? ' disabled' : '') + '>' +
        '<span class="lc-num">' + (i + 1) + '</span>' +
        (isF ? '<span class="lc-placed">' + lukeTileVisual(tok) + '<i class="lc-ok">✓</i></span>' : '<span class="lc-q">' + lukeCellVisual(tok) + '</span>') +
        '</button>';
    }).join('');

    const usedIds = Object.keys(g.placed).map(function (k) { return g.placed[k]; });
    const tilesHTML = g.tiles.map(function (tok, i) {
      const used = usedIds.indexOf(tok.id) !== -1;
      return '<button class="luke-tile' + (L.luke.sel === tok.id ? ' sel' : '') + (used ? ' used' : '') + '" data-tile-id="' + tok.id + '" data-type="' + tok.type + '"' + (used ? ' disabled' : '') + '>' +
        '<span class="lt-num">' + (i + 1) + '</span>' +
        '<span class="lt-vis">' + lukeTileVisual(tok) + '</span>' +
        '</button>';
    }).join('');

    body.innerHTML =
      '<div class="panel luke-panel">' +
      '  <div class="luke-top"><div class="luke-dots" aria-hidden="true">' + dots.join('') + '</div></div>' +
      '  <div class="luke-board" style="grid-template-columns:repeat(' + cols + ',1fr); width:' + boardW + 'px; --cell-h:' + cellH + 'px">' + cellsHTML + '</div>' +
      (g.done ? '' : '<div class="luke-hint" aria-hidden="true">👆</div>') +
      '  <div class="luke-tray">' + tilesHTML + '</div>' +
      '  <div class="luke-foot">' +
      (g.done ? '<div class="luke-reveal" aria-hidden="true">✨🦄✨</div>' : '<button class="replay-btn" id="lukeHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>') +
      '    <button class="btn arrow big" id="lukeNext" aria-label="' + (g.done ? '다음' : '새로 섞기') + '">→</button>' +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: ['같은 그림을 찾아서 짝지어 놓아 봐!'], next: false });
    }
    if (introSub === 'luke' && !g.done && placedCount === 0) { introSub = null; playGuide(); }
    const lukeHear = document.getElementById('lukeHear');
    if (lukeHear) lukeHear.addEventListener('click', function () {
      bump(lukeHear);
      playGuide();
    });

    if (g.done && !g.awarded) {
      g.awarded = true;
      const res = App.award('logic', 'luke', g.id);
      App.confetti(26, { emojis: ['✨', '⭐', '💜', '🦄', '🧩'] });
      clearTimeout(lukeTimer);
      App.journey(res);
      App.praiseNext('lukeNext');
    }

    body.querySelectorAll('.luke-tile').forEach(function (t) {
      t.addEventListener('click', function () {
        if (g.done) return;
        const id = t.getAttribute('data-tile-id');
        App.sfx('tap');
        L.luke.sel = (L.luke.sel === id) ? null : id;
        L.luke.wrong = [];
        renderLuke(body);
      });
    });
    body.querySelectorAll('.luke-cell').forEach(function (cell) {
      cell.addEventListener('click', function () {
        if (g.done) return;
        const idx = parseInt(cell.getAttribute('data-cell'), 10);
        const answer = cell.getAttribute('data-answer-id');
        if (!L.luke.sel) {
          App.sfx('wrong');
          L.luke.wrong = [idx];
          renderLuke(body);
          return;
        }
        if (L.luke.sel === answer) {
          App.sfx('pop');
          L.luke.placed[idx] = answer;
          L.luke.sel = null;
          L.luke.wrong = [];
          if (Object.keys(L.luke.placed).length >= N) {
            L.luke.done = true;
            App.sfx('stamp');
          }
          renderLuke(body);
        } else {
          App.sfx('wrong');
          L.luke.wrong = [idx];
          renderLuke(body);
        }
      });
    });
    document.getElementById('lukeNext').addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(lukeTimer);
      stopSpeakT();
      App.nextStep(function () {
        newLukeRound();
        if (alive() && L.sub === 'luke') renderLuke(body);
      });
    });
  }

  /* ================= 패턴 ================= */
  function tokenBySpec(family, spec) {
    if (family === 'color') {
      const c = D.PATTERN_COLORS.find(function (x) { return x.id === spec; }) || D.PATTERN_COLORS[0];
      return { id: 'c-' + c.id, type: 'color', color: c.color, name: c.name };
    }
    const i = typeof spec === 'number' ? spec : D.PATTERN_SHAPES.indexOf(spec);
    const sh = D.PATTERN_SHAPES[(i + D.PATTERN_SHAPES.length) % D.PATTERN_SHAPES.length];
    return { id: 's-' + sh, type: 'shape', shape: sh, color: SHAPE_TILE_COLOR[sh], name: SHAPE_KO[sh] };
  }

  function newPattern() {
    const cfg = ld().pattern || { types: ['AB'], mode: 'color' };
    const done = App.doneList('logic', 'pattern');
    let seq = [], answer = null, family = 'color', type = 'AB', id = '', tries = 0;
    do {
      family = (cfg.mode === 'mix') ? (Math.random() < 0.5 ? 'color' : 'shape') : (cfg.mode === 'shape' ? 'shape' : 'color');
      type = cfg.types[Math.floor(Math.random() * cfg.types.length)];
      const order = family === 'color' ? App.shuffle(D.PATTERN_COLORS.map(function (c) { return c.id; })) : App.shuffle(D.PATTERN_SHAPES.map(function (s) { return s; }));
      const A = order[0], B = order[1], C = order[2];
      let unit;
      if (type === 'AB') unit = [A, B];
      else if (type === 'AAB') unit = [A, A, B];
      else unit = [A, B, C];
      const seqSpecs = [];
      for (let i = 0; i < 5; i++) seqSpecs.push(unit[i % unit.length]);
      answer = tokenBySpec(family, seqSpecs[4]);
      seq = seqSpecs.slice(0, 4).map(function (s) { return tokenBySpec(family, s); });
      id = 'pat-' + type + '-' + family + '-' + seqSpecs.join(',');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 60);

    const pool = family === 'color'
      ? D.PATTERN_COLORS.map(function (c) { return tokenBySpec('color', c.id); })
      : D.PATTERN_SHAPES.map(function (s) { return tokenBySpec('shape', s); });
    const distract = App.shuffle(pool.filter(function (t) { return t.id !== answer.id; })).slice(0, 2);
    L.pattern = { family: family, type: type, seq: seq, answer: answer, options: App.shuffle([answer].concat(distract)), id: id };
    L.patternSolved = null;
    L.patternWrong = [];
  }
  function patternPrompt(p) {
    return p.seq.map(function (t) { return t.name; }).concat(['그다음은?']);
  }

  function patTileHTML(tok, extraCls, isQ) {
    if (isQ) return '<div class="pat-tile q ' + (extraCls || '') + '">?</div>';
    const inner = tok.type === 'color'
      ? '<span class="luke-dot" style="background:' + tok.color + '"></span>'
      : App.shapeSVG(tok.shape, tok.color, 54);
    return '<div class="pat-tile ' + (extraCls || '') + '">' + inner + '</div>';
  }

  function renderPattern(body) {
    if (!L.pattern) newPattern();
    const p = L.pattern;
    const solved = !!L.patternSolved;
    const solvedCount = Math.min(App.count('logic', 'pattern'), goalOf('pattern'));
    body.innerHTML =
      '<div class="panel pattern-panel">' +
      '  <div class="pattern-top">' +
      '    <button class="replay-btn" id="patHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    <div class="pat-dots" aria-hidden="true">' + goalDots('pattern', solvedCount) + '</div>' +
      '    <button class="btn arrow big" id="patNext" aria-label="다음 문제">→</button>' +
      '  </div>' +
      '  <div class="pattern-seq">' +
      p.seq.map(function (t) { return patTileHTML(t); }).join('') +
      (solved ? patTileHTML(p.answer, 'answer-pop', false) : patTileHTML(null, '', true)) +
      '  </div>' +
      '  <div class="pattern-opts">' +
      p.options.map(function (t) {
        const isAns = t.id === p.answer.id;
        return '<button class="pattern-opt' + (solved && isAns ? ' correct' : '') + (L.patternWrong.indexOf(t.id) !== -1 ? ' wrong' : '') + '" data-token-id="' + t.id + '"' + (isAns ? ' data-correct="1"' : '') + (solved ? ' disabled' : '') + '>' +
          (t.type === 'color' ? '<span class="luke-dot" style="background:' + t.color + '"></span>' : App.shapeSVG(t.shape, t.color, 58)) +
          '</button>';
      }).join('') +
      '  </div>' +
      '</div>';

    const hear = document.getElementById('patHear');
    hear.addEventListener('click', function () {
      bump(hear);
      stopSpeakT();
      App.guide({ say: patternPrompt(p), next: false });
    });

    /* ① 새 패턴이 뜨면 문제를 자동으로 읽어줘요 ("핑크, 보라, ... 그다음은?") */
    if (!p.introPlayed && !solved) { p.introPlayed = true; App.guide({ say: patternPrompt(p), next: false }); }

    body.querySelectorAll('.pattern-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (L.patternSolved) return;
        const tid = btn.getAttribute('data-token-id');
        if (tid === p.answer.id) {
          L.patternSolved = tid;
          App.sfx('pop');
          stopSpeakT();
          const res = App.award('logic', 'pattern', p.id);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔮'] });
          renderPattern(body);
          clearTimeout(patTimer);
          App.journey(res);
          App.guide({ say: [p.answer.name], praise: true, next: true, arrow: 'patNext' });
        } else {
          App.sfx('wrong');
          if (L.patternWrong.indexOf(tid) === -1) L.patternWrong.push(tid);
          bump(btn);
          btn.classList.add('wrong');
          btn.disabled = true;
        }
      });
    });
    const patNext = document.getElementById('patNext');
    if (patNext) patNext.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(patTimer);
      stopSpeakT();
      App.nextStep(function () {
        newPattern();
        if (alive() && L.sub === 'pattern') renderPattern(body);
      });
    });
  }

  /* ================= 도형 채우기 (2주차) ================= */
  function renderShapeBoard(body) {
    const key = ld().shapesBoard || 'house';
    const board = D.SHAPE_BOARDS[key] || D.SHAPE_BOARDS.house;
    const filled = L.shapesFilled;
    const cells = [];
    board.grid.forEach(function (row, r) { row.forEach(function (c, col) { if (c) cells.push({ r: r, col: col, shape: c }); }); });
    const total = cells.length;
    const filledCount = Object.keys(filled).length;
    const done = filledCount >= total;
    const remaining = { C: 0, T: 0, S: 0 };
    cells.forEach(function (c) { if (!filled[c.r + '-' + c.col]) remaining[c.shape]++; });

    body.innerHTML =
      '<div class="lgshape-wrap">' +
      '  <div class="panel lgshape-board-panel">' +
      '    <div class="lgshape-board" style="grid-template-columns:repeat(' + board.grid[0].length + ',1fr)">' +
      board.grid.map(function (row, r) {
        return row.map(function (c, col) {
          if (!c) return '<div class="lgshape-cell empty"></div>';
          const id = r + '-' + col;
          const isF = !!filled[id];
          return '<button class="lgshape-cell shape-cell' + (isF ? ' filled' : '') + '" data-shape="' + c + '" data-id="' + id + '" data-filled="' + (isF ? '1' : '0') + '"' + (isF ? ' disabled' : '') + '>' +
            App.shapeSVG(c === 'C' ? 'circle' : c === 'T' ? 'triangle' : 'square', isF ? SHAPE_FILL[c] : '#EDE4FF', 58) +
            '</button>';
        }).join('');
      }).join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="panel lgshape-side">' +
      '    <div class="shape-palette">' +
      SHAPE_ORDER.map(function (s) {
        const shape = s === 'C' ? 'circle' : s === 'T' ? 'triangle' : 'square';
        return '<button class="shape-btn' + (L.shapesSel === s ? ' active' : '') + (remaining[s] === 0 ? ' done' : '') + '" data-shape="' + s + '">' +
          App.shapeSVG(shape, SHAPE_FILL[s], 54) + '<b>' + remaining[s] + '</b></button>';
      }).join('') +
      '    </div>' +
      '    <div class="sb-info" id="lgShapeInfo">🧩 ' + filledCount + ' / ' + total + '</div>' +
      '    <div class="sb-actions">' +
      '      <button class="replay-btn" id="lgShapeHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '      <button class="btn soft round mini" id="lgShapeReset" aria-label="다시">🔄</button>' +
      '      <button class="btn arrow big" id="lgShapeNext" aria-label="다음">→</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: ['같은 모양을 찾아서 채워 봐!'], next: false });
    }
    if (introSub === 'shapes' && filledCount === 0) { introSub = null; playGuide(); }
    const lgShapeHear = document.getElementById('lgShapeHear');
    if (lgShapeHear) lgShapeHear.addEventListener('click', function () {
      bump(lgShapeHear);
      playGuide();
    });

    if (done && !L.shapesAwarded) {
      L.shapesAwarded = true;
      const res = App.award('logic', 'shapes', 'shapeboard-' + key);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🔺'] });
      clearTimeout(shapesTimer);
      App.journey(res);
      App.praiseNext('lgShapeNext');
    }

    body.querySelectorAll('.shape-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        App.sfx('tap');
        L.shapesSel = b.getAttribute('data-shape');
        renderShapeBoard(body);
      });
    });
    body.querySelectorAll('.lgshape-cell:not(.empty)').forEach(function (cell) {
      cell.addEventListener('click', function () {
        if (cell.getAttribute('data-filled') === '1') return;
        const s = cell.getAttribute('data-shape');
        const id = cell.getAttribute('data-id');
        if (s === L.shapesSel) {
          App.sfx('pop');
          L.shapesFilled[id] = s;
          renderShapeBoard(body);
        } else {
          App.sfx('wrong');
          bump(cell);
          cell.classList.add('wrong');
        }
      });
    });
    document.getElementById('lgShapeReset').addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(shapesTimer);
      L.shapesFilled = {}; L.shapesAwarded = false;
      renderShapeBoard(body);
    });
    document.getElementById('lgShapeNext').addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(shapesTimer);
      stopSpeakT();
      App.nextStep(function () {
        L.shapesFilled = {}; L.shapesAwarded = false;
        if (alive() && L.sub === 'shapes') renderShapeBoard(body);
      });
    });
  }

  /* ================= 다른 그림 찾기 ================= */
  function newOdd() {
    const done = App.doneList('logic', 'odd');
    let pair, oddIdx, majorIdx, id, tries = 0;
    do {
      pair = ODD_PAIRS[Math.floor(Math.random() * ODD_PAIRS.length)];
      oddIdx = Math.floor(Math.random() * 6);
      majorIdx = Math.random() < 0.5 ? 0 : 1;
      id = 'odd-' + pair[0] + pair[1] + '-' + oddIdx + '-' + majorIdx;
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 60);
    const major = pair[majorIdx], odd = pair[1 - majorIdx];
    const items = [];
    for (let i = 0; i < 6; i++) items.push(i === oddIdx ? odd : major);
    L.odd = { items: items, oddIdx: oddIdx, id: id, solved: false };
    L.oddWrong = [];
  }

  function renderOdd(body) {
    if (!L.odd) newOdd();
    const o = L.odd;
    const solvedCount = Math.min(App.count('logic', 'odd'), goalOf('odd'));
    body.innerHTML =
      '<div class="panel odd-panel">' +
      '  <div class="odd-top">' +
      '    <button class="replay-btn" id="oddHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    <div class="odd-dots" aria-hidden="true">' + goalDots('odd', solvedCount) + '</div>' +
      (o.solved ? '<div class="done-emoji show" aria-hidden="true">🎉</div>' : '') +
      '    <button class="btn arrow big" id="oddNext" aria-label="다음 문제">→</button>' +
      '  </div>' +
      '  <div class="odd-grid">' +
      o.items.map(function (e, i) {
        const isOdd = i === o.oddIdx;
        return '<button class="odd-card' + (o.solved && isOdd ? ' correct' : '') + (L.oddWrong.indexOf(i) !== -1 ? ' wrong' : '') + '" data-idx="' + i + '"' + (isOdd ? ' data-correct="1"' : '') + (o.solved ? ' disabled' : '') + '>' + e + '</button>';
      }).join('') +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: ['다른 그림은 뭐야? 찾아 봐!'], next: false });
    }
    if (introSub === 'odd' && !o.solved) { introSub = null; playGuide(); }
    const oddHear = document.getElementById('oddHear');
    if (oddHear) oddHear.addEventListener('click', function () {
      bump(oddHear);
      playGuide();
    });

    body.querySelectorAll('.odd-card').forEach(function (c) {
      c.addEventListener('click', function () {
        if (o.solved) return;
        const idx = parseInt(c.getAttribute('data-idx'), 10);
        if (idx === o.oddIdx) {
          o.solved = true;
          App.sfx('pop');
          const res = App.award('logic', 'odd', o.id);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔍'] });
          renderOdd(body);
          clearTimeout(oddTimer);
          App.journey(res);
          App.guide({ say: ['찾았다!'], praise: true, next: true, arrow: 'oddNext' });
        } else {
          App.sfx('wrong');
          if (L.oddWrong.indexOf(idx) === -1) L.oddWrong.push(idx);
          bump(c);
          c.classList.add('wrong');
        }
      });
    });
    const oddNext = document.getElementById('oddNext');
    if (oddNext) oddNext.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(oddTimer);
      stopSpeakT();
      App.nextStep(function () {
        L.odd = null;
        if (alive() && L.sub === 'odd') renderOdd(body);
      });
    });
  }

  /* ================= 기억 짝맞추기 ================= */
  function newMemory() {
    const done = App.doneList('logic', 'memory');
    let picks = [], id = '', tries = 0;
    do {
      picks = App.shuffle(MEMORY_EMOJIS).slice(0, 4);
      id = 'mem-' + picks.slice().sort().join('');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 40);
    const deck = App.shuffle(picks.concat(picks));
    L.memory = {
      deck: deck.map(function (e) { return { emoji: e, open: false, matched: false }; }),
      id: id
    };
    L.memoryOpen = [];
    L.memoryLock = false;
    L.memoryAwarded = false;
  }

  function renderMemory(body) {
    if (!L.memory) newMemory();
    const g = L.memory;
    const matched = g.deck.filter(function (c) { return c.matched; }).length / 2;
    const allMatched = matched >= 4;
    const dots = [];
    for (let i = 0; i < 4; i++) dots.push('<span class="adot' + (i < matched ? ' done' : '') + '"></span>');
    body.innerHTML =
      '<div class="panel memory-panel">' +
      '  <div class="memory-top">' +
      '    <button class="replay-btn" id="memHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    <div class="mem-dots" aria-hidden="true">' + dots.join('') + '</div>' +
      '    ' + (allMatched ? '<div class="done-emoji show" aria-hidden="true">🎉</div>' : '') +
      '    <button class="btn soft round mini" id="memReset" aria-label="새로 섞기">🔄</button>' +
      '    <button class="btn arrow big" id="memNext" aria-label="다음">→</button>' +
      '  </div>' +
      '  <div class="mem-grid">' +
      g.deck.map(function (c, i) {
        const showFace = c.open || c.matched;
        return '<button class="mem-card' + (showFace ? ' open' : '') + (c.matched ? ' matched' : '') + '" data-idx="' + i + '" data-emoji="' + c.emoji + '"' + (showFace ? ' data-open="1"' : '') + '>' +
          '<span class="mem-face">' + c.emoji + '</span>' +
          '<span class="mem-back">🦄</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: ['같은 그림 두 장을 찾아 봐!'], next: false });
    }
    if (introSub === 'memory' && matched === 0) { introSub = null; playGuide(); }
    const memHear = document.getElementById('memHear');
    if (memHear) memHear.addEventListener('click', function () {
      bump(memHear);
      playGuide();
    });

    if (allMatched && !L.memoryAwarded) {
      L.memoryAwarded = true;
      const res = App.award('logic', 'memory', g.id);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🧠'] });
      clearTimeout(memTimer);
      App.journey(res);
      App.praiseNext('memNext');
    }

    body.querySelectorAll('.mem-card').forEach(function (c) {
      c.addEventListener('click', function () {
        if (L.memoryLock) return;
        const idx = parseInt(c.getAttribute('data-idx'), 10);
        const card = g.deck[idx];
        if (!card || card.open || card.matched) return;
        card.open = true;
        L.memoryOpen.push(idx);
        App.sfx('flip');
        if (L.memoryOpen.length === 2) {
          const a = g.deck[L.memoryOpen[0]], b = g.deck[L.memoryOpen[1]];
          if (a.emoji === b.emoji) {
            a.matched = true; b.matched = true;
            L.memoryOpen = [];
            App.sfx('pop');
            renderMemory(body);
          } else {
            L.memoryLock = true;
            renderMemory(body);
            memTimer = setTimeout(function () {
              a.open = false; b.open = false;
              L.memoryOpen = [];
              L.memoryLock = false;
              App.sfx('wrong');
              if (L.sub === 'memory' && alive()) renderMemory(body);
            }, 850);
          }
        } else {
          renderMemory(body);
        }
      });
    });
    const reset = document.getElementById('memReset');
    if (reset) reset.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(memTimer);
      newMemory();
      renderMemory(body);
    });
    const memNext = document.getElementById('memNext');
    if (memNext) memNext.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(memTimer);
      stopSpeakT();
      App.nextStep(function () {
        newMemory();
        if (alive() && L.sub === 'memory') renderMemory(body);
      });
    });
  }

  Views.logic = { render: render };
})();
