/* 🦄 서연이 유니콘 공부 — 공통 엔진(상태·보상·소리·효과) */
(function () {
  'use strict';

  const D = window.SSData;
  const App = window.App = window.App || {};
  const Views = window.Views = window.Views || {};
  const STORAGE_KEY = 'seoyeon-unicorn-study-v1';
  const AREAS = ['hangul', 'math', 'english', 'logic'];
  const AREA_NAMES = { hangul: '한글', math: '숫자', english: '영어', logic: '사고력' };

  /* ---------- 날짜 ---------- */
  function dateStr(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }
  function todayStr() { return dateStr(new Date()); }

  /* ---------- 상태 ---------- */
  function freshDay(date) {
    return {
      date: date,
      counts: { hangul: {}, math: {}, english: {}, logic: {} },
      stamped: {},
      stickerId: null,
      starsToday: 0
    };
  }
  function defaultState() {
    return {
      v: 1,
      week: 1,
      halfMode: false,
      soundOn: true,
      stars: 0,
      stickers: [],
      crownUnlocked: false,
      daysDone: [],
      day: freshDay(todayStr())
    };
  }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { s = null; }
    const base = defaultState();
    if (!s || typeof s !== 'object') return base;
    s = Object.assign(base, s);
    if (!s.day || typeof s.day !== 'object') s.day = freshDay(todayStr());
    AREAS.forEach(function (a) { if (!s.day.counts || !s.day.counts[a]) { s.day.counts = s.day.counts || {}; s.day.counts[a] = {}; } });
    if (!s.day.stamped) s.day.stamped = {};
    if (!Array.isArray(s.stickers)) s.stickers = [];
    if (!Array.isArray(s.daysDone)) s.daysDone = [];
    return s;
  }
  const state = App.state = load();

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  function ensureDay() {
    const t = todayStr();
    if (state.day.date !== t) {
      state.day = freshDay(t);
      save();
      return true;
    }
    return false;
  }

  /* ---------- 주차/미션 ---------- */
  function weekData(n) { return D.WEEKS[n || state.week] || D.WEEKS[1]; }
  function missions(area) {
    const w = weekData();
    const list = (w.missions && w.missions[area]) || [];
    return list.map(function (m) {
      const goal = state.halfMode ? (m.half != null ? m.half : Math.max(1, Math.ceil(m.goal / 2))) : m.goal;
      return { key: m.key, label: m.label, goal: goal };
    });
  }
  function count(area, key) {
    ensureDay();
    const c = state.day.counts[area] && state.day.counts[area][key];
    return Array.isArray(c) ? c.length : 0;
  }
  function doneList(area, key) {
    ensureDay();
    const c = state.day.counts[area] && state.day.counts[area][key];
    return Array.isArray(c) ? c.slice() : [];
  }
  function isAreaDone(area) {
    const ms = missions(area);
    return ms.length > 0 && ms.every(function (m) { return count(area, m.key) >= m.goal; });
  }
  function areaProgress(area) {
    let done = 0, total = 0;
    missions(area).forEach(function (m) { done += Math.min(count(area, m.key), m.goal); total += m.goal; });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0, complete: total > 0 && done >= total };
  }

  /* ---------- 보상 기록 ---------- */
  function unlockSticker() {
    const day = state.day;
    if (day.stickerId) return null;
    let st = null;
    if (state.week === 4 && !state.crownUnlocked) st = D.CROWN_STICKER;
    if (!st) {
      st = D.STICKERS.find(function (s) { return !state.stickers.some(function (x) { return x.id === s.id; }); });
    }
    if (!st) {
      // 20종 + 왕관까지 모두 모은 경우
      state.stars += 3; day.starsToday += 3; day.stickerId = 'bonus';
      if (state.daysDone.indexOf(day.date) === -1) state.daysDone.push(day.date);
      save();
      return { id: 'bonus', emoji: '🌟', name: '보너스 별 +3', bonus: true };
    }
    if (st.id === 'crown') state.crownUnlocked = true;
    state.stickers.push({ id: st.id, date: day.date });
    day.stickerId = st.id;
    if (state.daysDone.indexOf(day.date) === -1) state.daysDone.push(day.date);
    save();
    return st;
  }

  function record(area, key, itemId) {
    ensureDay();
    const res = { fresh: false, areaDone: false, allDone: false, sticker: null };
    if (!state.day.counts[area]) state.day.counts[area] = {};
    const list = state.day.counts[area][key] = state.day.counts[area][key] || [];
    if (list.indexOf(itemId) === -1) {
      list.push(itemId);
      res.fresh = true;
      state.stars += 1;
      state.day.starsToday += 1;
    }
    const stamped = state.day.stamped[state.week] = state.day.stamped[state.week] || {};
    if (isAreaDone(area) && !stamped[area]) {
      stamped[area] = true;
      res.areaDone = true;
    }
    const all = AREAS.every(function (a) { return !!stamped[a]; });
    res.allDone = all;
    if (all && !state.day.stickerId) res.sticker = unlockSticker();
    save();
    return res;
  }

  function checkToday() {
    ensureDay();
    const stamped = state.day.stamped[state.week] = state.day.stamped[state.week] || {};
    let newArea = null;
    AREAS.forEach(function (a) {
      if (isAreaDone(a) && !stamped[a]) { stamped[a] = true; newArea = newArea || a; }
    });
    let sticker = null;
    if (AREAS.every(function (a) { return !!stamped[a]; }) && !state.day.stickerId) sticker = unlockSticker();
    save();
    return { area: newArea, sticker: sticker };
  }

  /* ---------- 소리 (Web Audio) ---------- */
  let actx = null;
  function ensureAudio() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) { /* noop */ }
  }
  function tone(freq, start, dur, type, vol, slideTo) {
    if (!actx) return;
    try {
      const t0 = actx.currentTime + (start || 0);
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol == null ? 0.1 : vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* noop */ }
  }
  const SFX = {
    tap: function () { tone(560, 0, 0.07, 'sine', 0.06); },
    pop: function () { tone(440, 0, 0.08, 'triangle', 0.09, 720); },
    flip: function () { tone(620, 0, 0.06, 'sine', 0.06, 820); },
    star: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.065, 0.22, 'sine', 0.09); }); },
    stamp: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.06, 0.38, 'triangle', 0.085); }); },
    wrong: function () { tone(270, 0, 0.16, 'sine', 0.07, 210); },
    unlock: function () {
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, i * 0.07, 0.45, 'sine', 0.085); });
      tone(1047, 0.55, 0.7, 'triangle', 0.06);
    },
    whoosh: function () { tone(300, 0, 0.2, 'sine', 0.05, 880); }
  };
  function sfx(name) {
    if (!state.soundOn) return;
    ensureAudio();
    const f = SFX[name];
    if (f) f();
  }

  /* ---------- 말하기 (TTS) ---------- */
  let voices = [];
  function loadVoices() {
    try { voices = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : []; } catch (e) { voices = []; }
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    try { window.speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { /* noop */ }
  }
  function pickVoice(lang) {
    if (!voices.length) loadVoices();
    const prefix = String(lang || 'ko-KR').slice(0, 2).toLowerCase();
    const list = voices.filter(function (v) { return String(v.lang || '').toLowerCase().indexOf(prefix) === 0; });
    if (!list.length) return null;
    const exact = list.find(function (v) { return String(v.lang).toLowerCase() === String(lang).toLowerCase(); });
    return exact || list[0];
  }
  function speak(text, lang, opts) {
    opts = opts || {};
    if (!state.soundOn) return;
    if (!('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = lang || 'ko-KR';
      u.rate = opts.rate != null ? opts.rate : 0.88;
      u.pitch = opts.pitch != null ? opts.pitch : 1.12;
      u.volume = 1;
      const v = pickVoice(u.lang);
      if (v) u.voice = v;
      synth.speak(u);
    } catch (e) { /* noop */ }
  }

  /* ---------- 컨페티 ---------- */
  function confetti(n, opts) {
    opts = opts || {};
    const layer = document.getElementById('fxLayer');
    if (!layer) return;
    const emo = opts.emojis || ['⭐', '✨', '💜', '🦄', '🌈', '💖', '🎉'];
    const cnt = n || 26;
    for (let i = 0; i < cnt; i++) {
      const s = document.createElement('span');
      s.className = 'confetti-piece';
      s.textContent = emo[Math.floor(Math.random() * emo.length)];
      s.style.left = (6 + Math.random() * 88) + 'vw';
      s.style.fontSize = (16 + Math.random() * 22) + 'px';
      s.style.animationDuration = (0.9 + Math.random() * 0.8) + 's';
      s.style.animationDelay = (Math.random() * 0.16) + 's';
      s.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px');
      s.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
      layer.appendChild(s);
      (function (node) { setTimeout(function () { node.remove(); }, 2100); })(s);
    }
  }

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  function toast(text, emoji) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.innerHTML = (emoji ? '<span class="toast-emoji">' + emoji + '</span> ' : '') + esc(text);
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2100);
  }

  /* ---------- 모달 ---------- */
  function openModal(html, opts) {
    opts = opts || {};
    const root = document.getElementById('modalRoot');
    if (!root) return;
    root.innerHTML = '<div class="modal-backdrop"><div class="modal ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    root.classList.add('open');
    const bd = root.querySelector('.modal-backdrop');
    bd.addEventListener('pointerdown', function (e) {
      if (e.target === bd && !opts.noBackdropClose) closeModal();
    });
  }
  function closeModal() {
    const root = document.getElementById('modalRoot');
    if (!root) return;
    root.classList.remove('open');
    root.innerHTML = '';
  }

  function stickerModalHTML(st) {
    const isCrown = st.id === 'crown';
    const kicker = st.bonus ? '🌟 보너스!' : '🦄 오늘의 스티커!';
    const line = st.bonus ? '⭐ +3' : isCrown ? '👑 4주차 완주!' : '🎉 4칸 도장 완성!';
    return '<div class="stk-pop">' +
      '<div class="stk-pop-glow"></div>' +
      '<div class="stk-pop-emoji">' + (isCrown ? '<span class="crown-emoji">👑</span>🦄' : st.emoji) + '</div>' +
      '<div class="stk-pop-kicker">' + kicker + '</div>' +
      '<div class="stk-pop-name">' + esc(st.name) + '</div>' +
      '<p class="stk-pop-line">' + line + '</p>' +
      '<button class="modal-cta" id="stkOk">좋아! 💜</button>' +
      '</div>';
  }
  function showStickerModal(st) {
    openModal(stickerModalHTML(st), { cls: 'sticker-modal', noBackdropClose: true });
    const ok = document.getElementById('stkOk');
    if (ok) ok.addEventListener('click', function () {
      sfx('tap'); closeModal();
      if (App.tab === 'home' || App.tab === 'stickers') { if (App.render) App.render(); }
      else AREAS.forEach(refreshChips);
    });
    confetti(46, { emojis: ['⭐', '✨', '💜', '🦄', '🌈', '👑', '💖', '🎉'] });
    sfx('unlock');
  }

  /* ---------- 상단 별/소리 갱신 ---------- */
  function refreshChrome() {
    const sc = document.getElementById('starCount');
    if (sc) sc.textContent = String(state.stars);
    const sb = document.getElementById('soundBtn');
    if (sb) {
      sb.textContent = state.soundOn ? '🔊' : '🔇';
      sb.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
      sb.setAttribute('aria-label', state.soundOn ? '소리 끄기' : '소리 켜기');
      sb.classList.toggle('muted', !state.soundOn);
    }
  }
  function floatPlusOne() {
    const pill = document.getElementById('starPill');
    if (!pill) return;
    const s = document.createElement('span');
    s.className = 'plus-one';
    s.textContent = '⭐ +1';
    pill.appendChild(s);
    setTimeout(function () { s.remove(); }, 950);
    pill.classList.remove('bump');
    void pill.offsetWidth;
    pill.classList.add('bump');
  }

  /* ---------- 보상 + 축하 한 번에 ---------- */
  function award(area, key, itemId) {
    const res = record(area, key, itemId);
    refreshChrome();
    if (res.fresh) {
      floatPlusOne();
      sfx('star');
    }
    refreshChips(area);
    if (res.areaDone) {
      sfx('stamp');
      confetti(26);
      toast(AREA_NAMES[area] + ' 도장!', '🎉');
    }
    if (res.sticker) {
      const st = res.sticker;
      setTimeout(function () { showStickerModal(st); }, res.areaDone ? 700 : 250);
    }
    return res;
  }

  function chipsHTML(area) {
    return missions(area).map(function (m) {
      const c = Math.min(count(area, m.key), m.goal);
      const done = c >= m.goal;
      return '<span class="adot' + (done ? ' done' : '') + '" data-mkey="' + m.key + '" data-count="' + c + '" data-goal="' + m.goal + '" aria-label="' + esc(m.label) + ' ' + c + '/' + m.goal + '"></span>';
    }).join('');
  }
  function refreshChips(area) {
    const box = document.querySelector('.ah-missions[data-area-chips="' + area + '"]');
    if (box) box.innerHTML = chipsHTML(area);
  }

  /* ---------- 헬퍼 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sample(arr, n) { return shuffle(arr).slice(0, n); }
  function randInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, seed) {
    const rnd = seeded(seed);
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  const PENS = [
    { id: 'purple', name: '보라', color: '#8B5CF6' },
    { id: 'pink', name: '핑크', color: '#F472B6' },
    { id: 'mint', name: '민트', color: '#34D399' },
    { id: 'rainbow', name: '무지개', color: 'rainbow' }
  ];

  function shapeSVG(shape, color, size) {
    const s = size || 48;
    const paths = {
      circle: '<circle cx="50" cy="50" r="43" fill="' + color + '"/>',
      square: '<rect x="11" y="11" width="78" height="78" rx="16" fill="' + color + '"/>',
      triangle: '<path d="M50 9 L91 87 Q94 93 87 93 L13 93 Q6 93 9 87 Z" fill="' + color + '"/>',
      star: '<path d="M50 6 L62 36 L94 38 L69 59 L77 91 L50 73 L23 91 L31 59 L6 38 L38 36 Z" fill="' + color + '"/>',
      heart: '<path d="M50 88 C20 66 8 48 8 32 C8 17 20 8 33 8 C41 8 47 12 50 18 C53 12 59 8 67 8 C80 8 92 17 92 32 C92 48 80 66 50 88 Z" fill="' + color + '"/>',
      diamond: '<path d="M50 6 L92 50 L50 94 L8 50 Z" fill="' + color + '"/>'
    };
    return '<svg class="shape-svg" viewBox="0 0 100 100" width="' + s + '" height="' + s + '" aria-hidden="true">' + (paths[shape] || paths.circle) + '</svg>';
  }

  /* ---------- 부모님 모달 ---------- */
  function weekDetailHTML(n) {
    const w = D.WEEKS[n];
    const now = n === state.week;
    const areas = [['hangul', '한글'], ['math', '숫자'], ['english', '영어'], ['logic', '사고력']];
    const missionList = now ? areas.map(function (a) {
      const ms = missions(a[0]);
      const parts = ms.map(function (m) {
        const c = Math.min(count(a[0], m.key), m.goal);
        return (c >= m.goal ? '✓' : '○') + ' ' + esc(m.label) + ' ' + c + '/' + m.goal;
      }).join(' · ');
      return '<li><b>' + a[1] + '</b> ' + parts + '</li>';
    }).join('') : '';
    return '<div class="pweek' + (now ? ' now' : '') + '">' +
      '<div class="pweek-head"><b>' + w.label + ' · ' + esc(w.title) + '</b>' + (now ? '<span class="pweek-now">지금</span>' : '') + '</div>' +
      '<div class="pweek-tag">' + esc(w.tagline) + ' · ' + esc(w.theme) + '</div>' +
      '<ul class="pweek-list">' + w.preview.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      (now && missionList ? '<div class="pweek-msub">오늘 진도 (절반 모드 ' + (state.halfMode ? 'ON' : 'OFF') + ')</div><ul class="pweek-missions">' + missionList + '</ul>' : '') +
      '</div>';
  }
  function parentModalHTML() {
    const weeks = [1, 2, 3, 4].map(function (n) {
      return '<button class="week-chip' + (state.week === n ? ' active' : '') + '" data-pweek="' + n + '">' + n + '주차</button>';
    }).join('');
    const cur = weekData();
    const all = [1, 2, 3, 4].map(function (n) { return weekDetailHTML(n); }).join('');
    const nextN = state.week < 4 ? state.week + 1 : null;
    return '<div class="modal-head"><h3>👩‍👧 부모님 메뉴</h3><button class="modal-x" id="modalX" aria-label="닫기">✕</button></div>' +
      '<div class="parent-block">' +
      '<div class="pb-title">📅 주차 선택</div>' +
      '<div class="week-chips parent-weeks">' + weeks + '</div>' +
      '<p class="pb-hint">지금은 <b>' + cur.label + ' · ' + esc(cur.title) + '</b> (' + esc(cur.theme) + ')</p>' +
      (nextN ? '<button class="pr-btn pb-preview" id="pPreview">👀 다음 주차(' + nextN + '주차) 미리 보기</button>'
        : '<p class="pb-hint">👑 마지막 주차예요! 4주차 4칸 도장을 채우면 <b>왕관 유니콘 스티커</b>가 열려요.</p>') +
      '</div>' +
      '<div class="parent-block">' +
      '<div class="pb-title">📋 ' + cur.label + ' 진도표 · 오늘 진도</div>' +
      weekDetailHTML(state.week) +
      '</div>' +
      '<div class="parent-block">' +
      '<details class="pb-weeks"><summary>📚 1~4주차 전체 진도표 보기</summary>' + all + '</details>' +
      '</div>' +
      '<div class="parent-block parent-row">' +
      '<button class="pr-btn" id="pSound">' + (state.soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐') + '</button>' +
      '<button class="pr-btn" id="pHalf">' + (state.halfMode ? '🍃 절반 모드 켜짐' : '🍃 절반 모드 꺼짐') + '</button>' +
      '</div>' +
      '<div class="parent-block">' +
      '<button class="danger-btn" id="resetBtn">🧹 진도 초기화 (별 · 스티커 모두 지우기)</button>' +
      '</div>' +
      '<div class="parent-block ipad-guide">' +
      '📲 <b>아이패드 홈 화면에 추가</b><br>' +
      '사파리에서 <b>공유(⬆️) → 홈 화면에 추가 → 추가</b> 순서로 누르면 앱처럼 열려요!' +
      '</div>';
  }
  function showParentModal() {
    openModal(parentModalHTML(), { cls: 'parent-modal' });
    const root = document.getElementById('modalRoot');
    const x = document.getElementById('modalX');
    if (x) x.addEventListener('click', closeModal);
    root.querySelectorAll('[data-pweek]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.week = parseInt(b.getAttribute('data-pweek'), 10) || 1;
        save(); sfx('tap'); showParentModal(); if (App.render) App.render();
      });
    });
    const pv = document.getElementById('pPreview');
    if (pv) pv.addEventListener('click', function () { sfx('tap'); showPreviewModal(state.week < 4 ? state.week + 1 : 4); });
    const ps = document.getElementById('pSound');
    if (ps) ps.addEventListener('click', function () {
      state.soundOn = !state.soundOn; save(); refreshChrome(); sfx('tap'); showParentModal();
    });
    const ph = document.getElementById('pHalf');
    if (ph) ph.addEventListener('click', function () {
      setHalfMode(!state.halfMode);
      showParentModal();
    });
    const rb = document.getElementById('resetBtn');
    if (rb) rb.addEventListener('click', showResetConfirm);
  }
  function showResetConfirm() {
    openModal(
      '<div class="confirm-box">' +
      '<div class="confirm-emoji">🧹</div>' +
      '<h3>정말 모두 지울까요?</h3>' +
      '<p>모은 별 <b>' + state.stars + '개</b>와 스티커 <b>' + state.stickers.length + '장</b>, 오늘 진도가 모두 사라져요.</p>' +
      '<div class="confirm-btns">' +
      '<button class="confirm-cancel" id="resetNo">아니요, 그대로 둘게요</button>' +
      '<button class="confirm-yes" id="resetYes">네, 지울게요</button>' +
      '</div></div>',
      { cls: 'confirm-modal' }
    );
    document.getElementById('resetNo').addEventListener('click', function () { sfx('tap'); showParentModal(); });
    document.getElementById('resetYes').addEventListener('click', function () {
      resetProgress();
      closeModal();
      refreshChrome();
      toast('진도를 깨끗이 지웠어요', '🧹');
      if (App.render) App.render();
    });
  }
  function resetProgress() {
    const keep = { week: state.week, soundOn: state.soundOn, halfMode: state.halfMode };
    const fresh = defaultState();
    fresh.week = keep.week; fresh.soundOn = keep.soundOn; fresh.halfMode = keep.halfMode;
    Object.keys(state).forEach(function (k) { delete state[k]; });
    Object.assign(state, fresh);
    save();
  }
  function showPreviewModal(n) {
    const w = weekData(n);
    const items = w.preview.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    openModal(
      '<div class="modal-head"><h3>👀 ' + w.label + ' 미리 보기 · ' + esc(w.title) + '</h3><button class="modal-x" id="modalX" aria-label="닫기">✕</button></div>' +
      '<p class="preview-tag">' + esc(w.tagline) + '</p>' +
      '<ul class="preview-list">' + items + '</ul>' +
      '<button class="modal-cta" id="previewOk">좋아, 알겠어! 💜</button>',
      { cls: 'preview-modal' }
    );
    document.getElementById('modalX').addEventListener('click', closeModal);
    document.getElementById('previewOk').addEventListener('click', closeModal);
  }

  function setHalfMode(on) {
    state.halfMode = !!on;
    save();
    const res = checkToday();
    refreshChrome();
    if (document.querySelector('.ah-missions')) AREAS.forEach(refreshChips);
    sfx('tap');
    if (res.sticker) setTimeout(function () { showStickerModal(res.sticker); }, 350);
    else if (res.area) { sfx('stamp'); toast(AREA_NAMES[res.area] + ' 도장!', '🎉'); }
    if (App.render) App.render();
    return res;
  }

  Object.assign(App, {
    STORAGE_KEY: STORAGE_KEY, AREAS: AREAS, AREA_NAMES: AREA_NAMES, Views: Views,
    dateStr: dateStr, todayStr: todayStr, save: save, ensureDay: ensureDay,
    weekData: weekData, missions: missions, count: count, doneList: doneList,
    isAreaDone: isAreaDone, areaProgress: areaProgress,
    record: record, award: award, checkToday: checkToday,
    ensureAudio: ensureAudio, sfx: sfx, speak: speak, confetti: confetti, toast: toast,
    openModal: openModal, closeModal: closeModal, showStickerModal: showStickerModal,
    showParentModal: showParentModal, showPreviewModal: showPreviewModal,
    setHalfMode: setHalfMode, resetProgress: resetProgress,
    refreshChrome: refreshChrome, refreshChips: refreshChips, chipsHTML: chipsHTML,
    esc: esc, shuffle: shuffle, sample: sample, randInt: randInt, hashStr: hashStr,
    seeded: seeded, seededShuffle: seededShuffle, shapeSVG: shapeSVG,
    PENS: PENS, NUM_NATIVE: D.NUM_NATIVE, NUM_SINO: D.NUM_SINO
  });
})();
