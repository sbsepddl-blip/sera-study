/* 🦄 서연이 유니콘 공부 v2 — 영어 놀이 (파닉스 · 말하기 · 듣기 · 대화 + 자동 다음!) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUBS = [
    { k: 'phonics', ic: '🔤', l: '파닉스' },
    { k: 'speak', ic: '🗣️', l: '말하기' },
    { k: 'quiz', ic: '👂', l: '듣기' },
    { k: 'dialogue', ic: '💬', l: '대화' }
  ];
  const AUTO_MS = 1000;
  const QUEST_MS = 1100;

  const E = {
    sub: 'phonics', week: null,
    phonicsIdx: 0,
    speakIdx: 0, heard: {},
    q: null, qWrong: [],
    dlgIdx: 0, dlgStep: 0, dlgAnswers: [], dlgWrong: [], dlgFinished: false, dlgSpokenAt: null
  };
  let quizTimer = null, speakTimer = null, phonicsTimer = null, dlgTimer = null;

  function ed() { return App.levelData().english; }
  function W(word) { return D.WORDS[word] || { word: word, ko: '', emoji: '🔤' }; }
  function alive() { return App.tab === 'english' && !!document.getElementById('englishBody'); }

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

  function applyPending() {
    const p = App.pendingFor('english');
    if (!p) return;
    App.consumePending();
    if (p.sub) E.sub = p.sub;
    if (p.sub === 'phonics' && p.item) {
      const i = ed().letters.findIndex(function (l) { return l.letter === p.item; });
      if (i >= 0) E.phonicsIdx = i;
    } else if (p.sub === 'speak' && p.item) {
      const i = ed().words.indexOf(p.item);
      if (i >= 0) E.speakIdx = i;
    } else if (p.sub === 'dialogue') {
      E.dlgIdx = 0; E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
    }
  }

  function render(root) {
    if (E.week !== App.state.lv) {
      E.week = App.state.lv;
      E.sub = 'phonics'; E.phonicsIdx = 0; E.speakIdx = 0; E.heard = {};
      E.q = null; E.qWrong = [];
      E.dlgIdx = 0; E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
    }
    applyPending();
    root.innerHTML =
      '<section class="area-view area-english" data-area="english">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge english-badge">ABC</span>' +
      '      <h2>영어</h2>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="english">' + App.chipsHTML('english') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      SUBS.map(function (s) {
        return '<button class="sub-tab' + (E.sub === s.k ? ' active' : '') + '" data-sub="' + s.k + '" role="tab" aria-selected="' + (E.sub === s.k) + '"><span class="st-ic">' + s.ic + '</span>' + s.l + '</button>';
      }).join('') +
      '  </div>' +
      '  <div class="area-body" id="englishBody"></div>' +
      '</section>';

    root.querySelectorAll('.sub-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        if (E.sub === b.getAttribute('data-sub')) return;
        App.sfx('tap');
        E.sub = b.getAttribute('data-sub');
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
    clearTimeout(quizTimer); clearTimeout(speakTimer); clearTimeout(phonicsTimer); clearTimeout(dlgTimer);
    /* 끝난 문제·대화로 다시 들어오면 다음으로 (자동 넘김 중에 나갔던 경우) */
    if (E.sub === 'quiz' && E.qSolved) { E.q = null; E.qSolved = false; }
    if (E.sub === 'dialogue' && E.dlgFinished) {
      const n = (ed().dialogues || []).length || 1;
      E.dlgIdx = (E.dlgIdx + 1) % n;
      E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
    }
    const body = document.getElementById('englishBody');
    if (!body) return;
    body.className = 'area-body sub-' + E.sub;
    if (E.sub === 'phonics') renderPhonics(body);
    else if (E.sub === 'speak') renderSpeak(body);
    else if (E.sub === 'quiz') renderQuiz(body);
    else renderDialogue(body);
  }

  function quizGoal() {
    const list = App.levelQuests().filter(function (q) { return q.sub === 'quiz'; });
    return Math.max(1, list.length);
  }

  /* ================= 파닉스 ================= */
  function renderPhonics(body) {
    const data = ed();
    const done = App.doneList('english', 'phonics');
    if (E.phonicsIdx >= data.letters.length) E.phonicsIdx = 0;
    body.innerHTML =
      '<div class="panel phonics-panel">' +
      '  <div class="phonics-grid">' +
      data.letters.map(function (l, i) {
        return '<button class="phonics-card' + (done.indexOf(l.letter) !== -1 ? ' done' : '') + (i === E.phonicsIdx ? ' cur' : '') + '" data-letter="' + l.letter + '" aria-label="' + l.letter + ' ' + l.word + '">' +
          '<span class="pc-letter">' + l.letter + '</span>' +
          '<span class="pc-sound">' + l.sound + '</span>' +
          '<span class="pc-emoji">' + l.emoji + '</span>' +
          '<span class="pc-word">' + App.esc(l.word) + '</span>' +
          '<span class="pc-ko">' + App.esc(l.ko) + '</span>' +
          '<span class="pc-check">✓</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '</div>';

    body.querySelectorAll('.phonics-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const letter = btn.getAttribute('data-letter');
        const idx = data.letters.findIndex(function (x) { return x.letter === letter; });
        const l = data.letters[idx];
        if (!l) return;
        E.phonicsIdx = idx;
        bump(btn);
        App.speak(l.say + ', ' + l.say + ', ' + l.word, 'en-US', { rate: 0.72, pitch: 1.05 });
        const res = App.award('english', 'phonics', l.letter);
        btn.classList.add('done');
        clearTimeout(phonicsTimer);
        if (App.journey(res, QUEST_MS)) return;
        phonicsTimer = setTimeout(function () {
          if (!alive() || E.sub !== 'phonics') return;
          E.phonicsIdx = (E.phonicsIdx + 1) % data.letters.length;
          renderPhonics(body);
        }, AUTO_MS);
      });
    });
  }

  /* ================= 따라 말하기 ================= */
  function renderSpeak(body) {
    const words = ed().words;
    if (E.speakIdx >= words.length) E.speakIdx = 0;
    const wordKey = words[E.speakIdx];
    const wd = W(wordKey);
    const done = App.doneList('english', 'speak');
    const isDone = done.indexOf(wordKey) !== -1;
    const heard = !!E.heard[wordKey] || isDone;
    body.innerHTML =
      '<div class="panel read-panel english-speak-panel">' +
      '  <div class="read-dots">' +
      words.map(function (w, i) {
        return '<span class="rdot' + (done.indexOf(w) !== -1 ? ' done' : '') + (i === E.speakIdx ? ' cur' : '') + '"></span>';
      }).join('') +
      '  </div>' +
      '  <div class="read-emoji">' + wd.emoji + '</div>' +
      '  <div class="read-word en-word">' + App.esc(wd.word) + '</div>' +
      '  <div class="read-sub">' + App.esc(wd.ko) + '</div>' +
      '  <div class="read-actions">' +
      '    <button class="btn soft round big' + (heard ? '' : ' ready') + '" id="speakListen" aria-label="소리 듣기">🔊</button>' +
      '    <button class="btn primary round big' + (heard ? ' ready' : '') + '" id="speakDone" aria-label="말했어요">✓</button>' +
      '  </div>' +
      '</div>';

    const listen = document.getElementById('speakListen');
    const doneBtn = document.getElementById('speakDone');
    listen.addEventListener('click', function () {
      bump(listen);
      E.heard[wordKey] = true;
      App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
      listen.classList.remove('ready');
      doneBtn.classList.add('ready');
    });
    doneBtn.addEventListener('click', function () {
      if (!E.heard[wordKey] && App.doneList('english', 'speak').indexOf(wordKey) === -1) {
        App.sfx('wrong');
        nudge(listen);
        return;
      }
      bump(doneBtn);
      App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
      const res = App.award('english', 'speak', wordKey);
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '🔤'] });
      const dots = body.querySelectorAll('.rdot');
      if (dots[E.speakIdx]) dots[E.speakIdx].classList.add('done');
      clearTimeout(speakTimer);
      if (App.journey(res, QUEST_MS)) return;
      speakTimer = setTimeout(function () {
        if (!alive() || E.sub !== 'speak') return;
        E.speakIdx = (E.speakIdx + 1) % words.length;
        renderSpeak(body);
      }, AUTO_MS);
    });
  }

  /* ================= 듣고 퀴즈 ================= */
  function newQuiz() {
    const pool = ed().quizWords;
    const done = App.doneList('english', 'quiz');
    let word = pool[0], tries = 0;
    do {
      word = pool[Math.floor(Math.random() * pool.length)];
      tries++;
    } while (done.indexOf(word) !== -1 && tries < 60);
    const others = App.shuffle(pool.filter(function (w) { return w !== word && W(w).emoji !== W(word).emoji; }));
    const opts = App.shuffle([word].concat(others.slice(0, 2)));
    E.q = { word: word, options: opts };
    E.qWrong = [];
    E.qSolved = false;
  }

  function renderQuiz(body) {
    if (!E.q) newQuiz();
    const q = E.q;
    const wd = W(q.word);
    const solvedCount = Math.min(App.count('english', 'quiz'), quizGoal());
    const dots = [];
    for (let i = 0; i < quizGoal(); i++) dots.push('<span class="adot' + (i < solvedCount ? ' done' : '') + '"></span>');
    body.innerHTML =
      '<div class="panel quiz-panel">' +
      '  <div class="quiz-top">' +
      '    <button class="quiz-listen btn primary round big" id="quizListen" aria-label="다시 듣기">🔊</button>' +
      '    <div class="quiz-dots" aria-hidden="true">' + dots.join('') + '</div>' +
      '  </div>' +
      '  <div class="quiz-options">' +
      q.options.map(function (opt) {
        const o = W(opt);
        const isRight = opt === q.word;
        return '<button class="quiz-opt" data-word="' + opt + '"' + (isRight ? ' data-correct="1"' : '') + '>' +
          '<span class="qo-emoji">' + o.emoji + '</span>' +
          '<span class="qo-word">' + App.esc(o.word) + '</span>' +
          '</button>';
      }).join('') +
      '  </div>' +
      '</div>';

    const listen = document.getElementById('quizListen');
    listen.addEventListener('click', function () {
      bump(listen);
      App.speak(wd.word, 'en-US', { rate: 0.7, pitch: 1.05 });
    });

    body.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const opt = btn.getAttribute('data-word');
        if (opt === q.word) {
          App.sfx('pop');
          btn.classList.add('correct');
          E.qSolved = true;
          body.querySelectorAll('.quiz-opt').forEach(function (x) { x.disabled = true; });
          App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
          const res = App.award('english', 'quiz', q.word);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔤'] });
          clearTimeout(quizTimer);
          if (App.journey(res, QUEST_MS + 50)) return;
          quizTimer = setTimeout(function () {
            if (!alive() || E.sub !== 'quiz') return;
            E.q = null;
            renderQuiz(body);
            if (E.q) App.speak(W(E.q.word).word, 'en-US', { rate: 0.7, pitch: 1.05 });
          }, 950);
        } else {
          App.sfx('wrong');
          if (E.qWrong.indexOf(opt) === -1) E.qWrong.push(opt);
          btn.classList.add('wrong');
          btn.disabled = true;
          bump(btn);
        }
      });
    });

    if (!q.played) {
      q.played = true;
      const t = setTimeout(function () {
        if (E.sub === 'quiz' && E.q === q && document.getElementById('quizListen')) App.speak(wd.word, 'en-US', { rate: 0.7, pitch: 1.05 });
      }, 320);
      quizTimer = t;
    }
  }

  /* ================= 대화 (유니콘 말 → 자동으로 내 차례 / 내 차례 답하면 다음 대화로 자동!) ================= */
  function renderDialogue(body) {
    const data = ed();
    const list = data.dialogues || [];
    if (E.dlgIdx >= list.length) E.dlgIdx = 0;
    const dlg = list[E.dlgIdx];
    const steps = dlg.steps;
    if (E.dlgStep > steps.length) E.dlgStep = steps.length;
    const cur = steps[E.dlgStep];

    let chat = '';
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (st.who === 'uni') {
        if (i <= E.dlgStep) {
          chat += '<div class="dlg-row uni">' +
            '<span class="dlg-avatar">🦄</span>' +
            '<div class="dlg-bubble uni-bubble">' +
            (st.pic ? '<span class="dlg-pic">' + st.pic + '</span>' : '') +
            '<span class="dlg-text">' + App.esc(st.text) + '</span>' +
            '<span class="dlg-ko">' + App.esc(st.ko || '') + '</span>' +
            (i === E.dlgStep ? '<button class="dlg-hear" data-hear="' + i + '" aria-label="다시 듣기">🔊</button>' : '') +
            '</div></div>';
        }
      } else {
        const ans = E.dlgAnswers[i];
        if (ans) {
          chat += '<div class="dlg-row kid">' +
            '<div class="dlg-bubble kid-bubble"><span class="dlg-text">' + App.esc(ans) + '</span><span class="dlg-ok">✓</span></div>' +
            '<span class="dlg-avatar kid-avatar">🧒</span>' +
            '</div>';
        }
      }
    }
    if (E.dlgFinished) chat += '<div class="dlg-finish" aria-hidden="true">🎉</div>';
    if (!E.dlgFinished && cur && cur.who === 'kid') {
      chat += '<div class="dlg-options">' +
        cur.options.map(function (op) {
          return '<button class="dlg-opt' + (E.dlgWrong.indexOf(op) !== -1 ? ' wrong' : '') + '" data-opt="' + App.esc(op) + '"' + (op === cur.answer ? ' data-correct="1"' : '') + '>' + App.esc(op) + '</button>';
        }).join('') +
        '</div>';
    }

    body.innerHTML =
      '<div class="panel dlg-panel">' +
      '  <div class="dlg-head">' +
      '    <div class="dlg-chips">' +
      list.map(function (d, i) {
        return '<button class="dlg-chip' + (i === E.dlgIdx ? ' active' : '') + '" data-dlg="' + i + '" aria-label="' + (i + 1) + '번 대화">' + (i + 1) + '</button>';
      }).join('') +
      '    </div>' +
      (E.dlgFinished ? '<button class="btn soft round mini" id="dlgNext" aria-label="다음 대화">▶</button>' : '') +
      '  </div>' +
      '  <div class="dlg-chat" id="dlgChat">' + chat + '</div>' +
      '  <div class="dlg-foot">' +
      (cur && cur.who === 'uni' && !E.dlgFinished
        ? '<button class="dlg-continue btn primary big" id="dlgContinue" aria-label="이제 내가 답할래">👆</button>'
        : '') +
      '  </div>' +
      '</div>';

    function speakUni() {
      const st = steps[Math.min(E.dlgStep, steps.length - 1)];
      if (st && st.who === 'uni') App.speak(st.speak || st.text, 'en-US', { rate: 0.72, pitch: 1.05 });
    }

    body.querySelectorAll('.dlg-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        App.sfx('tap');
        clearTimeout(dlgTimer);
        E.dlgIdx = parseInt(c.getAttribute('data-dlg'), 10) || 0;
        E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
        renderDialogue(body);
      });
    });
    body.querySelectorAll('[data-hear]').forEach(function (h) {
      h.addEventListener('click', function () {
        bump(h);
        speakUni();
      });
    });
    const cont = document.getElementById('dlgContinue');
    if (cont) cont.addEventListener('click', function () {
      if (!cur || cur.who !== 'uni') return;
      App.sfx('tap');
      clearTimeout(dlgTimer);
      E.dlgStep++;
      renderDialogue(body);
    });
    const nxt = document.getElementById('dlgNext');
    if (nxt) nxt.addEventListener('click', function () {
      App.sfx('tap');
      clearTimeout(dlgTimer);
      E.dlgIdx = (E.dlgIdx + 1) % list.length;
      E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
      renderDialogue(body);
    });

    body.querySelectorAll('.dlg-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!cur || cur.who !== 'kid') return;
        const opt = btn.getAttribute('data-opt');
        if (opt === cur.answer) {
          App.sfx('pop');
          E.dlgAnswers[E.dlgStep] = opt;
          E.dlgWrong = [];
          App.speak(cur.speak || opt, 'en-US', { rate: 0.72, pitch: 1.05 });
          E.dlgStep++;
          if (E.dlgStep >= steps.length) {
            E.dlgFinished = true;
            const res = App.award('english', 'dialogue', dlg.id);
            App.confetti(22, { emojis: ['✨', '⭐', '💜', '💬'] });
            renderDialogue(body);
            clearTimeout(dlgTimer);
            if (App.journey(res, QUEST_MS + 150)) return;
            dlgTimer = setTimeout(function () {
              if (!alive() || E.sub !== 'dialogue') return;
              E.dlgIdx = (E.dlgIdx + 1) % list.length;
              E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false; E.dlgSpokenAt = null;
              renderDialogue(body);
            }, AUTO_MS + 350);
          } else {
            renderDialogue(body);
          }
        } else {
          App.sfx('wrong');
          if (E.dlgWrong.indexOf(opt) === -1) E.dlgWrong.push(opt);
          bump(btn);
          btn.classList.add('wrong');
          btn.disabled = true;
        }
      });
    });

    /* 유니콘 차례 → 🔊 말하고 잠시 뒤 자동으로 아이 차례(또는 다음 대화)로 넘어감 */
    if (cur && cur.who === 'uni' && !E.dlgFinished) {
      const key = E.dlgIdx + ':' + E.dlgStep + ':' + App.state.lv + ':' + (E.dlgFinished ? 'f' : 'n');
      if (E.dlgSpokenAt !== key) {
        E.dlgSpokenAt = key;
        const t = setTimeout(function () {
          if (!alive() || E.sub !== 'dialogue') return;
          speakUni();
        }, E.dlgStep === 0 ? 320 : 180);
        quizTimer = t;
      }
      const text = cur.speak || cur.text || '';
      const wait = Math.min(3000, 1300 + text.length * 75);
      clearTimeout(dlgTimer);
      dlgTimer = setTimeout(function () {
        if (!alive() || E.sub !== 'dialogue') return;
        if (!E.dlgFinished && E.dlgStep + 1 < steps.length) {
          E.dlgStep++;
          renderDialogue(body);
        }
      }, wait);
    }
  }

  Views.english = { render: render };
})();
