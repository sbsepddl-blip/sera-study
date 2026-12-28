/* 🦄 서연이 유니콘 공부 — 사고력 (루크 타일 · 패턴 · 도형 채우기 · 다른 그림 · 기억 짝맞추기) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUB_LABEL = {
    luke: '🧩 루크 타일', pattern: '🔴 패턴', shapes: '🔺 도형 채우기',
    odd: '🔍 다른 그림 찾기', memory: '🧠 기억 짝맞추기'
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

  const L = {
    sub: 'luke', week: null,
    luke: null,
    pattern: null, patternSolved: null, patternWrong: [],
    shapesKey: 'house', shapesFilled: {}, shapesSel: 'C', shapesAwarded: false,
    odd: null, oddWrong: [],
    memory: null, memoryOpen: [], memoryLock: false, memoryAwarded: false
  };
  let patTimer = null, oddTimer = null, memTimer = null;

  function ld() { return App.weekData().logic; }
  function bump(el) {
    if (!el) return;
    el.classList.remove('bumped');
    void el.offsetWidth;
    el.classList.add('bumped');
  }

  function render(root) {
    if (L.week !== App.state.week) {
      L.week = App.state.week;
      L.sub = 'luke';
      L.luke = null; L.pattern = null; L.patternSolved = null; L.patternWrong = [];
      L.shapesKey = 'house'; L.shapesFilled = {}; L.shapesSel = 'C'; L.shapesAwarded = false;
      L.odd = null; L.oddWrong = [];
      L.memory = null; L.memoryOpen = []; L.memoryAwarded = false; L.memoryLock = false;
    }
    const w = App.weekData();
    const acts = w.logic.activities.slice();
    if (acts.indexOf(L.sub) === -1) L.sub = acts[0] || 'luke';
    root.innerHTML =
      '<section class="area-view area-logic" data-area="logic">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge logic-badge">🧩</span>' +
      '      <div class="ah-titles">' +
      '        <h2>사고력 놀이 <small>' + w.label + ' · ' + App.esc(w.title) + '</small></h2>' +
      '        <p class="ah-desc">' + App.esc(w.logic.desc) + '</p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="logic">' + App.chipsHTML('logic') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      acts.map(function (k) {
        return '<button class="sub-tab' + (L.sub === k ? ' active' : '') + '" data-sub="' + k + '" role="tab" aria-selected="' + (L.sub === k) + '">' + (SUB_LABEL[k] || k) + '</button>';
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
    clearTimeout(patTimer); clearTimeout(oddTimer); clearTimeout(memTimer);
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
    // mix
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
      id = 'luke-w' + App.state.week + '-' + cfg.mode + '-' + cells.map(function (t) { return t.id; }).sort().join('|');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 40);
    const tiles = App.shuffle(cells);
    L.luke = { cfg: cfg, cells: cells, tiles: tiles, placed: {}, sel: null, id: id, done: false, wrong: [] };
  }

  function lukeCellVisual(tok) {
    if (tok.type === 'color') return '<span class="luke-dot" style="background:' + tok.color + '"></span>';
    if (tok.type === 'shape') return App.shapeSVG(tok.shape, '#C4B5FD', 58);
    let s = '';
    for (let i = 0; i < tok.n; i++) s += '<span class="luke-emoji">' + COUNT_EMOJI[tok.n] + '</span>';
    return '<span class="luke-count">' + s + '</span>';
  }
  function lukeTileVisual(tok) {
    if (tok.type === 'color') return '<span class="lt-swatch" style="background:' + tok.color + '"></span>';
    if (tok.type === 'shape') return App.shapeSVG(tok.shape, tok.color, 46);
    return '<span class="lt-digit">' + tok.n + '</span>';
  }

  function renderLuke(body) {
    if (!L.luke) newLukeRound();
    const g = L.luke;
    const cols = g.cfg.cols, rows = g.cfg.rows, N = cols * rows;
    const placedCount = Object.keys(g.placed).length;
    const cellH = rows >= 3 ? 76 : 104;
    const boardW = cols >= 3 ? 470 : 316;

    const cellsHTML = g.cells.map(function (tok, i) {
      const placedTile = g.placed[i];
      const isF = !!placedTile;
      return '<button class="luke-cell' + (isF ? ' filled' : '') + '" data-cell="' + i + '" data-answer-id="' + tok.id + '"' + (isF ? ' disabled' : '') + '>' +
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
      '  <div class="luke-top">' +
      '    <p class="hint">위쪽 그림과 맞는 <b>타일</b>을 아래에서 고르고 → 알맞은 칸을 눌러 놓아! 👆</p>' +
      '    <div class="luke-prog">' + placedCount + ' / ' + N + ' 칸</div>' +
      '  </div>' +
      '  <div class="luke-board" style="grid-template-columns:repeat(' + cols + ',1fr); width:' + boardW + 'px; --cell-h:' + cellH + 'px">' + cellsHTML + '</div>' +
      '  <div class="luke-tray">' + tilesHTML + '</div>' +
      '  <div class="luke-foot">' +
      '    <div class="luke-msg" id="lukeMsg">' +
      (g.done ? '🎉 전부 맞혔어요! 반짝반짝 무늬가 완성됐어요!' : L.luke.wrong.length ? '음, 다른 타일을 찾아볼까? 🤔' : placedCount === 0 ? '아래 타일을 하나 골라 봐!' : '잘하고 있어! 다음 칸도 채워 봐!') +
      '    </div>' +
      '    ' + (g.done ? '<div class="luke-reveal">✨🦄✨</div>' : '') +
      '    <button class="btn primary" id="lukeNext">' + (g.done ? '새 판 →' : '🔄 새로 섞기') + '</button>' +
      '  </div>' +
      '</div>';

    if (g.done && !g.awarded) {
      g.awarded = true;
      App.award('logic', 'luke', g.id);
      App.confetti(26, { emojis: ['✨', '⭐', '💜', '🦄', '🧩'] });
    }

    body.querySelectorAll('.luke-tile').forEach(function (t) {
      t.addEventListener('click', function () {
        if (g.done) return;
        const id = t.getAttribute('data-tile-id');
        App.sfx('tap');
        L.luke.sel = (L.luke.sel === id) ? null : id;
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
          bump(cell);
          const msg = document.getElementById('lukeMsg');
          if (msg) msg.textContent = '먼저 아래에서 타일을 골라 봐! 👇';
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
          if (L.luke.wrong.indexOf(L.luke.sel) === -1) L.luke.wrong.push(L.luke.sel);
          bump(cell);
          const msg = document.getElementById('lukeMsg');
          if (msg) msg.textContent = '음, 다른 타일을 찾아볼까? 🤔';
        }
      });
    });
    document.getElementById('lukeNext').addEventListener('click', function () {
      App.sfx('tap');
      newLukeRound();
      renderLuke(body);
    });
  }

  /* ================= 패턴 ================= */
  function tokenBySpec(family, spec) {
    // family: 'color' | 'shape'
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
      // 마지막 칸이 ? : seqSpecs[0..3] 보여주고 seqSpecs[4]가 답
      answer = tokenBySpec(family, seqSpecs[4]);
      seq = seqSpecs.slice(0, 4).map(function (s) { return tokenBySpec(family, s); });
      id = 'pat-' + type + '-' + family + '-' + seqSpecs.join(',');
      tries++;
    } while (done.indexOf(id) !== -1 && tries < 60);

    // 보기 3개
    const pool = family === 'color'
      ? D.PATTERN_COLORS.map(function (c) { return tokenBySpec('color', c.id); })
      : D.PATTERN_SHAPES.map(function (s) { return tokenBySpec('shape', s); });
    const distract = App.shuffle(pool.filter(function (t) { return t.id !== answer.id; })).slice(0, 2);
    L.pattern = { family: family, type: type, seq: seq, answer: answer, options: App.shuffle([answer].concat(distract)), id: id };
    L.patternSolved = null;
    L.patternWrong = [];
  }

  function patTileHTML(tok, extraCls, isQ) {
    if (isQ) return '<div class="pat-tile q ' + (extraCls || '') + '">?</div>';
    const inner = tok.type === 'color'
      ? '<span class="luke-dot" style="background:' + tok.color + '"></span>'
      : App.shapeSVG(tok.shape, tok.color, 50);
    return '<div class="pat-tile ' + (extraCls || '') + '">' + inner + '</div>';
  }

  function renderPattern(body) {
    if (!L.pattern) newPattern();
    const p = L.pattern;
    const solved = !!L.patternSolved;
    const typeKo = p.type === 'AB' ? '두 개가 번갈아' : p.type === 'AAB' ? '둘, 하나 번갈아' : '셋이 돌아가며';
    body.innerHTML =
      '<div class="panel pattern-panel">' +
      '  <div class="pattern-top">' +
      '    <p class="hint">🔮 ' + typeKo + ' 나오는 <b>무늬</b>야! <b>?</b>에 들어갈 다음 무늬를 골라 봐!</p>' +
      '    <button class="btn soft small" id="patHear">🔊 다시 보기</button>' +
      '  </div>' +
      '  <div class="pattern-seq">' +
      p.seq.map(function (t) { return patTileHTML(t); }).join('') +
      (solved ? patTileHTML(p.answer, 'answer-pop', false) : patTileHTML(null, '', true)) +
      '  </div>' +
      '  <div class="pattern-opts">' +
      p.options.map(function (t) {
        const isAns = t.id === p.answer.id;
        return '<button class="pattern-opt' + (solved && isAns ? ' correct' : '') + (L.patternWrong.indexOf(t.id) !== -1 ? ' wrong' : '') + '" data-token-id="' + t.id + '"' + (isAns ? ' data-correct="1"' : '') + (solved ? ' disabled' : '') + '>' +
          (t.type === 'color' ? '<span class="luke-dot" style="background:' + t.color + '"></span>' : App.shapeSVG(t.shape, t.color, 54)) +
          '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="pattern-msg" id="patMsg">' + (solved ? '🎉 정답! 다음 무늬는 ' + App.esc(p.answer.name) + ' !' : '어떤 무늬가 반복되는지 살펴봐 👀') + '</div>' +
      '</div>';

    const hear = document.getElementById('patHear');
    hear.addEventListener('click', function () {
      bump(hear);
      const names = p.seq.map(function (t) { return t.name; });
      App.speak(names.join(', ') + ', 그다음은?', 'ko-KR', { rate: 0.85 });
    });

    body.querySelectorAll('.pattern-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (L.patternSolved) return;
        const tid = btn.getAttribute('data-token-id');
        if (tid === p.answer.id) {
          L.patternSolved = tid;
          App.sfx('pop');
          App.speak(p.answer.name, 'ko-KR', { rate: 0.85 });
          App.award('logic', 'pattern', p.id);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔮'] });
          renderPattern(body);
          clearTimeout(patTimer);
          patTimer = setTimeout(function () {
            if (L.sub !== 'pattern' || !document.getElementById('logicBody')) return;
            newPattern();
            renderPattern(body);
          }, 1100);
        } else {
          App.sfx('wrong');
          if (L.patternWrong.indexOf(tid) === -1) L.patternWrong.push(tid);
          bump(btn);
          btn.classList.add('wrong');
          btn.disabled = true;
          const msg = document.getElementById('patMsg');
          if (msg) msg.textContent = '아쉬워! 무늬가 어떻게 반복되는지 다시 봐! 👀';
        }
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
      '    <div class="sb-title">🔺 ' + App.esc(board.name) + ' — 같은 모양을 콕콕 채워 봐!</div>' +
      '    <div class="lgshape-board" style="grid-template-columns:repeat(' + board.grid[0].length + ',1fr)">' +
      board.grid.map(function (row, r) {
        return row.map(function (c, col) {
          if (!c) return '<div class="lgshape-cell empty"></div>';
          const id = r + '-' + col;
          const isF = !!filled[id];
          return '<button class="lgshape-cell shape-cell' + (isF ? ' filled' : '') + '" data-shape="' + c + '" data-id="' + id + '" data-filled="' + (isF ? '1' : '0') + '"' + (isF ? ' disabled' : '') + '>' +
            App.shapeSVG(c === 'C' ? 'circle' : c === 'T' ? 'triangle' : 'square', isF ? SHAPE_FILL[c] : '#EDE4FF', isF ? 56 : 56) +
            '</button>';
        }).join('');
      }).join('') +
      '    </div>' +
      '  </div>' +
      '  <div class="panel lgshape-side">' +
      '    <div class="sb-pal-title">모양을 고르고 → 같은 모양 칸을 눌러!</div>' +
      '    <div class="shape-palette">' +
      SHAPE_ORDER.map(function (s) {
        const shape = s === 'C' ? 'circle' : s === 'T' ? 'triangle' : 'square';
        const ko = s === 'C' ? '동그라미' : s === 'T' ? '세모' : '네모';
        return '<button class="shape-btn' + (L.shapesSel === s ? ' active' : '') + (remaining[s] === 0 ? ' done' : '') + '" data-shape="' + s + '">' +
          App.shapeSVG(shape, SHAPE_FILL[s], 48) + '<span>' + ko + '</span><b>' + remaining[s] + '</b></button>';
      }).join('') +
      '    </div>' +
      '    <div class="sb-info" id="lgShapeInfo">' + (done ? '🎉 도형 퍼즐 완성! 조각 ' + total + '개!' : '채운 조각 ' + filledCount + ' / ' + total) + '</div>' +
      '    <div class="sb-actions">' +
      '      <button class="btn soft" id="lgShapeReset">🔄 다시</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    if (done && !L.shapesAwarded) {
      L.shapesAwarded = true;
      App.award('logic', 'shapes', 'shapeboard-' + key);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🔺'] });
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
          const info = document.getElementById('lgShapeInfo');
          if (info) info.textContent = '다른 모양이야! 같은 모양 칸을 찾아볼까? 🤔';
        }
      });
    });
    document.getElementById('lgShapeReset').addEventListener('click', function () {
      App.sfx('tap');
      L.shapesFilled = {}; L.shapesAwarded = false;
      renderShapeBoard(body);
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
    body.innerHTML =
      '<div class="panel odd-panel">' +
      '  <p class="hint">똑같은 그림 사이에 <b>하나만 다른 그림</b>이 숨어 있어! 찾아서 눌러 봐! 🔍</p>' +
      '  <div class="odd-grid">' +
      o.items.map(function (e, i) {
        const isOdd = i === o.oddIdx;
        return '<button class="odd-card' + (o.solved && isOdd ? ' correct' : '') + (L.oddWrong.indexOf(i) !== -1 ? ' wrong' : '') + '" data-idx="' + i + '"' + (isOdd ? ' data-correct="1"' : '') + (o.solved ? ' disabled' : '') + '>' + e + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="odd-msg" id="oddMsg">' + (o.solved ? '🎉 찾았다! 바로 이 그림이야!' : '잘 살펴봐! 👀') + '</div>' +
      '</div>';

    body.querySelectorAll('.odd-card').forEach(function (c) {
      c.addEventListener('click', function () {
        if (o.solved) return;
        const idx = parseInt(c.getAttribute('data-idx'), 10);
        if (idx === o.oddIdx) {
          o.solved = true;
          App.sfx('pop');
          App.speak('찾았다!', 'ko-KR', { rate: 0.85 });
          App.award('logic', 'odd', o.id);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔍'] });
          renderOdd(body);
          clearTimeout(oddTimer);
          oddTimer = setTimeout(function () {
            if (L.sub !== 'odd' || !document.getElementById('logicBody')) return;
            L.odd = null;
            renderOdd(body);
          }, 1050);
        } else {
          App.sfx('wrong');
          if (L.oddWrong.indexOf(idx) === -1) L.oddWrong.push(idx);
          bump(c);
          c.classList.add('wrong');
          const msg = document.getElementById('oddMsg');
          if (msg) msg.textContent = '그건 똑같은 그림이야! 하나만 다른 걸 찾아봐 🔍';
        }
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
    const allMatched = g.deck.every(function (c) { return c.matched; });
    body.innerHTML =
      '<div class="panel memory-panel">' +
      '  <div class="memory-top">' +
      '    <p class="hint">카드를 뒤집어서 <b>같은 그림 2장</b>을 찾아! 🧠</p>' +
      '    <button class="btn soft small" id="memReset">🔄 새로 섞기</button>' +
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
      '  <div class="memory-msg" id="memMsg">' + (allMatched ? '🎉 4쌍을 모두 찾았어요! 기억력 최고!' : '카드 2장을 뒤집어서 같은 그림을 찾아봐!') + '</div>' +
      '</div>';

    if (allMatched && !L.memoryAwarded) {
      L.memoryAwarded = true;
      App.award('logic', 'memory', g.id);
      App.confetti(22, { emojis: ['✨', '⭐', '💜', '🧠'] });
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
              if (L.sub === 'memory' && document.getElementById('logicBody')) renderMemory(body);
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
      newMemory();
      renderMemory(body);
    });
  }

  Views.logic = { render: render };
})();
