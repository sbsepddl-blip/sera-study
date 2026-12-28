/* 🦄 서연이 유니콘 공부 — 영어 놀이 (초직관 UI: 파닉스 · 말하기 · 듣기 · 대화) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUBS = [
    { k: 'phonics', ic: '🔤', l: '파닉스' },
    { k: 'speak', ic: '🗣️', l: '말하기' },
    { k: 'quiz', ic: '👂', l: '듣기' },
    { k: 'dialogue', ic: '💬', l: '대화' }
  ];

  const E = {
    sub: 'phonics', week: null,
    speakIdx: 0, heard: {},
    q: null, qWrong: [],
    dlgIdx: 0, dlgStep: 0, dlgAnswers: [], dlgWrong: [], dlgFinished: false
  };
  let quizTimer = null, speakTimer = null;

  function ed() { return App.weekData().english; }
  function W(word) { return D.WORDS[word] || { word: word, ko: '', emoji: '🔤' }; }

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

  function render(root) {
    if (E.week !== App.state.week) {
      E.week = App.state.week;
      E.sub = 'phonics'; E.speakIdx = 0; E.heard = {};
      E.q = null; E.qWrong = [];
      E.dlgIdx = 0; E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false;
    }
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
    clearTimeout(quizTimer); clearTimeout(speakTimer);
    const body = document.getElementById('englishBody');
    if (!body) return;
    body.className = 'area-body sub-' + E.sub;
    if (E.sub === 'phonics') renderPhonics(body);
    else if (E.sub === 'speak') renderSpeak(body);
    else if (E.sub === 'quiz') renderQuiz(body);
    else renderDialogue(body);
  }

  function quizGoal() {
    const m = App.missions('english').filter(function (x) { return x.key === 'quiz'; })[0];
    return m ? m.goal : 2;
  }

  /* ================= 파닉스 ================= */
  function renderPhonics(body) {
    const data = ed();
    const done = App.doneList('english', 'phonics');
    body.innerHTML =
      '<div class="panel phonics-panel">' +
      '  <div class="phonics-grid">' +
      data.letters.map(function (l) {
        return '<button class="phonics-card' + (done.indexOf(l.letter) !== -1 ? ' done' : '') + '" data-letter="' + l.letter + '" aria-label="' + l.letter + ' ' + l.word + '">' +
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
        const l = data.letters.find(function (x) { return x.letter === letter; });
        if (!l) return;
        bump(btn);
        App.speak(l.say + ', ' + l.say + ', ' + l.word, 'en-US', { rate: 0.72, pitch: 1.05 });
        App.award('english', 'phonics', l.letter);
        btn.classList.add('done');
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
      App.award('english', 'speak', wordKey);
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '🔤'] });
      const dots = body.querySelectorAll('.rdot');
      if (dots[E.speakIdx]) dots[E.speakIdx].classList.add('done');
      clearTimeout(speakTimer);
      speakTimer = setTimeout(function () {
        if (E.sub !== 'speak' || !document.getElementById('englishBody')) return;
        E.speakIdx = (E.speakIdx + 1) % words.length;
        renderSpeak(body);
      }, 1000);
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
          body.querySelectorAll('.quiz-opt').forEach(function (x) { x.disabled = true; });
          App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
          App.award('english', 'quiz', q.word);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔤'] });
          clearTimeout(quizTimer);
          quizTimer = setTimeout(function () {
            if (E.sub !== 'quiz' || !document.getElementById('englishBody')) return;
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

  /* ================= 대화 ================= */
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
      (E.dlgFinished ? '<button class="btn primary ready" id="dlgNext" aria-label="다음 대화">▶</button>' : '') +
      '  </div>' +
      '  <div class="dlg-chat" id="dlgChat">' + chat + '</div>' +
      '  <div class="dlg-foot">' +
      (cur && cur.who === 'uni' && !E.dlgFinished
        ? '<button class="dlg-continue btn primary big" id="dlgContinue" aria-label="이제 내가 답할래">👆</button>'
        : '') +
      '  </div>' +
      '</div>';

    body.querySelectorAll('.dlg-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        App.sfx('tap');
        E.dlgIdx = parseInt(c.getAttribute('data-dlg'), 10) || 0;
        E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false;
        renderDialogue(body);
        speakUni();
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
      E.dlgStep++;
      renderDialogue(body);
    });
    const nxt = document.getElementById('dlgNext');
    if (nxt) nxt.addEventListener('click', function () {
      App.sfx('tap');
      E.dlgIdx = (E.dlgIdx + 1) % list.length;
      E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false;
      renderDialogue(body);
      speakUni();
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
            App.award('english', 'dialogue', dlg.id);
            App.confetti(22, { emojis: ['✨', '⭐', '💜', '💬'] });
            renderDialogue(body);
          } else {
            renderDialogue(body);
            const nextStep = steps[E.dlgStep];
            if (nextStep && nextStep.who === 'uni') {
              setTimeout(function () {
                if (E.sub === 'dialogue' && document.getElementById('dlgChat')) App.speak(nextStep.speak || nextStep.text, 'en-US', { rate: 0.72, pitch: 1.05 });
              }, 650);
            }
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

    function speakUni() {
      const st = steps[Math.min(E.dlgStep, steps.length - 1)];
      if (st && st.who === 'uni') App.speak(st.speak || st.text, 'en-US', { rate: 0.72, pitch: 1.05 });
    }
    if (!E.dlgSpokenAt || E.dlgSpokenAt !== E.dlgIdx + ':' + E.dlgStep + ':' + E.week) {
      E.dlgSpokenAt = E.dlgIdx + ':' + E.dlgStep + ':' + E.week;
      if (cur && cur.who === 'uni' && E.dlgStep === 0) {
        const t = setTimeout(function () {
          if (E.sub === 'dialogue' && document.getElementById('dlgChat')) speakUni();
        }, 320);
        quizTimer = t;
      }
    }
  }

  Views.english = { render: render };
})();
