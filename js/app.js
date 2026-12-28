/* 🦄 서연이 유니콘 공부 — 라우터 & 부팅 */
(function () {
  'use strict';
  const App = window.App;
  const TABS = ['home', 'hangul', 'math', 'english', 'logic', 'stickers'];

  App.tab = 'home';

  App.go = function (tab) {
    if (TABS.indexOf(tab) === -1) tab = 'home';
    App.tab = tab;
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
      App.refreshChrome();
      App.sfx('tap');
      App.toast(App.state.soundOn ? '소리를 켰어요' : '음소거했어요', App.state.soundOn ? '🔊' : '🔇');
    });

    const parent = document.getElementById('parentBtn');
    if (parent) parent.addEventListener('click', function () { App.sfx('tap'); App.showParentModal(); });

    // iPad 사파리: 첫 터치에 오디오/말하기 잠금 해제
    document.addEventListener('pointerdown', function () {
      App.ensureAudio();
      try { if ('speechSynthesis' in window) window.speechSynthesis.getVoices(); } catch (e) { /* noop */ }
    }, { passive: true });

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
