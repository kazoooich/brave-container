const { spawn } = require('child_process');

// ── Edit these two lines ──────────────────────────────────────────────────────
const BRAVE_EXE  = 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe';
const STREAM_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
// ─────────────────────────────────────────────────────────────────────────────

// NOTE: --load-extension is not used here.
// Install the extension once via brave://extensions > Load unpacked > C:\brave-container\extension
// After that it persists in your Brave profile and runs automatically in --app mode.

const args = [
  `--app=${STREAM_URL}`,
  '--window-size=1280,720',
  '--no-first-run',
  '--disable-infobars',
];

const proc = spawn(BRAVE_EXE, args, { detached: true, stdio: 'ignore' });
proc.unref();
