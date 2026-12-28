/* 🦄 서연이 유니콘 공부 — 한글 놀이 (소리 · 조합 · 따라쓰기 · 따라 읽기) */
(function () {
  'use strict';
  const App = window.App, Views = window.Views;

  const CONS_SAY = { 'ㄱ': '그', 'ㄴ': '느', 'ㄷ': '드', 'ㄹ': '르', 'ㅁ': '므', 'ㅂ': '브', 'ㅅ': '스', 'ㅇ': '응', 'ㅈ': '즈', 'ㅊ': '츠', 'ㅋ': '크', 'ㅌ': '트', 'ㅍ': '프', 'ㅎ': '흐' };
  const VOW_SAY = { 'ㅏ': '아', 'ㅓ': '어', 'ㅗ': '오', 'ㅜ': '우', 'ㅡ': '으', 'ㅣ': '이', 'ㅕ': '여' };

  const H = {
    sub: 'combo',
    week: null,
    comboIdx: 0, comboSel: { c: false, v: false }, comboMerged: false,
    traceIdx: 0, pen: 'purple',
    readIdx: 0, heard: {}
  };
  let traceRO = null;
  let mergeTimer = null;
  let readTimer = null;

  const SUBS = [
    { k: 'sound', l: '🔊 소리' },
    { k: 'combo', l: '🧩 조합 놀이' },
    { k: 'trace', l: '✏️ 따라쓰기' },
    { k: 'read', l: '📖 따라 읽기' }
  ];

  function hg() { return App.weekData().hangul; }

  function traceItems() {
    const combos = hg().combos || [];
    return (hg().trace || []).map(function (t) {
      if (typeof t === 'string') {
        const c = combos.find(function (x) { return x.result === t; });
        return { char: t, parts: c ? (c.c + ' + ' + c.v) : '', name: false };
      }
      return { char: t.char, parts: t.parts || '', name: !!t.name };
    });
  }

  function bump(el) {
    if (!el) return;
    el.classList.remove('bumped');
    void el.offsetWidth;
    el.classList.add('bumped');
  }

  function render(root) {
    if (H.week !== App.state.week) {
      H.week = App.state.week;
      H.comboIdx = 0; H.comboSel = { c: false, v: false }; H.comboMerged = false;
      H.traceIdx = 0; H.readIdx = 0; H.heard = {};
    }
    const w = App.weekData();
    root.innerHTML =
      '<section class="area-view area-hangul" data-area="hangul">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge hangul-badge">가</span>' +
      '      <div class="ah-titles">' +
      '        <h2>한글 놀이 <small>' + w.label + ' · ' + App.esc(w.title) + '</small></h2>' +
      '        <p class="ah-desc">' + App.esc(w.hangul.desc) + '</p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="hangul">' + App.chipsHTML('hangul') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      SUBS.map(function (s) {
        return '<button class="sub-tab' + (H.sub === s.k ? ' active' : '') + '" data-sub="' + s.k + '" role="tab" aria-selected="' + (H.sub === s.k) + '">' + s.l + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="area-body" id="hangulBody"></div>' +
      '</section>';

    root.querySelectorAll('.sub-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        if (H.sub === b.getAttribute('data-sub')) return;
        App.sfx('tap');
        H.sub = b.getAttribute('data-sub');
        root.querySelectorAll('.sub-tab').forEach(function (x) {
          x.classList.toggle('active', x === b);
          x.setAttribute('aria-selected', x === b ? 'true' : 'false');
        });
        renderSub();
      });
    });
    renderSub();
  }

  function bodyEl() { return document.getElementById('hangulBody'); }

  function renderSub() {
    if (traceRO) { try { traceRO.disconnect(); } catch (e) { } traceRO = null; }
    clearTimeout(mergeTimer); clearTimeout(readTimer);
    const body = bodyEl();
    if (!body) return;
    body.className = 'area-body sub-' + H.sub;
    if (H.sub === 'sound') renderSound(body);
    else if (H.sub === 'combo') renderCombo(body);
    else if (H.sub === 'trace') renderTrace(body);
    else renderRead(body);
  }

  /* ================= 소리 ================= */
  function renderSound(body) {
    const data = hg();
    const done = App.doneList('hangul', 'sound');
    body.innerHTML =
      '<div class="panel sound-panel">' +
      '  <p class="hint">큰 글자를 눌러 소리를 들어 봐! 👂 <span class="hint-sub">소리 카드를 누를 때마다 별 ⭐ +1</span></p>' +
      '  <div class="sound-grid">' +
      data.sounds.map(function (s) {
        return '<button class="sound-card' + (s.type === 'v' ? ' is-vowel' : '') + (done.indexOf(s.char) !== -1 ? ' done' : '') + '" data-char="' + s.char + '">' +
          '<span class="sc-char">' + s.char + '</span>' +
          '<span class="sc-say">' + s.say + '</span>' +
          '<span class="sc-word"><span class="sc-emoji">' + s.emoji + '</span>' + s.word + '</span>' +
          '<span class="sc-check">✓</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '</div>';
    body.querySelectorAll('.sound-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const ch = btn.getAttribute('data-char');
        const s = data.sounds.find(function (x) { return x.char === ch; });
        if (!s) return;
        bump(btn);
        App.speak(s.say + ', ' + s.word, 'ko-KR', { rate: 0.82 });
        App.award('hangul', 'sound', ch);
        btn.classList.add('done');
      });
    });
  }

  /* ================= 조합 놀이 ================= */
  function renderCombo(body) {
    const combos = hg().combos;
    if (H.comboIdx >= combos.length) H.comboIdx = 0;
    const cur = combos[H.comboIdx];
    const done = App.doneList('hangul', 'combo');
    body.innerHTML =
      '<div class="panel combo-panel">' +
      '  <div class="combo-chips">' +
      combos.map(function (c, i) {
        return '<button class="combo-chip' + (i === H.comboIdx ? ' active' : '') + (done.indexOf(c.result) !== -1 ? ' done' : '') + '" data-idx="' + i + '">' + c.result + '<i>✓</i></button>';
      }).join('') +
      '  </div>' +
      '  <div class="combo-stage' + (H.comboMerged ? ' merged' : '') + '">' +
      '    <button class="combo-card c-card' + (H.comboSel.c ? ' sel' : '') + '" data-part="c"><span>' + cur.c + '</span><small>자음</small></button>' +
      '    <span class="combo-op">+</span>' +
      '    <button class="combo-card v-card' + (H.comboSel.v ? ' sel' : '') + '" data-part="v"><span>' + cur.v + '</span><small>모음</small></button>' +
      '    <span class="combo-op eq">=</span>' +
      '    <div class="combo-result' + (H.comboMerged ? ' show' : '') + '" id="comboResult">' + (H.comboMerged ? cur.result : '?') + '</div>' +
      '  </div>' +
      '  <div class="combo-guide" id="comboGuide">' +
      (H.comboMerged ? '🎉 짠! ' + cur.c + ' + ' + cur.v + ' = ' + cur.result + ' !' : '두 글자를 하나씩 눌러 합쳐 봐! (' + cur.c + ' + ' + cur.v + ')') +
      '  </div>' +
      '  <div class="combo-actions">' +
      '    <button class="btn soft" id="comboAgain">🔄 다시</button>' +
      '    <button class="btn soft" id="comboHear"' + (H.comboMerged ? '' : ' disabled') + '>🔊 ' + cur.result + ' 듣기</button>' +
      '    <button class="btn primary" id="comboNext">다음 글자 →</button>' +
      '  </div>' +
      '</div>';

    const cBtn = body.querySelector('.c-card');
    const vBtn = body.querySelector('.v-card');

    function pick(part) {
      if (H.comboMerged) return;
      if (part === 'c') {
        if (!H.comboSel.c) { H.comboSel.c = true; cBtn.classList.add('sel'); bump(cBtn); App.speak(CONS_SAY[cur.c] || cur.c, 'ko-KR', { rate: 0.8 }); }
        else App.speak(CONS_SAY[cur.c] || cur.c, 'ko-KR', { rate: 0.8 });
      } else {
        if (!H.comboSel.v) { H.comboSel.v = true; vBtn.classList.add('sel'); bump(vBtn); App.speak(VOW_SAY[cur.v] || cur.v, 'ko-KR', { rate: 0.8 }); }
        else App.speak(VOW_SAY[cur.v] || cur.v, 'ko-KR', { rate: 0.8 });
      }
      if (H.comboSel.c && H.comboSel.v) {
        clearTimeout(mergeTimer);
        mergeTimer = setTimeout(function () {
          H.comboMerged = true;
          App.sfx('pop');
          App.speak(cur.result, 'ko-KR', { rate: 0.78 });
          App.award('hangul', 'combo', cur.result);
          App.confetti(14, { emojis: ['✨', '💜', '⭐'] });
          renderCombo(body);
        }, 380);
      }
    }
    cBtn.addEventListener('click', function () { pick('c'); });
    vBtn.addEventListener('click', function () { pick('v'); });

    body.querySelectorAll('.combo-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const idx = parseInt(chip.getAttribute('data-idx'), 10) || 0;
        App.sfx('tap');
        H.comboIdx = idx; H.comboSel = { c: false, v: false }; H.comboMerged = false;
        renderCombo(body);
        const cc = hg().combos[idx];
        if (cc) App.speak(cc.result, 'ko-KR', { rate: 0.8 });
      });
    });
    const again = document.getElementById('comboAgain');
    if (again) again.addEventListener('click', function () {
      App.sfx('tap');
      H.comboSel = { c: false, v: false }; H.comboMerged = false;
      renderCombo(body);
    });
    const hear = document.getElementById('comboHear');
    if (hear) hear.addEventListener('click', function () {
      bump(hear);
      App.speak(cur.result, 'ko-KR', { rate: 0.78 });
    });
    const next = document.getElementById('comboNext');
    if (next) next.addEventListener('click', function () {
      App.sfx('tap');
      H.comboIdx = (H.comboIdx + 1) % combos.length;
      H.comboSel = { c: false, v: false }; H.comboMerged = false;
      renderCombo(body);
    });
  }

  /* ================= 따라쓰기 ================= */
  function renderTrace(body) {
    const items = traceItems();
    if (H.traceIdx >= items.length) H.traceIdx = 0;
    const cur = items[H.traceIdx];
    const done = App.doneList('hangul', 'trace');
    const isDone = done.indexOf(cur.char) !== -1;

    body.innerHTML =
      '<div class="trace-wrap">' +
      '  <div class="trace-stage panel">' +
      '    <div class="trace-topline">' +
      '      <span class="trace-parts">' + cur.char + ' <b>=</b> ' + App.esc(cur.parts) + '</span>' +
      '      <button class="btn soft small" id="traceHear">🔊 소리</button>' +
      '    </div>' +
      '    <div class="trace-canvas-wrap">' +
      '      <canvas id="traceCanvas" class="trace-canvas" aria-label="' + cur.char + ' 따라쓰기"></canvas>' +
      '      <div class="trace-success" id="traceSuccess">참 잘했어요! ⭐</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="trace-side panel">' +
      '    <div class="trace-chips">' +
      items.map(function (it, i) {
        return '<button class="trace-chip' + (i === H.traceIdx ? ' active' : '') + (done.indexOf(it.char) !== -1 ? ' done' : '') + (it.name ? ' is-name' : '') + '" data-idx="' + i + '">' + it.char + '</button>';
      }).join('') +
      '    </div>' +
      '    <div class="ts-label">✏️ 펜 색을 골라 봐</div>' +
      '    <div class="pen-row">' +
      App.PENS.map(function (p) {
        return '<button class="pen-btn' + (p.id === H.pen ? ' active' : '') + '" data-pen="' + p.id + '" title="' + p.name + '">' +
          '<span class="pen-dot pen-' + p.id + '"></span><small>' + p.name + '</small></button>';
      }).join('') +
      '    </div>' +
      '    <div class="trace-actions">' +
      '      <button class="btn soft" id="traceClear">🧽 지우기</button>' +
      '      <button class="btn primary big" id="traceCheck">다 썼어요! ⭐</button>' +
      '    </div>' +
      '    <div class="trace-msg" id="traceMsg">' + (isDone ? '⭐ 오늘 이 글자를 멋지게 썼어요!' : '연한 보라 글자를 손가락으로 따라 써 보세요!') + '</div>' +
      '    <button class="btn soft" id="traceNext">다음 글자 →</button>' +
      '  </div>' +
      '</div>';

    /* --- 캔버스 세팅 --- */
    const canvas = document.getElementById('traceCanvas');
    const wrap = canvas.parentElement;
    const msg = document.getElementById('traceMsg');
    const successEl = document.getElementById('traceSuccess');
    const strokes = [];
    let curStroke = null, drawing = false, activeId = null;
    let W = 0, Hh = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    function drawGuide(ctx) {
      const fs = Math.round(Math.min(W, Hh) * 0.74);
      ctx.save();
      ctx.font = '900 ' + fs + 'px "Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cx = W / 2, cy = Hh / 2 + fs * 0.02;
      ctx.fillStyle = 'rgba(139,92,246,0.13)';
      ctx.fillText(cur.char, cx, cy);
      ctx.lineWidth = Math.max(3, fs * 0.014);
      ctx.strokeStyle = 'rgba(139,92,246,0.42)';
      ctx.setLineDash([fs * 0.045, fs * 0.03]);
      ctx.lineJoin = 'round';
      ctx.strokeText(cur.char, cx, cy);
      ctx.restore();
    }

    function drawStrokes(ctx) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const lw = Math.max(10, Math.round(W * 0.04));
      ctx.lineWidth = lw;
      strokes.forEach(function (st) {
        if (!st.pts.length) return;
        if (st.pen === 'rainbow') {
          if (st.pts.length === 1) {
            ctx.fillStyle = 'hsl(280 85% 65%)';
            ctx.beginPath(); ctx.arc(st.pts[0].x, st.pts[0].y, lw / 2, 0, Math.PI * 2); ctx.fill();
            return;
          }
          let dist = 0;
          for (let i = 1; i < st.pts.length; i++) {
            dist += Math.hypot(st.pts[i].x - st.pts[i - 1].x, st.pts[i].y - st.pts[i - 1].y);
            ctx.strokeStyle = 'hsl(' + Math.round((dist * 0.9) % 360) + ' 88% 62%)';
            ctx.beginPath();
            ctx.moveTo(st.pts[i - 1].x, st.pts[i - 1].y);
            ctx.lineTo(st.pts[i].x, st.pts[i].y);
            ctx.stroke();
          }
        } else {
          const p = App.PENS.find(function (x) { return x.id === st.pen; }) || App.PENS[0];
          ctx.strokeStyle = p.color;
          if (st.pts.length === 1) {
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(st.pts[0].x, st.pts[0].y, lw / 2, 0, Math.PI * 2); ctx.fill();
            return;
          }
          ctx.beginPath();
          ctx.moveTo(st.pts[0].x, st.pts[0].y);
          for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i].x, st.pts[i].y);
          ctx.stroke();
        }
      });
    }

    function redraw() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hh);
      drawGuide(ctx);
      drawStrokes(ctx);
    }

    function resize() {
      const r = wrap.getBoundingClientRect();
      W = Math.max(150, Math.round(r.width));
      Hh = Math.max(150, Math.round(r.height));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(Hh * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = Hh + 'px';
      redraw();
    }

    function pt(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (drawing) return;
      if (msg.classList.contains('warn')) {
        msg.classList.remove('warn');
        msg.textContent = '다 썼으면 「다 썼어요! ⭐」를 눌러 봐!';
      }
      drawing = true;
      activeId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
      curStroke = { pen: H.pen, pts: [pt(e)] };
      strokes.push(curStroke);
      redraw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drawing || e.pointerId !== activeId || !curStroke) return;
      e.preventDefault();
      const p = pt(e);
      const last = curStroke.pts[curStroke.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 1.1) return;
      curStroke.pts.push(p);
      redraw();
    });
    function endStroke(e) {
      if (e.pointerId !== activeId) return;
      drawing = false; activeId = null; curStroke = null;
    }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    resize();
    if (typeof ResizeObserver !== 'undefined') {
      traceRO = new ResizeObserver(function () { resize(); });
      traceRO.observe(wrap);
    }

    function drawnStats() {
      let len = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, n = 0;
      strokes.forEach(function (st) {
        st.pts.forEach(function (p, i) {
          n++;
          if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
          if (i > 0) len += Math.hypot(p.x - st.pts[i - 1].x, p.y - st.pts[i - 1].y);
        });
      });
      return { len: len, w: n ? maxX - minX : 0, h: n ? maxY - minY : 0, n: n };
    }

    /* --- 이벤트 --- */
    body.querySelectorAll('.pen-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        H.pen = b.getAttribute('data-pen');
        body.querySelectorAll('.pen-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        App.sfx('tap');
      });
    });
    body.querySelectorAll('.trace-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        const idx = parseInt(b.getAttribute('data-idx'), 10) || 0;
        App.sfx('tap');
        H.traceIdx = idx;
        renderTrace(body);
      });
    });
    const hear = document.getElementById('traceHear');
    hear.addEventListener('click', function () {
      bump(hear);
      App.speak(cur.char, 'ko-KR', { rate: 0.75 });
    });
    const clearBtn = document.getElementById('traceClear');
    clearBtn.addEventListener('click', function () {
      strokes.length = 0;
      redraw();
      App.sfx('tap');
      successEl.classList.remove('show');
      msg.textContent = '깨끗이 지웠어! 다시 따라 써 보자 ✏️';
    });
    const checkBtn = document.getElementById('traceCheck');
    checkBtn.addEventListener('click', function () {
      const st = drawnStats();
      const okLen = st.len >= Math.min(W, Hh) * 0.7;
      const okBox = st.w >= W * 0.22 && st.h >= Hh * 0.22;
      if (!(okLen && okBox)) {
        App.sfx('wrong');
        bump(clearBtn);
        wrap.classList.remove('shake');
        void wrap.offsetWidth;
        wrap.classList.add('shake');
        msg.textContent = '조금 더 글자 모양을 따라 써 볼까? ✏️ (연한 보라 선 위를 쭉-)';
        msg.classList.add('warn');
        return;
      }
      msg.classList.remove('warn');
      const res = App.award('hangul', 'trace', cur.char);
      successEl.classList.add('show');
      App.confetti(18, { emojis: ['✨', '⭐', '💜', '✏️'] });
      msg.textContent = res.fresh ? '참 잘했어요! 별 ⭐ +1' : '또 써 봤구나! 정말 멋져 💜';
      const chip = body.querySelector('.trace-chip[data-idx="' + H.traceIdx + '"]');
      if (chip) chip.classList.add('done');
    });
    const nextBtn = document.getElementById('traceNext');
    nextBtn.addEventListener('click', function () {
      App.sfx('tap');
      H.traceIdx = (H.traceIdx + 1) % items.length;
      renderTrace(body);
    });
  }

  /* ================= 따라 읽기 ================= */
  function renderRead(body) {
    const items = hg().read;
    if (H.readIdx >= items.length) H.readIdx = 0;
    const cur = items[H.readIdx];
    const done = App.doneList('hangul', 'read');
    const isDone = done.indexOf(cur.text) !== -1;
    const heard = !!H.heard[cur.text] || isDone;
    body.innerHTML =
      '<div class="panel read-panel">' +
      '  <div class="read-dots">' +
      items.map(function (it, i) {
        return '<span class="rdot' + (done.indexOf(it.text) !== -1 ? ' done' : '') + (i === H.readIdx ? ' cur' : '') + '"></span>';
      }).join('') +
      '  </div>' +
      '  <div class="read-emoji">' + cur.emoji + '</div>' +
      '  <div class="read-word">' + App.esc(cur.text) + '</div>' +
      '  <div class="read-sub">' + App.esc(cur.sub) + '</div>' +
      '  <div class="read-actions">' +
      '    <button class="btn soft big" id="readListen">🔊 소리 듣기</button>' +
      '    <button class="btn primary big' + (heard ? ' ready' : '') + '" id="readDone">🙋 읽었어요!</button>' +
      '  </div>' +
      '  <div class="read-msg" id="readMsg">' + (isDone ? '⭐ 오늘 이 글자를 읽었어요!' : heard ? '이제 소리 내어 따라 읽고 눌러 봐!' : '먼저 🔊 소리를 듣고 따라 읽어 보자!') + '</div>' +
      '</div>';

    const listen = document.getElementById('readListen');
    const doneBtn = document.getElementById('readDone');
    const msg = document.getElementById('readMsg');
    listen.addEventListener('click', function () {
      bump(listen);
      H.heard[cur.text] = true;
      App.speak(cur.text, 'ko-KR', { rate: 0.72 });
      doneBtn.classList.add('ready');
      msg.textContent = '이제 소리 내어 따라 읽고 눌러 봐!';
    });
    doneBtn.addEventListener('click', function () {
      if (!H.heard[cur.text] && !App.doneList('hangul', 'read').includes(cur.text)) {
        App.sfx('wrong');
        msg.textContent = '먼저 🔊 소리를 들어 볼까?';
        bump(listen);
        return;
      }
      bump(doneBtn);
      App.speak(cur.text, 'ko-KR', { rate: 0.72 });
      const res = App.award('hangul', 'read', cur.text);
      msg.textContent = res.fresh ? '참 잘 읽었어요! 별 ⭐ +1' : '또 읽었구나! 최고예요 💜';
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '📖'] });
      const dots = body.querySelectorAll('.rdot');
      if (dots[H.readIdx]) dots[H.readIdx].classList.add('done');
      clearTimeout(readTimer);
      readTimer = setTimeout(function () {
        if (!document.getElementById('hangulBody') || H.sub !== 'read') return;
        H.readIdx = (H.readIdx + 1) % items.length;
        renderRead(body);
      }, 1100);
    });
  }

  Views.hangul = { render: render };
})();
