/* 🦄 서연이 유니콘 공부 — 영어 놀이 (파닉스 · 따라 말하기 · 듣고 퀴즈 · 대화) */
(function () {
  'use strict';
  const App = window.App, D = window.SSData, Views = window.Views;

  const SUBS = [
    { k: 'phonics', l: '🔤 파닉스' },
    { k: 'speak', l: '🗣️ 따라 말하기' },
    { k: 'quiz', l: '👂 듣고 퀴즈' },
    { k: 'dialogue', l: '💬 대화' }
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

  function render(root) {
    if (E.week !== App.state.week) {
      E.week = App.state.week;
      E.sub = 'phonics'; E.speakIdx = 0; E.heard = {};
      E.q = null; E.qWrong = [];
      E.dlgIdx = 0; E.dlgStep = 0; E.dlgAnswers = []; E.dlgWrong = []; E.dlgFinished = false;
    }
    const w = App.weekData();
    root.innerHTML =
      '<section class="area-view area-english" data-area="english">' +
      '  <div class="area-head">' +
      '    <div class="ah-left">' +
      '      <span class="ah-badge english-badge">ABC</span>' +
      '      <div class="ah-titles">' +
      '        <h2>영어 놀이 <small>' + w.label + ' · ' + App.esc(w.title) + '</small></h2>' +
      '        <p class="ah-desc">' + App.esc(w.english.desc) + '</p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="ah-missions" data-area-chips="english">' + App.chipsHTML('english') + '</div>' +
      '  </div>' +
      '  <div class="sub-tabs" role="tablist">' +
      SUBS.map(function (s) {
        return '<button class="sub-tab' + (E.sub === s.k ? ' active' : '') + '" data-sub="' + s.k + '" role="tab" aria-selected="' + (E.sub === s.k) + '">' + s.l + '</button>';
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

  /* ================= 파닉스 ================= */
  function renderPhonics(body) {
    const data = ed();
    const done = App.doneList('english', 'phonics');
    body.innerHTML =
      '<div class="panel phonics-panel">' +
      '  <p class="hint">글자를 누르면 <b>알파벳 이름</b> 대신 <b>소리</b>가 나와! 👂</p>' +
      '  <div class="phonics-grid">' +
      data.letters.map(function (l) {
        return '<button class="phonics-card' + (done.indexOf(l.letter) !== -1 ? ' done' : '') + '" data-letter="' + l.letter + '">' +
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
      '    <button class="btn soft big" id="speakListen">🔊 소리 듣기</button>' +
      '    <button class="btn primary big' + (heard ? ' ready' : '') + '" id="speakDone">🗣️ 말했어요!</button>' +
      '  </div>' +
      '  <div class="read-msg" id="speakMsg">' + (isDone ? '⭐ 오늘 이 단어를 말했어요!' : heard ? '이제 따라 말하고 눌러 봐!' : '먼저 🔊 소리를 듣고 따라 말해 보자!') + '</div>' +
      '</div>';

    const listen = document.getElementById('speakListen');
    const doneBtn = document.getElementById('speakDone');
    const msg = document.getElementById('speakMsg');
    listen.addEventListener('click', function () {
      bump(listen);
      E.heard[wordKey] = true;
      App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
      doneBtn.classList.add('ready');
      msg.textContent = '이제 따라 말하고 눌러 봐!';
    });
    doneBtn.addEventListener('click', function () {
      if (!E.heard[wordKey] && App.doneList('english', 'speak').indexOf(wordKey) === -1) {
        App.sfx('wrong');
        msg.textContent = '먼저 🔊 소리를 들어 볼까?';
        bump(listen);
        return;
      }
      bump(doneBtn);
      App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
      const res = App.award('english', 'speak', wordKey);
      msg.textContent = res.fresh ? '참 잘했어요! 별 ⭐ +1' : '또 말했구나! 최고예요 💜';
      App.confetti(14, { emojis: ['✨', '⭐', '💜', '🔤'] });
      const dots = body.querySelectorAll('.rdot');
      if (dots[E.speakIdx]) dots[E.speakIdx].classList.add('done');
      clearTimeout(speakTimer);
      speakTimer = setTimeout(function () {
        if (E.sub !== 'speak' || !document.getElementById('englishBody')) return;
        E.speakIdx = (E.speakIdx + 1) % words.length;
        renderSpeak(body);
      }, 1100);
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
    const solvedCount = Math.min(App.count('english', 'quiz'), App.missions('english').filter(function (m) { return m.key === 'quiz'; })[0].goal);
    body.innerHTML =
      '<div class="panel quiz-panel">' +
      '  <div class="quiz-top">' +
      '    <button class="quiz-listen" id="quizListen">🔊<span>다시 듣기</span></button>' +
      '    <div class="quiz-q">무슨 말일까? 그림을 골라 봐! 👇</div>' +
      '    <div class="quiz-prog">' + solvedCount + ' / ' + App.missions('english').filter(function (m) { return m.key === 'quiz'; })[0].goal + '</div>' +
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
      '  <div class="quiz-msg" id="quizMsg">소리를 잘 듣고 알맞은 그림을 눌러 봐!</div>' +
      '</div>';

    const listen = document.getElementById('quizListen');
    listen.addEventListener('click', function () {
      bump(listen);
      App.speak(wd.word, 'en-US', { rate: 0.7, pitch: 1.05 });
    });

    body.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const opt = btn.getAttribute('data-word');
        const msg = document.getElementById('quizMsg');
        if (opt === q.word) {
          App.sfx('pop');
          btn.classList.add('correct');
          body.querySelectorAll('.quiz-opt').forEach(function (x) { x.disabled = true; });
          msg.textContent = '🎉 정답! ' + wd.word + ' — ' + wd.ko;
          App.speak(wd.word, 'en-US', { rate: 0.72, pitch: 1.05 });
          const res = App.award('english', 'quiz', q.word);
          App.confetti(16, { emojis: ['✨', '⭐', '💜', '🔤'] });
          clearTimeout(quizTimer);
          quizTimer = setTimeout(function () {
            if (E.sub !== 'quiz' || !document.getElementById('englishBody')) return;
            E.q = null;
            renderQuiz(body);
            if (E.q) App.speak(W(E.q.word).word, 'en-US', { rate: 0.7, pitch: 1.05 });
          }, 1000);
        } else {
          App.sfx('wrong');
          if (E.qWrong.indexOf(opt) === -1) E.qWrong.push(opt);
          btn.classList.add('wrong');
          btn.disabled = true;
          bump(btn);
          msg.textContent = '다시 들어 볼까? 🔊 버튼을 눌러 봐!';
        }
      });
    });

    // 첫 문제는 소리 안내 (이미 터치로 들어왔으니 재생 시도)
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
    if (E.dlgFinished) {
      chat += '<div class="dlg-finish">🎉 대화 성공! 멋진 영어였어요! <b>별 ⭐ +1</b></div>';
    } else if (cur && cur.who === 'kid') {
      chat += '<div class="dlg-reply"><div class="dlg-reply-title">🧒 뭐라고 답할까?</div><div class="dlg-options">' +
        cur.options.map(function (op) {
          return '<button class="dlg-opt' + (E.dlgWrong.indexOf(op) !== -1 ? ' wrong' : '') + '" data-opt="' + App.esc(op) + '"' + (op === cur.answer ? ' data-correct="1"' : '') + '>' + App.esc(op) + '</button>';
        }).join('') +
        '</div></div>';
    }

    body.innerHTML =
      '<div class="panel dlg-panel">' +
      '  <div class="dlg-head">' +
      '    <div class="dlg-titles">💬 ' + App.esc(dlg.title) + ' <small>' + (E.dlgStep + 1 > steps.length ? '끝!' : Math.min(E.dlgStep + 1, steps.length) + ' / ' + steps.length) + '</small></div>' +
      '    <div class="dlg-chips">' +
      list.map(function (d, i) {
        return '<button class="dlg-chip' + (i === E.dlgIdx ? ' active' : '') + '" data-dlg="' + i + '">' + (i + 1) + '번 대화</button>';
      }).join('') +
      (E.dlgFinished ? '<button class="btn primary small" id="dlgNext">다음 대화 →</button>' : '') +
      '    </div>' +
      '  </div>' +
      '  <div class="dlg-chat" id="dlgChat">' + chat + '</div>' +
      '  <div class="dlg-foot">' +
      (cur && cur.who === 'uni' && !E.dlgFinished
        ? '<button class="dlg-continue" id="dlgContinue">👆 다 들었어! 이제 내가 답할래</button>'
        : '<span class="dlg-tip">' + (E.dlgFinished ? '다른 대화도 골라서 해 보자! 💜' : '알맞은 대답을 눌러 봐! 💜') + '</span>') +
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
    // 처음 대화 화면에 들어오면 유니콘 인사 읽어 주기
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
