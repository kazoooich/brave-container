// preload.js — runs in the renderer before page scripts, shares their JS context
// (contextIsolation: false) so prototype overrides affect the page directly.

const { ipcRenderer } = require('electron');

// ── 1. Fullscreen API spoof (runs immediately — no DOM needed) ────────────────

let _fakeEl = null;

Object.defineProperty(Document.prototype, 'fullscreenEnabled',        { get: () => true, configurable: true });
Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled',  { get: () => true, configurable: true });
Object.defineProperty(Document.prototype, 'fullscreenElement',        { get: () => _fakeEl, configurable: true });
Object.defineProperty(Document.prototype, 'webkitFullscreenElement',  { get: () => _fakeEl, configurable: true });
Object.defineProperty(Document.prototype, 'webkitIsFullScreen',       { get: () => _fakeEl !== null, configurable: true });

function dispatchFSChange(el) {
  document.dispatchEvent(new Event('fullscreenchange',       { bubbles: true }));
  document.dispatchEvent(new Event('webkitfullscreenchange', { bubbles: true }));
  if (el) {
    el.dispatchEvent(new Event('fullscreenchange',       { bubbles: true }));
    el.dispatchEvent(new Event('webkitfullscreenchange', { bubbles: true }));
  }
}

const enterFakeFS = function () {
  _fakeEl = this;
  this.classList.add('__ffs__');
  document.body.classList.add('__ffs-active__');
  dispatchFSChange(this);
  document.addEventListener('keydown', escHandler);
  return Promise.resolve();
};

const exitFakeFS = function () {
  if (_fakeEl) {
    const el = _fakeEl;
    _fakeEl = null;
    el.classList.remove('__ffs__');
    dispatchFSChange(el);
  }
  document.body.classList.remove('__ffs-active__');
  document.removeEventListener('keydown', escHandler);
  return Promise.resolve();
};

function escHandler(e) {
  if (e.key === 'Escape') exitFakeFS();
}

Element.prototype.requestFullscreen         = enterFakeFS;
Element.prototype.webkitRequestFullscreen   = enterFakeFS;
Element.prototype.webkitRequestFullScreen   = enterFakeFS;
Document.prototype.exitFullscreen           = exitFakeFS;
Document.prototype.webkitExitFullscreen     = exitFakeFS;
Document.prototype.webkitCancelFullScreen   = exitFakeFS;

// ── 2. DOM injection ──────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {

  // Fake fullscreen CSS
  const fsStyle = document.createElement('style');
  fsStyle.textContent = `
    .__ffs__ {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      z-index: 2147483647 !important;
      background: #000 !important;
      object-fit: contain !important;
    }
    body.__ffs-active__ #__etb__ {
      opacity: 0 !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(fsStyle);

  // Title bar + snap grid CSS
  const barStyle = document.createElement('style');
  barStyle.textContent = `
    /* ── title bar ── */
    #__etb__ {
      position: fixed;
      top: 0; left: 0; right: 0;
      height: 32px;
      background: rgba(12, 12, 12, 0.85);
      backdrop-filter: blur(8px);
      color: #d0d0d0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 4px 0 12px;
      z-index: 2147483646;
      -webkit-app-region: drag;
      user-select: none;
      font: 12px/32px system-ui, -apple-system, sans-serif;
      box-sizing: border-box;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s ease;
    }
    #__etb__.visible          { opacity: 1; pointer-events: auto; }
    #__etb__ .etb-title       { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
    #__etb__ .etb-buttons     { display: flex; -webkit-app-region: no-drag; position: relative; }
    #__etb__ button {
      background: transparent; border: none; color: #bbb;
      width: 40px; height: 32px; font-size: 14px; line-height: 32px;
      cursor: pointer; border-radius: 3px; padding: 0; text-align: center;
      transition: background 0.12s, color 0.12s;
    }
    #__etb__ button:hover    { background: rgba(255,255,255,0.13); color: #fff; }
    #__etb-x__:hover         { background: #c0392b !important; color: #fff !important; }
    #__etb-snap__.active     { background: rgba(255,255,255,0.18); color: #fff; }

    /* ── snap grid popup ── */
    #__snap-grid__ {
      display: none;
      position: absolute;
      top: 36px; right: 0;
      background: rgba(20, 20, 20, 0.96);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      padding: 10px;
      gap: 6px;
      grid-template-columns: repeat(3, 38px);
      grid-template-rows:    repeat(3, 28px);
      z-index: 2147483647;
      -webkit-app-region: no-drag;
    }
    #__snap-grid__.open { display: grid; }

    /* each cell = mini screen preview */
    .sg-cell {
      position: relative;
      border: 1px solid #444;
      border-radius: 3px;
      background: #1e1e1e;
      cursor: pointer;
      overflow: hidden;
      transition: border-color 0.1s;
    }
    .sg-cell:hover          { border-color: #4a9eff; }
    /* the highlighted snap region inside each cell */
    .sg-cell::after {
      content: '';
      position: absolute;
      background: #4a9eff;
      opacity: 0.25;
      transition: opacity 0.1s;
    }
    .sg-cell:hover::after   { opacity: 0.75; }

    /* snap region positions */
    .sg-cell[data-snap="top-left"]::after     { left:0;   top:0;   width:50%; height:50%; }
    .sg-cell[data-snap="top"]::after          { left:0;   top:0;   width:100%; height:50%; }
    .sg-cell[data-snap="top-right"]::after    { right:0;  top:0;   width:50%; height:50%; }
    .sg-cell[data-snap="left"]::after         { left:0;   top:0;   width:50%; height:100%; }
    .sg-cell[data-snap="maximize"]::after     { left:5%;  top:5%;  width:90%; height:90%; }
    .sg-cell[data-snap="right"]::after        { right:0;  top:0;   width:50%; height:100%; }
    .sg-cell[data-snap="bottom-left"]::after  { left:0;   bottom:0; width:50%; height:50%; }
    .sg-cell[data-snap="bottom"]::after       { left:0;   bottom:0; width:100%; height:50%; }
    .sg-cell[data-snap="bottom-right"]::after { right:0;  bottom:0; width:50%; height:50%; }
  `;
  document.head.appendChild(barStyle);

  // Title bar markup
  const bar = document.createElement('div');
  bar.id = '__etb__';
  bar.innerHTML = `
    <span class="etb-title">${escapeHTML(document.title) || 'Video'}</span>
    <div class="etb-buttons">
      <button id="__etb-snap__" title="Snap window">&#x29C9;</button>
      <div id="__snap-grid__">
        <div class="sg-cell" data-snap="top-left"     title="Top-left quarter"></div>
        <div class="sg-cell" data-snap="top"          title="Top half"></div>
        <div class="sg-cell" data-snap="top-right"    title="Top-right quarter"></div>
        <div class="sg-cell" data-snap="left"         title="Left half"></div>
        <div class="sg-cell" data-snap="maximize"     title="Fill screen"></div>
        <div class="sg-cell" data-snap="right"        title="Right half"></div>
        <div class="sg-cell" data-snap="bottom-left"  title="Bottom-left quarter"></div>
        <div class="sg-cell" data-snap="bottom"       title="Bottom half"></div>
        <div class="sg-cell" data-snap="bottom-right" title="Bottom-right quarter"></div>
      </div>
      <button id="__etb-min__" title="Minimize">&#x2013;</button>
      <button id="__etb-max__" title="Maximize / Restore">&#x25A1;</button>
      <button id="__etb-x__"   title="Close">&#x2715;</button>
    </div>
  `;
  document.body.prepend(bar);

  // Window control buttons
  document.getElementById('__etb-min__').onclick = () => ipcRenderer.send('win:minimize');
  document.getElementById('__etb-max__').onclick = () => ipcRenderer.send('win:toggle-maximize');
  document.getElementById('__etb-x__').onclick   = () => ipcRenderer.send('win:close');

  // Snap button toggles the grid
  const snapBtn  = document.getElementById('__etb-snap__');
  const snapGrid = document.getElementById('__snap-grid__');

  snapBtn.onclick = (e) => {
    e.stopPropagation();
    const open = snapGrid.classList.toggle('open');
    snapBtn.classList.toggle('active', open);
  };

  // Clicking a snap cell sends the position to main and closes the grid
  snapGrid.querySelectorAll('.sg-cell').forEach(cell => {
    cell.onclick = (e) => {
      e.stopPropagation();
      ipcRenderer.send('win:snap', cell.dataset.snap);
      snapGrid.classList.remove('open');
      snapBtn.classList.remove('active');
    };
  });

  // Close grid when clicking anywhere else
  document.addEventListener('click', () => {
    snapGrid.classList.remove('open');
    snapBtn.classList.remove('active');
  });

  // Show title bar when mouse is within 40px of the top edge
  let _barShown = false;
  document.addEventListener('mousemove', (e) => {
    const shouldShow = e.clientY <= 40;
    if (shouldShow === _barShown) return;
    _barShown = shouldShow;
    bar.classList.toggle('visible', shouldShow);
  });

  // Keep title in sync
  new MutationObserver(() => {
    const t = bar.querySelector('.etb-title');
    if (t) t.textContent = document.title;
  }).observe(document.head, { subtree: true, childList: true, characterData: true });
});

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
