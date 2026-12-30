/* 🦄 서연이 유니콘 공부 v3 — 한글 놀이 (듣고 따라하기: 소리 · 조합 · 쓰기 · 읽기 + 같은 과목 자동 다음!) */
(function () {
  'use strict';
  const App = window.App, Views = window.Views;

  const CONS_SAY = { 'ㄱ': '그', 'ㄴ': '느', 'ㄷ': '드', 'ㄹ': '르', 'ㅁ': '므', 'ㅂ': '브', 'ㅅ': '스', 'ㅇ': '응', 'ㅈ': '즈', 'ㅊ': '츠', 'ㅋ': '크', 'ㅌ': '트', 'ㅍ': '프', 'ㅎ': '흐' };
  const VOW_SAY = { 'ㅏ': '아', 'ㅓ': '어', 'ㅗ': '오', 'ㅜ': '우', 'ㅡ': '으', 'ㅣ': '이', 'ㅕ': '여' };
  const AUTO_MS = 1250;      /* 같은 활동 안에서 다음 문제로 자동 넘김 (~1.2초) */
  const QUEST_MS = 1250;     /* 퀘스트 완료 → 반짝 후 같은 과목 다음 퀘스트로 */
  const AUTO_SPEAK_MS = 260; /* 새 문제가 뜬 뒤 소리 자동 재생까지 */

  const H = {
    sub: 'combo',
    week: null,
    soundIdx: 0,
    comboIdx: 0, comboSel: { c: false, v: false }, comboMerged: false,
    traceIdx: 0, pen: 'purple',
    readIdx: 0, heard: {}
  };
  let traceRO = null;
  let mergeTimer = null, readTimer = null, soundTimer = null, comboAutoTimer = null, traceTimer = null, speakT = null;

  const SUBS = [
    { k: 'sound', ic: '🔊' },
    { k: 'combo', ic: '🧩' },
    { k: 'trace', ic: '✏️' },
    { k: 'read', ic: '📖' }
  ];

  function hg() { return App.levelData().hangul; }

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
  function nudge(el) {
    if (!el) return;
    el.classList.remove('nudge');
    void el.offsetWidth;
    el.classList.add('nudge');
    setTimeout(function () { el.classList.remove('nudge'); }, 600);
  }
  function alive() { return App.tab === 'hangul' && !!document.getElementById('hangulBody'); }
  function stopSpeakT() { clearTimeout(speakT); speakT = null; }
  /* 퀘스트에서 넘어온 목표(아이템/활동)를 그 화면에 세팅 */
  function applyPending() {
    const p = App.pendingFor('hangul');
    if (!p) return;
    App.consumePending();
    if (p.sub) H.sub = p.sub;
    if (p.sub === 'sound' && p.item) {
      const i = hg().sounds.findIndex(function (s) { return s.char === p.item; });
      if (i >= 0) H.soundIdx = i;
    } else if (p.sub === 'combo' && p.item) {
      const i = hg().combos.findIndex(function (c) { return c.result === p.item; });
      if (i >= 0) { H.comboIdx = i; H.comboSel = { c: false, v: false }; H.comboMerged = false; }
    } else if (p.sub === 'trace' && p.item) {
      const i = traceItems().findIndex(function (t) { return t.char === p.item; });
      if (i >= 0) H.traceIdx = i;
    } else if (p.sub === 'read' && p.item) {
      const i = hg().read.findIndex(function (t) { return t.text === p.item; });
      if (i >= 0) H.readIdx = i;
    }
  }

  function render(root) {
    if (H.week !== App.state.lv) {
      H.week = App.state.lv;
      H.sub = 'combo';
      H.soundIdx = 0;
      H.comboIdx = 0; H.comboSel = { c: false, v: false }; H.comboMerged = false;
      H.traceIdx = 0; H.readIdx = 0; H.heard = {};
    }
    applyPending();
    root.innerHTML =
      '<section class="area-view area-hangul" data-area="hangul">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge hangul-badge">가</span>' +
      '      <h2>한글</h2>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="hangul">' + App.chipsHTML('hangul') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      SUBS.map(function (s) {
        return '<button class="sub-tab' + (H.sub === s.k ? ' active' : '') + '" data-sub="' + s.k + '" role="tab" aria-selected="' + (H.sub === s.k) + '"><span class="st-ic">' + s.ic + '</span><span class="st-lb" aria-hidden="true"> </span></button>';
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
    clearTimeout(mergeTimer); clearTimeout(readTimer); clearTimeout(soundTimer); clearTimeout(comboAutoTimer); clearTimeout(traceTimer);
    stopSpeakT();
    /* 끝난 판으로 다시 들어오면 새 판으로 (자동 넘김 중에 나갔던 경우) */
    if (H.sub === 'combo' && H.comboMerged) {
      H.comboIdx = (H.comboIdx + 1) % hg().combos.length;
      H.comboSel = { c: false, v: false }; H.comboMerged = false;
    }
    const body = bodyEl();
    if (!body) return;
    body.className = 'area-body sub-' + H.sub;
    if (H.sub === 'sound') renderSound(body);
    else if (H.sub === 'combo') renderCombo(body);
    else if (H.sub === 'trace') renderTrace(body);
    else renderRead(body);
  }

  /* ================= 소리 (① 항목 소리 → "소리를 따라 해 보세요." → 텀 → "다음을 눌러 주세요." + → 반짝) ================= */
  function renderSound(body) {
    const data = hg();
    const sounds = data.sounds;
    const done = App.doneList('hangul', 'sound');
    if (H.soundIdx >= sounds.length) H.soundIdx = 0;
    const cur = sounds[H.soundIdx];
    const sayText = cur.say; /* 화면에 보이는 것만: 소리 카드 화면(ㄱ + 기린 그림)에서는 "그"만 */
    body.innerHTML =
      '<div class="panel focus-panel sound-panel">' +
      '  <div class="focus-chips">' +
      sounds.map(function (s, i) {
        return '<button class="chip-btn sound-chip' + (s.type === 'v' ? ' is-vowel' : '') + (i === H.soundIdx ? ' active' : '') + (done.indexOf(s.char) !== -1 ? ' done' : '') + '" data-idx="' + i + '" aria-label="' + s.char + ' ' + s.word + '">' + s.char + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="focus-stage sound-focus' + (cur.type === 'v' ? ' is-vowel' : '') + '">' +
      '    <div class="fs-char" id="soundChar">' + cur.char + '</div>' +
      '    <div class="fs-say">' + cur.say + '</div>' +
      '    <div class="fs-word"><span class="fs-emoji">' + cur.emoji + '</span>' + cur.word + '</div>' +
      '    <button class="replay-btn" id="soundHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '  </div>' +
      '  <div class="focus-actions">' +
      '    <button class="btn soft round mini" id="soundPrev" aria-label="이전 글자">◀</button>' +
      '    <button class="btn check big" id="soundDone" aria-label="따라했어요">✓</button>' +
      '    <button class="btn arrow big" id="soundNext" aria-label="다음 글자">→</button>' +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: [sayText], kind: 'repeat', next: true, arrow: 'soundNext' });
    }
    playGuide();

    function go(idx) {
      clearTimeout(soundTimer);
      stopSpeakT();
      H.soundIdx = (idx + sounds.length) % sounds.length;
      renderSound(body);
    }
    const hear = document.getElementById('soundHear');
    hear.addEventListener('click', function () {
      bump(hear);
      playGuide();
    });
    const doneBtn = document.getElementById('soundDone');
    doneBtn.addEventListener('click', function () {
      bump(doneBtn);
      stopSpeakT();
      const res = App.award('hangul', 'sound', cur.char);
      App.confetti(14, { emojis: ['✨', '⭐', '💜'] });
      App.journey(res);
      App.praiseNext('soundNext');
    });
    body.querySelectorAll('.sound-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        App.sfx('tap');
        go(parseInt(c.getAttribute('data-idx'), 10) || 0);
      });
    });
    document.getElementById('soundPrev').addEventListener('click', function () { App.sfx('tap'); go(H.soundIdx - 1); });
    document.getElementById('soundNext').addEventListener('click', function () {
      App.sfx('tap');
      stopSpeakT();
      clearTimeout(soundTimer);
      /* ✓를 안 눌렀어도 화살표로 넘어가면 오늘 한 것으로 기록 */
      const res2 = App.award('hangul', 'sound', cur.char);
      App.journey(res2);
      App.nextStep(function () {
        H.soundIdx = (H.soundIdx + 1) % sounds.length;
        if (alive() && H.sub === 'sound') renderSound(body);
      });
    });
  }

  /* ================= 조합 놀이 =================
     화면에 보이는 두 글자만 들려줘요: ㄱ → "그", ㅏ → "아" → "소리를 따라 해 보세요."
     (전에는 ㄱ의 소리 카드 문구인 "그, 기린"이 나와서 화면(ㄱ+ㅏ=?)과 안 맞았어요)
     둘 다 누르면 합쳐져 "가" → 칭찬 → "다음을 눌러 주세요." + → 반짝 */
  function renderCombo(body) {
    const combos = hg().combos;
    if (H.comboIdx >= combos.length) H.comboIdx = 0;
    const cur = combos[H.comboIdx];
    const done = App.doneList('hangul', 'combo');
    const cSnd = CONS_SAY[cur.c] || cur.c;
    const vSnd = VOW_SAY[cur.v] || cur.v;
    body.innerHTML =
      '<div class="panel combo-panel">' +
      '  <div class="combo-chips">' +
      combos.map(function (c, i) {
        return '<button class="combo-chip' + (i === H.comboIdx ? ' active' : '') + (done.indexOf(c.result) !== -1 ? ' done' : '') + '" data-idx="' + i + '" aria-label="' + c.result + '">' + c.result + '<i>✓</i></button>';
      }).join('') +
      '  </div>' +
      '  <div class="combo-stage' + (H.comboMerged ? ' merged' : '') + '">' +
      '    <button class="combo-card c-card' + (H.comboSel.c ? ' sel' : '') + '" data-part="c" aria-label="' + cSnd + '"><span>' + cur.c + '</span><small>자음</small></button>' +
      '    <span class="combo-op">+</span>' +
      '    <button class="combo-card v-card' + (H.comboSel.v ? ' sel' : '') + '" data-part="v" aria-label="' + vSnd + '"><span>' + cur.v + '</span><small>모음</small></button>' +
      '    <span class="combo-op eq">=</span>' +
      '    <div class="combo-result' + (H.comboMerged ? ' show' : '') + '" id="comboResult">' + (H.comboMerged ? cur.result : '?') + '</div>' +
      '  </div>' +
      '  <div class="combo-guide' + (H.comboMerged ? ' ok' : '') + '" aria-hidden="true">' + (H.comboMerged ? '🎉' : '👆👆') + '</div>' +
      '  <div class="combo-actions">' +
      '    <button class="btn soft round mini" id="comboPrev" aria-label="이전 글자">◀</button>' +
      '    <button class="btn soft round mini" id="comboAgain" aria-label="다시">🔄</button>' +
      '    <button class="replay-btn" id="comboHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    <button class="btn arrow big" id="comboNext" aria-label="다음 글자">→</button>' +
      '  </div>' +
      '</div>';

    /* ① 새 글자가 뜨면 화면의 두 글자 소리: "그", "아" → "소리를 따라 해 보세요." */
    if (!H.comboMerged) App.guide({ say: [cSnd, vSnd], kind: 'repeat', next: false });

    const cBtn = body.querySelector('.c-card');
    const vBtn = body.querySelector('.v-card');

    function pick(part) {
      if (H.comboMerged) return;
      stopSpeakT();
      if (part === 'c') {
        if (!H.comboSel.c) { H.comboSel.c = true; cBtn.classList.add('sel'); bump(cBtn); }
        App.speak(cSnd, 'ko-KR', { rate: 0.8 });
      } else {
        if (!H.comboSel.v) { H.comboSel.v = true; vBtn.classList.add('sel'); bump(vBtn); }
        App.speak(vSnd, 'ko-KR', { rate: 0.8 });
      }
      if (H.comboSel.c && H.comboSel.v) {
        clearTimeout(mergeTimer);
        mergeTimer = setTimeout(function () {
          if (!alive() || H.sub !== 'combo') return;
          H.comboMerged = true;
          App.sfx('pop');
          const res = App.award('hangul', 'combo', cur.result);
          App.confetti(14, { emojis: ['✨', '💜', '⭐'] });
          renderCombo(body);
          App.journey(res);
          App.guide({ say: [cur.result], praise: true, next: true, arrow: 'comboNext' });
        }, 380);
      }
    }
    cBtn.addEventListener('click', function () { pick('c'); });
    vBtn.addEventListener('click', function () { pick('v'); });

    function hearGuide() {
      if (H.comboMerged) App.guide({ say: [cur.result], praise: true, next: true, arrow: 'comboNext' });
      else App.guide({ say: [cSnd, vSnd], kind: 'repeat', next: false });
    }
    body.querySelectorAll('.combo-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const idx = parseInt(chip.getAttribute('data-idx'), 10) || 0;
        App.sfx('tap');
        clearTimeout(comboAutoTimer);
        H.comboIdx = idx; H.comboSel = { c: false, v: false }; H.comboMerged = false;
        renderCombo(body);
      });
    });
    const prev = document.getElementById('comboPrev');
    if (prev) prev.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(comboAutoTimer);
      H.comboIdx = (H.comboIdx - 1 + combos.length) % combos.length;
      H.comboSel = { c: false, v: false }; H.comboMerged = false;
      renderCombo(body);
    });
    const again = document.getElementById('comboAgain');
    if (again) again.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(comboAutoTimer);
      H.comboSel = { c: false, v: false }; H.comboMerged = false;
      renderCombo(body);
    });
    const hear = document.getElementById('comboHear');
    if (hear) hear.addEventListener('click', function () {
      bump(hear);
      stopSpeakT();
      hearGuide();
    });
    const next = document.getElementById('comboNext');
    if (next) next.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(comboAutoTimer);
      stopSpeakT();
      App.nextStep(function () {
        H.comboIdx = (H.comboIdx + 1) % combos.length;
        H.comboSel = { c: false, v: false }; H.comboMerged = false;
        if (alive() && H.sub === 'combo') renderCombo(body);
      });
    });
  }

  /* ================= 따라쓰기 (① 글자 소리 → "따라 써 보세요." → 텀 → "다음을 눌러 주세요." + → 반짝) ================= */
  function renderTrace(body) {
    const items = traceItems();
    if (H.traceIdx >= items.length) H.traceIdx = 0;
    const cur = items[H.traceIdx];
    const done = App.doneList('hangul', 'trace');

    body.innerHTML =
      '<div class="trace-wrap">' +
      '  <div class="trace-stage panel">' +
      '    <div class="trace-canvas-wrap">' +
      '      <canvas id="traceCanvas" class="trace-canvas" aria-label="' + cur.char + ' 따라쓰기"></canvas>' +
      '      <div class="trace-toast" id="traceToast" aria-hidden="true">✏️👆</div>' +
      '      <div class="trace-success" id="traceSuccess" aria-hidden="true">⭐</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="trace-side panel">' +
      '    <div class="trace-topline">' +
      '      <span class="trace-parts">' + cur.char + ' <b>=</b> ' + App.esc(cur.parts) + '</span>' +
      '      <button class="replay-btn" id="traceHear" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    </div>' +
      '    <div class="trace-chips">' +
      items.map(function (it, i) {
        return '<button class="trace-chip' + (i === H.traceIdx ? ' active' : '') + (done.indexOf(it.char) !== -1 ? ' done' : '') + (it.name ? ' is-name' : '') + '" data-idx="' + i + '" aria-label="' + it.char + '">' + it.char + '</button>';
      }).join('') +
      '    </div>' +
      '    <div class="pen-row" role="group" aria-label="펜 색">' +
      App.PENS.map(function (p) {
        return '<button class="pen-btn' + (p.id === H.pen ? ' active' : '') + '" data-pen="' + p.id + '" aria-label="' + p.name + ' 펜" title="' + p.name + '">' +
          '<span class="pen-dot pen-' + p.id + '"></span></button>';
      }).join('') +
      '    </div>' +
      '    <div class="trace-actions">' +
      '      <button class="btn soft round mini" id="tracePrev" aria-label="이전 글자">◀</button>' +
      '      <button class="btn soft round mini" id="traceClear" aria-label="지우기">🗑️</button>' +
      '      <button class="btn check big" id="traceCheck" aria-label="다 썼어요">✓</button>' +
      '      <button class="btn arrow big" id="traceNext" aria-label="다음 글자">→</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: [cur.char], kind: 'write', next: true, gap: 5000, arrow: 'traceNext' });
    }
    playGuide();

    /* --- 캔버스 세팅 --- */
    const canvas = document.getElementById('traceCanvas');
    const wrap = canvas.parentElement;
    const toastEl = document.getElementById('traceToast');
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
      if (toastEl) toastEl.classList.remove('show');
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
        clearTimeout(traceTimer);
        H.traceIdx = idx;
        renderTrace(body);
      });
    });
    const hear = document.getElementById('traceHear');
    hear.addEventListener('click', function () {
      bump(hear);
      playGuide();
    });
    const clearBtn = document.getElementById('traceClear');
    clearBtn.addEventListener('click', function () {
      strokes.length = 0;
      redraw();
      App.sfx('tap');
      successEl.classList.remove('show');
      toastEl.classList.remove('show');
    });
    const checkBtn = document.getElementById('traceCheck');
    checkBtn.addEventListener('click', function () {
      const st = drawnStats();
      const okLen = st.len >= Math.min(W, Hh) * 0.7;
      const okBox = st.w >= W * 0.22 && st.h >= Hh * 0.22;
      if (!(okLen && okBox)) {
        App.sfx('wrong');
        wrap.classList.remove('shake');
        void wrap.offsetWidth;
        wrap.classList.add('shake');
        successEl.classList.remove('show');
        toastEl.classList.add('show');
        return;
      }
      toastEl.classList.remove('show');
      const res = App.award('hangul', 'trace', cur.char);
      successEl.classList.add('show');
      App.confetti(18, { emojis: ['✨', '⭐', '💜', '✏️'] });
      const chip = body.querySelector('.trace-chip[data-idx="' + H.traceIdx + '"]');
      if (chip) chip.classList.add('done');
      clearTimeout(traceTimer);
      App.journey(res);
      App.guide({ say: [cur.char], praise: true, next: true, arrow: 'traceNext' });
    });
    const prevBtn = document.getElementById('tracePrev');
    prevBtn.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(traceTimer);
      H.traceIdx = (H.traceIdx - 1 + items.length) % items.length;
      renderTrace(body);
    });
    const nextBtn = document.getElementById('traceNext');
    nextBtn.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(traceTimer);
      stopSpeakT();
      /* ✓ 없이 화살표로 넘어가도 글자를 한 번 읽어 주고 오늘 한 것으로 기록 */
      if (!successEl.classList.contains('show')) {
        const res2 = App.award('hangul', 'trace', cur.char);
        App.journey(res2);
      }
      App.nextStep(function () {
        H.traceIdx = (H.traceIdx + 1) % items.length;
        if (alive() && H.sub === 'trace') renderTrace(body);
      });
    });
  }

  /* ================= 따라 읽기 (① 낱말 소리 → "소리를 따라 해 보세요." → 텀 → "다음을 눌러 주세요." + → 반짝) ================= */
  function renderRead(body) {
    const items = hg().read;
    if (H.readIdx >= items.length) H.readIdx = 0;
    const cur = items[H.readIdx];
    const done = App.doneList('hangul', 'read');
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
      '    <button class="replay-btn" id="readListen" aria-label="다시 듣기"><span class="rp-ic">🔊</span></button>' +
      '    <button class="btn check big" id="readDone" aria-label="따라 읽었어요">✓</button>' +
      '    <button class="btn arrow big" id="readNext" aria-label="다음 낱말">→</button>' +
      '  </div>' +
      '</div>';

    function playGuide() {
      stopSpeakT();
      App.guide({ say: [cur.text], kind: 'repeat', next: true, arrow: 'readNext' });
    }
    playGuide();

    const listen = document.getElementById('readListen');
    const doneBtn = document.getElementById('readDone');
    listen.addEventListener('click', function () {
      bump(listen);
      H.heard[cur.text] = true;
      playGuide();
    });
    doneBtn.addEventListener('click', function () {
      bump(doneBtn);
      stopSpeakT();
      const res = App.award('hangul', 'read', cur.text);
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '📖'] });
      const dots = body.querySelectorAll('.rdot');
      if (dots[H.readIdx]) dots[H.readIdx].classList.add('done');
      clearTimeout(readTimer);
      App.journey(res);
      App.praiseNext('readNext');
    });
    const readNext = document.getElementById('readNext');
    if (readNext) readNext.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(readTimer);
      stopSpeakT();
      const res2 = App.award('hangul', 'read', cur.text);
      App.journey(res2);
      App.nextStep(function () {
        H.readIdx = (H.readIdx + 1) % items.length;
        if (alive() && H.sub === 'read') renderRead(body);
      });
    });
  }

  Views.hangul = { render: render };
})();
