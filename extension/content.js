// world: MAIN — runs in page JS context, bypasses CSP, overrides run before page scripts.

(function () {

  // ── Fake fullscreen state ───────────────────────────────────────────────────

  let _fakeEl = null;

  Object.defineProperty(Document.prototype, 'fullscreenEnabled',       { get: () => true, configurable: true });
  Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => true, configurable: true });
  Object.defineProperty(Document.prototype, 'fullscreenElement',       { get: () => _fakeEl, configurable: true });
  Object.defineProperty(Document.prototype, 'webkitFullscreenElement', { get: () => _fakeEl, configurable: true });
  Object.defineProperty(Document.prototype, 'webkitIsFullScreen',      { get: () => _fakeEl !== null, configurable: true });

  function fire(el) {
    document.dispatchEvent(new Event('fullscreenchange',       { bubbles: true }));
    document.dispatchEvent(new Event('webkitfullscreenchange', { bubbles: true }));
    if (el) {
      el.dispatchEvent(new Event('fullscreenchange',       { bubbles: true }));
      el.dispatchEvent(new Event('webkitfullscreenchange', { bubbles: true }));
    }
  }

  function enterFake(el) {
    _fakeEl = el;
    el.classList.add('__ffs__');
    el.classList.add('ytp-fullscreen');          // make YouTube's UI think it's fullscreen
    document.documentElement.classList.add('__ffs-active__');
    fire(el);
    document.addEventListener('keydown', onEsc);
  }

  function exitFake() {
    if (!_fakeEl) return;
    const el = _fakeEl;
    _fakeEl = null;
    el.classList.remove('__ffs__');
    el.classList.remove('ytp-fullscreen');
    document.documentElement.classList.remove('__ffs-active__');
    fire(el);
    document.removeEventListener('keydown', onEsc);
  }

  function onEsc(e) { if (e.key === 'Escape') exitFake(); }

  // API override — catches any programmatic requestFullscreen() call
  const enter = function () { enterFake(this); return Promise.resolve(); };
  const exit  = function () { exitFake();      return Promise.resolve(); };

  Element.prototype.requestFullscreen        = enter;
  Element.prototype.webkitRequestFullscreen  = enter;
  Element.prototype.webkitRequestFullScreen  = enter;
  Document.prototype.exitFullscreen          = exit;
  Document.prototype.webkitExitFullscreen    = exit;
  Document.prototype.webkitCancelFullScreen  = exit;

  // ── CSS ─────────────────────────────────────────────────────────────────────

  function injectStyles() {
    if (document.getElementById('__ffs-style__')) return;
    const s = document.createElement('style');
    s.id = '__ffs-style__';
    s.textContent = `
      .__ffs__ {
        position: fixed !important;
        inset: 0 !important;
        width:  100vw !important;
        height: 100vh !important;
        z-index: 2147483647 !important;
        background: #000 !important;
      }
      html.__ffs-active__ body {
        overflow: hidden !important;
      }
    `;
    document.head.appendChild(s);
  }

  // ── Direct button intercept (capture phase, runs before YouTube's handler) ──

  function hookButton() {
    const btn = document.querySelector('.ytp-fullscreen-button');
    if (!btn || btn.__ffsHooked) return;
    btn.__ffsHooked = true;

    btn.addEventListener('click', function (e) {
      e.stopImmediatePropagation(); // prevent YouTube from calling requestFullscreen itself

      const player = document.querySelector('#movie_player') ||
                     document.querySelector('.html5-video-player');
      if (!player) return;

      if (_fakeEl) {
        exitFake();
      } else {
        enterFake(player);
      }
    }, true /* capture */);

    console.log('[FakeFS] button hooked');
  }

  // Wait for the YouTube player to render, then hook the button.
  // MutationObserver handles SPA navigation (moving between videos).
  function waitForPlayer() {
    if (document.querySelector('.ytp-fullscreen-button')) {
      hookButton();
      return;
    }
    const obs = new MutationObserver(() => {
      if (document.querySelector('.ytp-fullscreen-button')) {
        hookButton();
        obs.disconnect();
      }
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { injectStyles(); waitForPlayer(); });
  } else {
    injectStyles();
    waitForPlayer();
  }

  console.log('[FakeFS] fullscreen override active');

})();
