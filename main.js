const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const fs   = require('fs');

// ── Change this to your streaming site URL ───────────────────────────────────
const STREAM_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

// Optional: spoof a Brave user-agent if the site checks for it
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Brave/1.65';

let mainWindow;

// ── Ad blocker setup (loads from disk cache after first run) ─────────────────
async function setupBlocker(ses) {
  try {
    const { ElectronBlocker } = require('@ghostery/adblocker-electron');
    const cachePath = path.join(app.getPath('userData'), 'adblocker.bin');

    let blocker;
    try {
      const data = await fs.promises.readFile(cachePath);
      blocker = ElectronBlocker.deserialize(data);
    } catch {
      blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch);
      fs.promises.writeFile(cachePath, blocker.serialize()).catch(() => {});
    }

    blocker.enableBlockingInSession(ses);
    console.log('Ad blocker active');
  } catch (err) {
    console.warn('Ad blocker failed to load:', err.message);
  }
}

// ── Window snap helper ────────────────────────────────────────────────────────
function getSnapBounds(position) {
  const { x: wx, y: wy, width: sw, height: sh } =
    screen.getDisplayNearestPoint(mainWindow.getBounds()).workArea;

  const half  = { w: Math.round(sw / 2), h: Math.round(sh / 2) };
  const snaps = {
    'left':         { x: wx,            y: wy,            width: half.w, height: sh     },
    'right':        { x: wx + half.w,   y: wy,            width: half.w, height: sh     },
    'top':          { x: wx,            y: wy,            width: sw,     height: half.h  },
    'bottom':       { x: wx,            y: wy + half.h,   width: sw,     height: half.h  },
    'top-left':     { x: wx,            y: wy,            width: half.w, height: half.h  },
    'top-right':    { x: wx + half.w,   y: wy,            width: half.w, height: half.h  },
    'bottom-left':  { x: wx,            y: wy + half.h,   width: half.w, height: half.h  },
    'bottom-right': { x: wx + half.w,   y: wy + half.h,   width: half.w, height: half.h  },
    'maximize':     { x: wx,            y: wy,            width: sw,     height: sh      },
  };
  return snaps[position] ?? null;
}

// ── Main window ───────────────────────────────────────────────────────────────
async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 480,
    minHeight: 270,
    frame: false,
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: false,
    },
  });

  // Strip CSP so preload-injected styles aren't blocked
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const headers = { ...details.responseHeaders };
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === 'content-security-policy') delete headers[key];
    }
    callback({ responseHeaders: headers });
  });

  // Safety net: kill any real OS fullscreen
  mainWindow.on('enter-full-screen', () => mainWindow.setFullScreen(false));

  // Start ad blocker (resolves async; URL loads immediately in parallel)
  setupBlocker(mainWindow.webContents.session);

  mainWindow.webContents.setUserAgent(USER_AGENT);
  mainWindow.loadURL(STREAM_URL);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── IPC handlers ──────────────────────────────────────────────────────────────
ipcMain.on('win:minimize',        () => mainWindow?.minimize());
ipcMain.on('win:toggle-maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('win:close', () => mainWindow?.close());

ipcMain.on('win:snap', (_, position) => {
  const bounds = getSnapBounds(position);
  if (bounds) mainWindow.setBounds(bounds, true); // true = animate
});
