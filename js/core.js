/* 🦄 서연이 유니콘 공부 v2 — 공통 엔진(저장·퀘스트·레벨·여정·보상·소리·효과) */
(function () {
  'use strict';

  const D = window.SSData;
  const App = window.App = window.App || {};
  const Views = window.Views = window.Views || {};
  const STORAGE_KEY = 'seoyeon-unicorn-study-v2';
  const LEGACY_KEY = 'seoyeon-unicorn-study-v1';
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
      v: 2,
      lv: 1,
      unlocked: 1,
      free: false,
      cleared: {},
      quests: { 1: {}, 2: {}, 3: {}, 4: {} },
      qprog: { 1: {}, 2: {}, 3: {}, 4: {} },
      halfMode: false,
      soundOn: true,
      stars: 0,
      stickers: [],
      crownUnlocked: false,
      daysDone: [],
      day: freshDay(todayStr())
    };
  }
  function clampLv(n) { n = parseInt(n, 10); if (isNaN(n) || n < 1) return 1; if (n > 4) return 4; return n; }
  function sanitize(s) {
    const base = defaultState();
    s = Object.assign(base, s);
    s.v = 2;
    s.lv = clampLv(s.lv);
    s.unlocked = clampLv(s.unlocked);
    if (!s.free) s.free = false;
    if (!s.cleared || typeof s.cleared !== 'object') s.cleared = {};
    if (!s.quests || typeof s.quests !== 'object') s.quests = {};
    if (!s.qprog || typeof s.qprog !== 'object') s.qprog = {};
    [1, 2, 3, 4].forEach(function (n) {
      if (!s.quests[n] || typeof s.quests[n] !== 'object') s.quests[n] = {};
      if (!s.qprog[n] || typeof s.qprog[n] !== 'object') s.qprog[n] = {};
    });
    if (!s.day || typeof s.day !== 'object') s.day = freshDay(todayStr());
    if (!s.day.counts || typeof s.day.counts !== 'object') s.day.counts = {};
    AREAS.forEach(function (a) { if (!s.day.counts[a] || typeof s.day.counts[a] !== 'object') s.day.counts[a] = {}; });
    if (!s.day.stamped || typeof s.day.stamped !== 'object') s.day.stamped = {};
    if (!Array.isArray(s.stickers)) s.stickers = [];
    if (!Array.isArray(s.daysDone)) s.daysDone = [];
    return s;
  }
  function migrateFromV1() {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null'); } catch (e) { old = null; }
    if (!old || typeof old !== 'object') return null;
    const s = defaultState();
    s.soundOn = old.soundOn !== false;
    s.halfMode = !!old.halfMode;
    s.stars = parseInt(old.stars, 10) || 0;
    s.stickers = Array.isArray(old.stickers) ? old.stickers : [];
    s.crownUnlocked = !!old.crownUnlocked;
    s.daysDone = Array.isArray(old.daysDone) ? old.daysDone : [];
    const oldWeek = clampLv(old.week || 1);
    s.lv = oldWeek;
    s.unlocked = oldWeek;
    return sanitize(s);
  }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { s = null; }
    if (s && typeof s === 'object') return sanitize(s);
    const mig = migrateFromV1();
    if (mig) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(mig)); } catch (e) { /* noop */ }
      return mig;
    }
    return defaultState();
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

  /* ---------- 레벨 / 퀘스트 ---------- */
  function levelData(n) { return D.WEEKS[clampLv(n || state.lv)] || D.WEEKS[1]; }
  function levelMeta(n) { return D.LEVEL_META[clampLv(n || state.lv)] || D.LEVEL_META[1]; }
  function allQuests(lv) { return (D.QUESTS[clampLv(lv || state.lv)] || []); }
  function levelQuests(lv) {
    const list = allQuests(lv);
    return state.halfMode ? list.filter(function (q) { return q.half; }) : list.slice();
  }
  function questDoneIn(lv, q) { return !!(state.quests[lv] && state.quests[lv][q.id]); }
  function questDone(q) { return questDoneIn(state.lv, q); }
  function levelProgress(lv) {
    lv = clampLv(lv || state.lv);
    const list = levelQuests(lv);
    let done = 0;
    list.forEach(function (q) { if (questDoneIn(lv, q)) done++; });
    return { done: done, total: list.length, complete: list.length > 0 && done >= list.length };
  }
  function isLevelOpen(lv) { lv = clampLv(lv); return state.free || lv <= state.unlocked; }
  function isLevelCleared(lv) { return !!state.cleared[clampLv(lv)]; }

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

  /* ---------- 보상 기록 ---------- */
  function unlockSticker() {
    const day = state.day;
    if (day.stickerId) return null;
    const st = D.STICKERS.find(function (s) { return !state.stickers.some(function (x) { return x.id === s.id; }); });
    if (!st) {
      state.stars += 3; day.starsToday += 3; day.stickerId = 'bonus';
      if (state.daysDone.indexOf(day.date) === -1) state.daysDone.push(day.date);
      save();
      return { id: 'bonus', emoji: '🌟', name: '보너스 별 +3', bonus: true };
    }
    state.stickers.push({ id: st.id, date: day.date });
    day.stickerId = st.id;
    if (state.daysDone.indexOf(day.date) === -1) state.daysDone.push(day.date);
    save();
    return st;
  }

  /* 한 활동을 맞추면(record) → 별 + 오늘 기록 + 현재 레벨 퀘스트 판정 + 레벨 클리어 판정 + 오늘의 스티커 */
  function record(area, key, itemId) {
    ensureDay();
    const res = { fresh: false, quest: null, levelUp: null, sticker: null };
    if (!state.day.counts[area]) state.day.counts[area] = {};
    const list = state.day.counts[area][key] = state.day.counts[area][key] || [];
    const sid = String(itemId);
    if (list.indexOf(sid) === -1) {
      list.push(sid);
      res.fresh = true;
      state.stars += 1;
      state.day.starsToday += 1;
    }
    state.day.stamped[area] = true;

    if (res.fresh) {
      const lv = state.lv;
      const all = allQuests(lv);
      for (let i = 0; i < all.length; i++) {
        const q = all[i];
        if (q.area !== area || q.sub !== key) continue;
        if (questDoneIn(lv, q)) continue;
        let hit = false;
        if (q.item) {
          hit = sid === String(q.item);
        } else {
          const need = q.n || 1;
          const cur = (state.qprog[lv][q.id] || 0) + 1;
          state.qprog[lv][q.id] = cur;
          if (cur >= need) hit = true;
        }
        if (hit) {
          state.quests[lv][q.id] = state.day.date;
          res.quest = q;
          break;
        }
      }
    }

    if (res.quest) {
      const prog = levelProgress(state.lv);
      if (prog.complete && !state.cleared[state.lv]) {
        const from = state.lv;
        state.cleared[from] = true;
        const to = from < 4 ? from + 1 : null;
        if (to) {
          state.unlocked = Math.max(state.unlocked, to);
          state.lv = to;
        } else {
          state.crownUnlocked = true;
        }
        res.levelUp = { from: from, to: to };
      }
    }

    const allAreas = AREAS.every(function (a) { return !!state.day.stamped[a]; });
    if (allAreas && !state.day.stickerId) res.sticker = unlockSticker();
    save();
    return res;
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
    whoosh: function () { tone(300, 0, 0.2, 'sine', 0.05, 880); },
    crack: function () { tone(180, 0, 0.09, 'square', 0.06, 90); tone(240, 0.08, 0.1, 'square', 0.05, 110); }
  };
  function sfx(name) {
    if (!state.soundOn) return;
    ensureAudio();
    const f = SFX[name];
    if (f) f();
  }

  /* ---------- 말하기: 내장 mp3 <audio> 우선 + speechSynthesis는 최후 폴백 ---------- */
  const audioLog = App.audioLog = { played: [], falls: [], errors: [] };
  let audioEl = null;
  let audioUnlocked = false;
  let chain = [], chainIdx = 0, chainActive = false, chainToken = 0, chainGapT = null, chainGap = 0;

  function ensurePlayer() {
    if (audioEl) return audioEl;
    audioEl = document.getElementById('ssAudio');
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.id = 'ssAudio';
      audioEl.setAttribute('preload', 'auto');
      audioEl.setAttribute('playsinline', '');
      document.body.appendChild(audioEl);
    }
    audioEl.addEventListener('ended', function () {
      if (!chainActive) return;
      const token = chainToken, gap = chainGap;
      chainGap = 0;
      if (gap > 0) {
        clearTimeout(chainGapT);
        chainGapT = setTimeout(function () { nextInChain(token); }, gap);
      } else nextInChain(token);
    });
    audioEl.addEventListener('error', function () {
      audioLog.errors.push({ src: 'audio', err: 'error' });
      if (chainActive) nextInChain(chainToken);
    });
    return audioEl;
  }
  function nextInChain(token) {
    if (token !== chainToken) return;
    if (chainIdx < chain.length) {
      const item = chain[chainIdx++];
      if (item.onStart) { try { item.onStart(); } catch (e) { /* noop */ } }
      startFile(item, token);
    } else {
      chainActive = false; chain = []; chainIdx = 0;
    }
  }
  /* item = { uri, gap(재생 뒤 쉬는 시간 ms), onStart } — 내장 mp3를 통째로 재생하고 'ended'에서 다음 조각으로 */
  function startFile(item, token) {
    const el = ensurePlayer();
    try { el.pause(); } catch (e) { /* noop */ }
    el.src = item.uri;
    chainGap = item.gap || 0;
    let p = null;
    try { p = el.play(); } catch (err) { audioLog.errors.push({ src: 'clip', err: String(err) }); nextInChain(token); return; }
    if (p && p.catch) p.catch(function (err) {
      if (token !== chainToken) return; /* 다른 소리로 바뀐 뒤의 늦은 거절은 무시 */
      audioLog.errors.push({ src: 'clip', err: String(err && err.name ? err.name : err) });
      chainActive = false; chain = []; chainIdx = 0;
    });
  }
  function playChain(items) {
    clearTimeout(chainGapT);
    chainToken++;
    chain = items.slice(); chainIdx = 0; chainActive = chain.length > 0; chainGap = 0;
    if (chain.length) nextInChain(chainToken);
  }
  function stopAudio() {
    clearTimeout(chainGapT);
    chainToken++;
    chain = []; chainIdx = 0; chainActive = false; chainGap = 0;
    try { if (audioEl) audioEl.pause(); } catch (e) { /* noop */ }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
  }
  /* 첫 사용자 탭에서 오디오 잠금 해제 — 무음 조각을 한 번 재생해 두면 이후 타이머에서도 <audio>가 재생돼요 */
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      if (chainActive) return;
      const el = ensurePlayer();
      el.src = window.SS_AUDIO_SILENCE || '';
      const p = el.play();
      if (p && p.then) p.then(function () {
        try { if (!chainActive) el.pause(); } catch (e) { /* noop */ }
      }).catch(function () { /* noop */ });
    } catch (e) { /* noop */ }
  }
  function normText(t) { return String(t == null ? '' : t).trim().replace(/\s+/g, ' '); }
  function audioPathFor(text) {
    const A = window.SS_AUDIO || {};
    const k = normText(text);
    if (!k) return null;
    if (A[k]) return A[k];
    const lk = k.toLowerCase();
    if (A[lk]) return A[lk];
    const bare = k.replace(/[.!?]+$/g, '');
    if (A[bare]) return A[bare];
    /* 문장부호(.,!?)를 완전히 떼고 다시 찾는다 — "다음을 눌러 주세요." ↔ "다음을 눌러 주세요" */
    const noPunct = bare.replace(/[.,!?]/g, '');
    if (A[noPunct]) return A[noPunct];
    return null;
  }

  /* speechSynthesis 폴백 (mp3가 없는 문장용 — 기기 WebView에 따라 소리가 안 날 수 있음) */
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
  function ttsSpeak(text, lang, opts) {
    opts = opts || {};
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
  /* 텍스트 발음 — mp3 매핑이 있으면 <audio>로 재생, 없을 때만 TTS 폴백 */
  function speak(text, lang, opts) {
    if (!state.soundOn) return false;
    const seg = audioPathFor(text);
    if (seg) {
      audioLog.played.push(normText(text));
      if (audioLog.played.length > 400) audioLog.played.shift();
      playChain([{ uri: seg }]);
      return true;
    }
    audioLog.falls.push(normText(text));
    if (audioLog.falls.length > 200) audioLog.falls.shift();
    ttsSpeak(text, lang, opts);
    return false;
  }
  /* 여러 조각을 이어 재생 (예: "일" + "더하기" + "이" + "몇일까?") — 하나라도 mp3가 없으면 TTS 폴백 */
  function speakSeq(texts, lang, opts) {
    if (!state.soundOn) return false;
    const segs = [];
    let all = true;
    texts.forEach(function (t) { const p = audioPathFor(t); if (p) segs.push(p); else all = false; });
    if (all && segs.length) {
      texts.forEach(function (t) { audioLog.played.push(normText(t)); });
      playChain(segs.map(function (u) { return { uri: u }; }));
      return true;
    }
    return speak(texts.join(' '), lang, opts);
  }
  /* 칭찬 한마디 — 지금 재생 중인 소리가 끝난 뒤에 이어서 */
  function praise() {
    if (!state.soundOn) return;
    const segs = window.SS_AUDIO_PRAISE || [];
    if (!segs.length) return;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
    const f = segs[Math.floor(Math.random() * segs.length)];
    if (chainActive) { chain.push({ uri: f }); }
    else playChain([{ uri: f }]);
  }

  /* ---------- v3.1 통일 안내 소리 ----------
     따라 하기 카드: 항목 소리 → "소리를 따라 해 보세요." → 잠깐 텀 → "다음을 눌러 주세요." + 화살표 반짝(→)
     완료 뒤: 칭찬 → 텀 → "다음을 눌러 주세요." + 화살표 반짝(→) */
  const GUIDE_TEXT = {
    repeat: '소리를 따라 해 보세요.',
    write: '따라 써 보세요.',
    listen: '듣고, 같은 그림을 눌러 봐!',
    next: '다음을 눌러 주세요.'
  };
  const GUIDE_GAP = 3000; /* "소리를 따라 해 보세요." 뒤 아이가 따라 할 수 있는 텀(ms) */
  function logPlayed(t) {
    audioLog.played.push(normText(t));
    if (audioLog.played.length > 400) audioLog.played.shift();
  }
  function logFall(t) {
    audioLog.falls.push(normText(t));
    if (audioLog.falls.length > 200) audioLog.falls.shift();
  }
  function pulseArrow(arrow) {
    const el = typeof arrow === 'string' ? document.getElementById(arrow) : arrow;
    if (el) el.classList.add('ready');
  }
  /* opts: { say: 문장|문장[], kind: 'repeat'|'write'|'listen'|null, praise: 칭찬 먼저, next: bool, gap: ms, arrow: 화살표 버튼 id } */
  function guide(opts) {
    opts = opts || {};
    const says = opts.say == null ? [] : (Array.isArray(opts.say) ? opts.say : [opts.say]);
    if (!state.soundOn) { if (opts.next) pulseArrow(opts.arrow); return false; }
    const items = [];
    says.forEach(function (t) {
      const u = audioPathFor(t);
      if (u) { logPlayed(t); items.push({ uri: u }); } else logFall(t);
    });
    if (opts.kind) {
      const ku = audioPathFor(GUIDE_TEXT[opts.kind]);
      if (ku) { logPlayed(GUIDE_TEXT[opts.kind]); items.push({ uri: ku }); } else logFall(GUIDE_TEXT[opts.kind]);
    }
    if (opts.praise) {
      const segs = window.SS_AUDIO_PRAISE || [];
      if (segs.length) items.push({ uri: segs[Math.floor(Math.random() * segs.length)], gap: 500 });
    }
    if (opts.next) {
      const nu = audioPathFor(GUIDE_TEXT.next);
      if (nu) {
        if (items.length) items[items.length - 1].gap = opts.gap != null ? opts.gap : (opts.kind ? GUIDE_GAP : 700);
        items.push({ uri: nu, onStart: function () { pulseArrow(opts.arrow); } });
        logPlayed(GUIDE_TEXT.next);
      } else { logFall(GUIDE_TEXT.next); pulseArrow(opts.arrow); }
    }
    if (!items.length) return false;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
    playChain(items);
    return true;
  }
  /* 칭찬 한마디 → (텀) → "다음을 눌러 주세요." → 화살표 반짝 */
  function praiseNext(arrow, gap) {
    if (!state.soundOn) { pulseArrow(arrow); return; }
    const segs = window.SS_AUDIO_PRAISE || [];
    const items = [];
    if (segs.length) items.push({ uri: segs[Math.floor(Math.random() * segs.length)] });
    const nu = audioPathFor(GUIDE_TEXT.next);
    if (nu) {
      if (items.length) items[items.length - 1].gap = gap != null ? gap : 800;
      items.push({ uri: nu, onStart: function () { pulseArrow(arrow); } });
      logPlayed(GUIDE_TEXT.next);
    } else { pulseArrow(arrow); }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
    if (items.length) playChain(items); else pulseArrow(arrow);
  }

  /* ---------- 컨페티 / 반짝 별 ---------- */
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
  function sparkleBurst(emoji) {
    const layer = document.getElementById('fxLayer');
    if (!layer) return;
    const s = document.createElement('span');
    s.className = 'burst-star';
    s.textContent = emoji || (Math.random() < 0.5 ? '⭐' : '✨');
    layer.appendChild(s);
    setTimeout(function () { s.remove(); }, 980);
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
  function modalOpen() {
    const root = document.getElementById('modalRoot');
    return !!(root && root.classList.contains('open'));
  }
  /* 모달이 열려 있으면 닫힐 때까지 기다렸다가(fn) 실행 */
  function afterModals(fn, g) {
    if (g !== gen) return;
    if (modalOpen()) { setTimeout(function () { afterModals(fn, g); }, 300); return; }
    fn();
  }

  function stickerModalHTML(st) {
    const isCrown = st.id === 'crown';
    const kicker = st.bonus ? '🌟 보너스!' : '🦄 오늘의 스티커!';
    const line = st.bonus ? '⭐ +3' : isCrown ? '👑 왕관 유니콘!' : '🎉 오늘 4영역 완성!';
    return '<div class="stk-pop">' +
      '<div class="stk-pop-glow"></div>' +
      '<div class="stk-pop-emoji">' + (isCrown ? '<span class="crown-emoji">👑</span>🦄' : st.emoji) + '</div>' +
      '<div class="stk-pop-kicker">' + kicker + '</div>' +
      '<div class="stk-pop-name">' + esc(st.name) + '</div>' +
      '<p class="stk-pop-line">' + line + '</p>' +
      '<button class="modal-cta modal-go" id="stkOk" aria-label="좋아">→</button>' +
      '</div>';
  }
  function showStickerModal(st) {
    openModal(stickerModalHTML(st), { cls: 'sticker-modal', noBackdropClose: true });
    const ok = document.getElementById('stkOk');
    if (ok) ok.addEventListener('click', function () {
      sfx('tap');
      closeModal();
      if (App.tab === 'home' || App.tab === 'stickers') { if (App.render) App.render(); }
      else { refreshChips(App.tab); refreshChrome(); }
    });
    confetti(46, { emojis: ['⭐', '✨', '💜', '🦄', '🌈', '👑', '💖', '🎉'] });
    sfx('unlock');
    App.guide({ say: ['다음을 눌러 주세요.'], next: false, arrow: 'stkOk' });
  }

  /* 레벨업(자물쇠 부서짐) 모달 — "LV.2가 열렸어요! 🦄" */
  let pendingSticker = null;
  function showLevelUpModal(up) {
    if (!up) return;
    const isFinal = !up.to;
    const toLv = up.to || 4;
    const meta = levelMeta(toLv);
    const title = isFinal ? '👑 왕관 유니콘 성이 열렸어요!' : ('LV.' + toLv + '가 열렸어요!');
    const sub = isFinal ? '4개 섬을 모두 깼어요!' : ('LV.' + toLv + ' ' + meta.icon + ' ' + esc(meta.full.replace(/^LV\.\d+ · /, '')));
    const html =
      '<div class="lvup-pop">' +
      '  <div class="lvup-glow"></div>' +
      '  <div class="lvup-lock" aria-hidden="true">' +
      '    <span class="lk-lock">🔒</span>' +
      '    <span class="lk-burst">💥</span>' +
      '    <span class="lk-open">' + (isFinal ? '👑' : '🔓') + '</span>' +
      '  </div>' +
      '  <div class="lvup-title">' + title + ' 🦄</div>' +
      '  <div class="lvup-sub">' + sub + '</div>' +
      '  <button class="modal-cta modal-go" id="lvUpOk" aria-label="좋아">→</button>' +
      '</div>';
    openModal(html, { cls: 'levelup-modal', noBackdropClose: true });
    const ok = document.getElementById('lvUpOk');
    if (ok) ok.addEventListener('click', function () {
      sfx('tap'); closeModal();
      if (App.go) App.go('home');
      if (pendingSticker) {
        const st = pendingSticker; pendingSticker = null;
        setTimeout(function () { showStickerModal(st); }, 400);
      }
    });
    confetti(58, { emojis: ['🎉', '🎊', '⭐', '✨', '💜', '🦄', '🌈', '🔓'] });
    sfx('crack');
    setTimeout(function () { sfx('unlock'); }, 120);
    setTimeout(function () { confetti(26, { emojis: ['✨', '⭐', '💜', '🌈'] }); }, 480);
    setTimeout(function () { App.guide({ say: ['다음을 눌러 주세요.'], next: false, arrow: 'lvUpOk' }); }, 1200);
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

  /* ---------- 퀘스트 타이머 / 자동 다음 ---------- */
  let gen = 0;
  const timers = new Set();
  function later(fn, ms) {
    const g = gen;
    const id = setTimeout(function () { timers.delete(id); if (g !== gen) return; fn(); }, ms);
    timers.add(id);
    return id;
  }
  function clearLater() { timers.forEach(function (id) { clearTimeout(id); }); timers.clear(); }
  function beginNav() { gen++; clearLater(); stopAudio(); }

  let pending = null;
  function pendingFor(area, sub) {
    if (!pending) return null;
    if (pending.area !== area) return null;
    if (sub && pending.sub !== sub) return null;
    return pending;
  }
  function consumePending() { const p = pending; pending = null; return p; }
  function clearPending() { pending = null; pendingJourney = null; }

  function startQuest(q) {
    if (!q) return;
    questMode = true;
    pending = { area: q.area, sub: q.sub, item: q.item || null, n: q.n || 1, id: q.id, lv: state.lv };
    if (App.go) App.go(q.area, { keepPending: true });
  }
  /* 과목 안에서만 다음 퀘스트 (한글 → 한글 → ... 절대 다른 과목으로 튀지 않음) */
  function nextQuestInArea(area, qid, lv) {
    lv = clampLv(lv || state.lv);
    const list = levelQuests(lv).filter(function (q) { return q.area === area; });
    if (!list.length) return null;
    const idx = qid ? list.findIndex(function (x) { return x.id === qid; }) : -1;
    for (let k = 1; k <= list.length; k++) {
      const cand = list[(idx + k + list.length) % list.length];
      if (cand && !questDoneIn(lv, cand)) return cand;
    }
    return null;
  }
  function firstQuestInArea(area, lv) {
    lv = clampLv(lv || state.lv);
    return levelQuests(lv).find(function (q) { return q.area === area && !questDoneIn(lv, q); }) || null;
  }
  function nextAreaWithQuests(afterArea, lv) {
    lv = clampLv(lv || state.lv);
    const i = AREAS.indexOf(afterArea);
    for (let k = 1; k <= AREAS.length; k++) {
      const a = AREAS[(i + k) % AREAS.length];
      if (levelQuests(lv).some(function (q) { return q.area === a && !questDoneIn(lv, q); })) return a;
    }
    return null;
  }
  function nextQuest(q) {
    /* 같은 과목의 안 깬 퀘스트를 먼저 — 없으면 과목 전환 카드에서 사용자가 누를 때만 넘어감 */
    return nextQuestInArea(q.area, q.id, state.lv);
  }

  /* 과목 완료 카드 — "한글 끝! 이제 숫자 할까?" — 사용자가 눌러야만 다른 과목으로 넘어감 */
  const AREA_ICON = { hangul: '가', math: '123', english: 'ABC', logic: '🧩' };
  function showAreaComplete(area) {
    const lv = state.lv;
    const name = AREA_NAMES[area] || area;
    const nextArea = nextAreaWithQuests(area, lv);
    const nextName = nextArea ? (AREA_NAMES[nextArea] || nextArea) : '';
    const html =
      '<div class="area-done-pop">' +
      '  <div class="ad-emoji">🎉</div>' +
      '  <div class="ad-title">' + esc(name) + ' 끝!</div>' +
      (nextArea
        ? '  <div class="ad-sub">이제 ' + esc(nextName) + ' 할까?</div>' +
          '  <button class="ad-pick" id="adNext" aria-label="' + esc(nextName) + ' 할래"><span class="ad-ic">' + AREA_ICON[nextArea] + '</span><span class="ad-go">→</span></button>'
        : '  <div class="ad-sub">이 레벨을 다 했어요!</div>') +
      '  <button class="ad-pick ad-home-pick" id="adHome" aria-label="섬으로 돌아가기">🗺️</button>' +
      '</div>';
    openModal(html, { cls: 'area-done-modal', noBackdropClose: true });
    sfx('unlock');
    confetti(30, { emojis: ['🎉', '✨', '⭐', '💜', '🦄'] });
    const nxt = document.getElementById('adNext');
    if (nxt) nxt.addEventListener('click', function () {
      sfx('tap'); closeModal();
      const q = nextArea ? firstQuestInArea(nextArea, lv) : null;
      if (q) startQuest(q);
      else { setQuestMode(false); if (App.go) App.go('home'); }
    });
    const home = document.getElementById('adHome');
    if (home) home.addEventListener('click', function () {
      sfx('tap'); closeModal(); setQuestMode(false); if (App.go) App.go('home');
    });
    setTimeout(function () { App.guide({ say: ['다음을 눌러 주세요.'], next: false, arrow: nextArea ? 'adNext' : 'adHome' }); }, 900);
  }

  /* 퀘스트 완료 → 다음 화살표(→)를 누를 때 같은 과목 다음 퀘스트(또는 과목 완료 카드)로.
     같은 과목이 다 끝났으면 과목 완료 카드 → 사용자가 누를 때만 다른 과목으로. (퀘스트면 true) */
  let questMode = false;
  let pendingJourney = null;
  function setQuestMode(on) { questMode = !!on; pendingJourney = null; }
  function isQuestMode() { return questMode; }
  function journey(res, delay) {
    if (!res || !res.quest) return false;
    if (!questMode) return false;
    pendingJourney = res;
    return true;
  }
  function runJourney(res) {
    const g = gen;
    afterModals(function () {
      if (g !== gen) return;
      if (res.levelUp) { showLevelUpModal(res.levelUp); return; }
      const nq = nextQuestInArea(res.quest.area, res.quest.id, state.lv);
      if (nq) { startQuest(nq); return; }
      showAreaComplete(res.quest.area);
    }, g);
  }
  /* 화살표(→)를 눌렀을 때: 예약된 퀘스트 진행이 있으면 그걸 하고, 없으면 화면의 다음 동작(fn) */
  function nextStep(fn) {
    const res = pendingJourney;
    if (res) { pendingJourney = null; runJourney(res); return true; }
    if (fn) fn();
    return false;
  }
  function hasPendingJourney() { return !!pendingJourney; }

  /* 섬 탭 → 그 레벨의 다음 안 깬 퀘스트부터 시작 (다 깼으면 처음부터 다시) */
  function playLevel(lv) {
    lv = clampLv(lv);
    if (state.lv !== lv) { state.lv = lv; save(); }
    const list = levelQuests(lv);
    let q = list.find(function (x) { return !questDoneIn(lv, x); });
    if (!q) q = list[0];
    if (!q) return;
    startQuest(q);
  }

  /* ---------- 보상 + 축하 한 번에 ---------- */
  function award(area, key, itemId) {
    const res = record(area, key, itemId);
    refreshChrome();
    if (res.fresh) {
      floatPlusOne();
      sfx('star');
      sparkleBurst();
    }
    refreshChips(area);
    if (res.quest) sfx('pop');
    if (res.sticker) {
      if (res.levelUp) pendingSticker = res.sticker;
      else setTimeout(function () { showStickerModal(res.sticker); }, 260);
    }
    return res;
  }

  /* 영역 머리 동그라미 = 지금 레벨에서 그 영역의 퀘스트 진행 */
  function chipsHTML(area) {
    const qs = levelQuests(state.lv).filter(function (q) { return q.area === area; });
    return qs.map(function (q) {
      const done = questDoneIn(state.lv, q);
      return '<span class="adot' + (done ? ' done' : '') + '" aria-label="' + esc(q.label) + ' ' + (done ? '완료' : '') + '"></span>';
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
  function levelDetailHTML(n) {
    const w = D.WEEKS[n];
    const meta = D.LEVEL_META[n];
    const now = n === state.lv;
    const qlist = (D.QUESTS[n] || []).map(function (q) {
      const done = questDoneIn(n, q);
      return '<li>' + (done ? '✓' : '○') + ' ' + q.icon + ' ' + esc(q.label) + (q.half ? ' <span class="pq-half">🍃</span>' : '') + '</li>';
    }).join('');
    return '<div class="pweek' + (now ? ' now' : '') + '">' +
      '<div class="pweek-head"><b>' + esc(meta.full) + '</b>' + (now ? '<span class="pweek-now">지금</span>' : '') +
      (state.cleared[n] ? '<span class="pweek-clear">🎉 완주</span>' : '') + '</div>' +
      '<div class="pweek-tag">' + esc(w.tagline) + ' · ' + esc(w.theme) + '</div>' +
      '<div class="pweek-msub">퀘스트 ' + levelProgress(n).done + ' / ' + levelProgress(n).total + ' (절반 모드 ' + (state.halfMode ? 'ON' : 'OFF') + ' · 🍃 = 절반 모드 포함)</div>' +
      '<ul class="pweek-missions pq-list">' + qlist + '</ul>' +
      '<ul class="pweek-list">' + w.preview.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      '</div>';
  }
  function parentModalHTML() {
    const lvBtns = [1, 2, 3, 4].map(function (n) {
      const open = isLevelOpen(n);
      const cleared = isLevelCleared(n);
      return '<button class="lv-pick' + (state.lv === n ? ' active' : '') + (open ? ' open' : ' locked') + (cleared ? ' cleared' : '') + '" data-plv="' + n + '">' +
        '<b>LV.' + n + '</b>' + (cleared ? '<i>🎉</i>' : (open ? '' : '<i>🔒</i>')) + '</button>';
    }).join('');
    const cur = levelData();
    const curMeta = levelMeta();
    return '<div class="modal-head"><h3>👩‍👧 부모님 메뉴</h3><button class="modal-x" id="modalX" aria-label="닫기">✕</button></div>' +
      '<div class="parent-block">' +
      '<div class="pb-title">🗺️ 레벨 (LV.1 ~ LV.4) · 잠금</div>' +
      '<div class="lv-picks">' + lvBtns + '</div>' +
      '<p class="pb-hint">지금은 <b>LV.' + state.lv + ' · ' + esc(curMeta.full.replace(/^LV\.\d+ · /, '')) + '</b> (' + esc(cur.theme) + ')<br>' +
      '퀘스트를 다 깨면 다음 LV가 열려요. 잠긴 LV를 누르면 바로 열 수 있어요.</p>' +
      '<button class="pr-btn pb-free' + (state.free ? ' on' : '') + '" id="pFree">' + (state.free ? '🔓 부모님 자유 이동 켜짐' : '🔒 부모님 자유 이동 꺼짐') + '</button>' +
      '<p class="pb-hint">' + (state.free ? '아이가 LV.1~4를 잠금 없이 마음대로 오갈 수 있어요.' : '켜면 아이가 어느 LV든 자유롭게 열 수 있어요.') + '</p>' +
      '</div>' +
      '<div class="parent-block">' +
      '<div class="pb-title">📋 지금 LV.' + state.lv + ' 퀘스트 · 진도표</div>' +
      levelDetailHTML(state.lv) +
      '</div>' +
      '<div class="parent-block">' +
      '<details class="pb-weeks"><summary>📚 LV.1 ~ LV.4 전체 진도표 보기</summary>' +
      [1, 2, 3, 4].map(levelDetailHTML).join('') + '</details>' +
      '</div>' +
      '<div class="parent-block parent-row">' +
      '<button class="pr-btn" id="pSound">' + (state.soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐') + '</button>' +
      '<button class="pr-btn" id="pHalf">' + (state.halfMode ? '🍃 절반 모드 켜짐' : '🍃 절반 모드 꺼짐') + '</button>' +
      '</div>' +
      '<div class="parent-block">' +
      '<button class="danger-btn" id="resetBtn">🧹 진도 초기화 (별 · 스티커 · 레벨 모두 지우기)</button>' +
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
    if (x) x.addEventListener('click', function () { sfx('tap'); closeModal(); });
    root.querySelectorAll('[data-plv]').forEach(function (b) {
      b.addEventListener('click', function () {
        const n = clampLv(b.getAttribute('data-plv'));
        state.lv = n;
        if (n > state.unlocked) state.unlocked = n;
        save(); sfx('tap');
        showParentModal();
        if (App.go) App.go('home');
      });
    });
    const pf = document.getElementById('pFree');
    if (pf) pf.addEventListener('click', function () {
      state.free = !state.free; save(); sfx('tap'); showParentModal();
      if (App.go) App.go('home');
    });
    const ps = document.getElementById('pSound');
    if (ps) ps.addEventListener('click', function () {
      state.soundOn = !state.soundOn; save(); refreshChrome(); sfx('tap'); showParentModal();
    });
    const ph = document.getElementById('pHalf');
    if (ph) ph.addEventListener('click', function () {
      closeModal();
      setHalfMode(!state.halfMode);
    });
    const rb = document.getElementById('resetBtn');
    if (rb) rb.addEventListener('click', showResetConfirm);
  }
  function showResetConfirm() {
    openModal(
      '<div class="confirm-box">' +
      '<div class="confirm-emoji">🧹</div>' +
      '<h3>정말 모두 지울까요?</h3>' +
      '<p>모은 별 <b>' + state.stars + '개</b>와 스티커 <b>' + state.stickers.length + '장</b>, 레벨 잠금이 모두 사라져요.</p>' +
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
      if (App.go) App.go('home');
    });
  }
  function resetProgress() {
    const keep = { soundOn: state.soundOn, halfMode: state.halfMode };
    const fresh = defaultState();
    fresh.soundOn = keep.soundOn; fresh.halfMode = keep.halfMode;
    Object.keys(state).forEach(function (k) { delete state[k]; });
    Object.assign(state, fresh);
    save();
  }
  function setHalfMode(on) {
    state.halfMode = !!on;
    save();
    refreshChrome();
    if (document.querySelector('.ah-missions')) AREAS.forEach(refreshChips);
    sfx('tap');
    if (!state.cleared[state.lv]) {
      const prog = levelProgress(state.lv);
      if (prog.complete) {
        const from = state.lv;
        state.cleared[from] = true;
        const to = from < 4 ? from + 1 : null;
        if (to) { state.unlocked = Math.max(state.unlocked, to); state.lv = to; }
        else { state.crownUnlocked = true; }
        save();
        if (App.go) App.go('home');
        setTimeout(function () { showLevelUpModal({ from: from, to: to }); }, 380);
        return;
      }
    }
    if (App.tab === 'home' && App.render) App.render();
  }

  Object.assign(App, {
    STORAGE_KEY: STORAGE_KEY, LEGACY_KEY: LEGACY_KEY, AREAS: AREAS, AREA_NAMES: AREA_NAMES, Views: Views,
    dateStr: dateStr, todayStr: todayStr, save: save, ensureDay: ensureDay,
    levelData: levelData, levelMeta: levelMeta, allQuests: allQuests, levelQuests: levelQuests,
    questDone: questDone, questDoneIn: questDoneIn, levelProgress: levelProgress,
    isLevelOpen: isLevelOpen, isLevelCleared: isLevelCleared, playLevel: playLevel,
    count: count, doneList: doneList, record: record, award: award,
    ensureAudio: ensureAudio, sfx: sfx, speak: speak, speakSeq: speakSeq, praise: praise,
    guide: guide, praiseNext: praiseNext, pulseArrow: pulseArrow, GUIDE_TEXT: GUIDE_TEXT, GUIDE_GAP: GUIDE_GAP,
    unlockAudio: unlockAudio, stopAudio: stopAudio, audioPathFor: audioPathFor,
    confetti: confetti, toast: toast, sparkleBurst: sparkleBurst,
    openModal: openModal, closeModal: closeModal, showStickerModal: showStickerModal,
    showParentModal: showParentModal, showLevelUpModal: showLevelUpModal,
    setHalfMode: setHalfMode, resetProgress: resetProgress,
    refreshChrome: refreshChrome, refreshChips: refreshChips, chipsHTML: chipsHTML,
    later: later, beginNav: beginNav, pendingFor: pendingFor, consumePending: consumePending,
    clearPending: clearPending, startQuest: startQuest, journey: journey, nextQuest: nextQuest,
    nextStep: nextStep, hasPendingJourney: hasPendingJourney,
    nextQuestInArea: nextQuestInArea, firstQuestInArea: firstQuestInArea, nextAreaWithQuests: nextAreaWithQuests,
    setQuestMode: setQuestMode, isQuestMode: isQuestMode, showAreaComplete: showAreaComplete,
    AREA_ICON: AREA_ICON,
    esc: esc, shuffle: shuffle, sample: sample, randInt: randInt, hashStr: hashStr,
    seeded: seeded, seededShuffle: seededShuffle, shapeSVG: shapeSVG,
    PENS: PENS, NUM_NATIVE: D.NUM_NATIVE, NUM_SINO: D.NUM_SINO
  });
})();
