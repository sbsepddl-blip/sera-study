/* 🦄 서연이 유니콘 공부 v2 — 라우터 & 부팅 */
(function () {
  'use strict';
  const App = window.App;
  const TABS = ['home', 'hangul', 'math', 'english', 'logic', 'stickers'];

  App.tab = 'home';

  App.go = function (tab, opts) {
    if (TABS.indexOf(tab) === -1) tab = 'home';
    opts = opts || {};
    if (!opts.keepPending) { App.clearPending(); if (App.setQuestMode) App.setQuestMode(false); }
    App.tab = tab;
    App.beginNav();
    App.render();
  };

  App.render = function () {
    const view = document.getElementById('view');
    if (!view) return;
    view.scrollTop = 0;
    document.querySelectorAll('#tabbar .tab-btn').forEach(function (b) {
      const on = b.getAttribute('data-tab') === App.tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const def = window.Views[App.tab];
    if (def && def.render) {
      def.render(view);
    } else if (window.Views.home) {
      window.Views.home.render(view);
    }
    App.refreshChrome();
  };

  function isPortrait() { return window.innerHeight > window.innerWidth; }

  function init() {
    document.querySelectorAll('#tabbar .tab-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        App.ensureAudio();
        App.sfx('tap');
        App.go(b.getAttribute('data-tab'));
      });
    });
    const brand = document.getElementById('brandBtn');
    if (brand) brand.addEventListener('click', function () { App.sfx('tap'); App.go('home'); });

    const sound = document.getElementById('soundBtn');
    if (sound) sound.addEventListener('click', function () {
      App.state.soundOn = !App.state.soundOn;
      App.save();
      if (!App.state.soundOn) App.stopAudio();
      App.refreshChrome();
      App.sfx('tap');
      App.toast(App.state.soundOn ? '소리를 켰어요' : '음소거했어요', App.state.soundOn ? '🔊' : '🔇');
    });

    const parent = document.getElementById('parentBtn');
    if (parent) parent.addEventListener('click', function () { App.sfx('tap'); App.showParentModal(); });

    // iPad 사파리 / 피클 미니앱 WebView: 첫 터치에 오디오 잠금 해제(mp3 <audio>) + WebAudio
    document.addEventListener('pointerdown', function () {
      App.ensureAudio();
      App.unlockAudio();
      try { if ('speechSynthesis' in window) window.speechSynthesis.getVoices(); } catch (e) { /* noop */ }
    }, { passive: true });

    // 가로/세로가 바뀌면 퀘스트 맵(지그재그 길)을 다시 그림
    let wasPortrait = isPortrait();
    let rzT = null;
    window.addEventListener('resize', function () {
      clearTimeout(rzT);
      rzT = setTimeout(function () {
        const now = isPortrait();
        if (now !== wasPortrait) {
          wasPortrait = now;
          if (App.tab === 'home' && App.render) App.render();
        } else if (App.tab === 'home' && window.Views.home && window.Views.home.relayout) {
          window.Views.home.relayout();
        }
      }, 140);
    });

    App.ensureDay();
    App.refreshChrome();
    App.render();

    // 서비스 워커 (오프라인 캐시)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* noop */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
